/* ===== MELUNE · ACCOUNT & SYNC (client) =====
   Accounts are optional. Without one, nothing here runs and nothing leaves the device.
   With one, the library (likes, saved albums, follows, playlists), settings and — only if the listener opts in —
   listening history are kept in step with a Melune server (see server/ and docs/API.md).

   How it works
   - Every syncable thing is a record keyed "kind:id". The device remembers, per key, the server version it last saw
     and a hash of the content it last sent or received (`base`). What still needs sending is simply
     "records whose content differs from base" plus "keys that vanished". There is no separate offline queue to lose.
   - A push carries the version it was based on. If another device changed the record in the meantime the server
     answers with a conflict and overwrites nothing. The listener decides (this device / account / keep both).
   - Server records that mention songs, albums or artists this device does not know about are kept (`foreign`,
     playlist `ghost` lists) and are never deleted from the account by this device.
   - A 401 only signs the device out of syncing. Local data is never touched.                                   */
const Account=(()=>{
  const KINDS=['playlist','like','saved','follow','settings','listen'];
  const ID_OK=/^[A-Za-z0-9_.:\-]{1,120}$/;
  const EMAIL=/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
  const SKIP=['cacheLimit','output'];                // device-specific settings are never synced
  const BACKOFF=[15000,60000,300000];
  const LABEL={like:'Liked song',saved:'Saved album',follow:'Followed artist',playlist:'Playlist',settings:'Settings',listen:'Listening event'};
  let timer=0,busy=false,again=false,retryN=0,pending=null;

  /* ---------- small helpers ---------- */
  const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,key)=>(o[key]=x[key],o),{}):x);
  const hd=d=>{const s=canon(d);return hash(s).toString(36)+'.'+hash('\u0001'+s).toString(36)};
  const split=k=>{const i=k.indexOf(':');return[k.slice(0,i),k.slice(i+1)]};
  const known=(kind,id)=>kind==='like'?!!T[id]:kind==='saved'?!!AL[id]:kind==='follow'?!!AR[id]:true;
  const ago=t=>{const s=Math.max(0,Math.round((Date.now()-t)/1000));return s<10?'just now':s<60?s+' s ago':s<3600?Math.round(s/60)+' min ago':s<86400?Math.round(s/3600)+' h ago':Math.round(s/86400)+' days ago'};
  /* Offers a file to the listener. In the published artifact viewer plain download links do nothing, so the
     platform's `downloads` capability is used when it exists; in a normal browser tab an ordinary download is used. */
  async function saveFile(name,text){
    try{
      const dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null;
      if(dl){try{await dl.save({filename:name,data:text});return true}catch(e){if(e&&e.code==='declined')return false;if(!e||(e.code!=='unavailable'&&e.code!=='not_granted'&&e.code!=='host_unavailable'))throw e}}
    }catch(e){throw e}
    const b=new Blob([text],{type:'application/json'}),u=URL.createObjectURL(b),el=document.createElement('a');el.href=u;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return true;
  }
  class ApiError extends Error{constructor(status,code,msg,retry,details){super(msg);this.status=status;this.code=code;this.retry=retry||0;this.details=details}}

  function normServer(s){
    s=String(s||'').trim();if(!s)throw new Error('Enter the address of your Melune server.');
    if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(s))s=(/^(localhost|127\.|\[::1\])/i.test(s)?'http://':'https://')+s;
    let u;try{u=new URL(s)}catch(e){throw new Error('That server address is not valid.')}
    if(u.protocol!=='https:'&&u.protocol!=='http:')throw new Error('The server address must start with https://');
    const loop=u.hostname==='localhost'||u.hostname.endsWith('.localhost')||u.hostname==='127.0.0.1'||u.hostname==='[::1]';
    if(u.protocol==='http:'&&!loop)throw new Error('Use an https:// address. Plain http is only allowed for a server on this computer (localhost).');
    if(u.username||u.password)throw new Error('Do not put a username or password in the address.');
    return u.origin+u.pathname.replace(/\/+$/,'');
  }
  const device=()=>S.devId||(S.devId=newUid().slice(0,10));

  /* ---------- network ---------- */
  async function api(method,path,body,o){
    o=o||{};const a=S.acct,base=o.server||(a&&a.server),tok=o.token!==undefined?o.token:(a&&a.token);
    if(!base)throw new ApiError(0,'no_server','No server is set.');
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),o.timeout||20000);
    let res;
    try{
      res=await fetch(base+path,{method,headers:{...(body!==undefined?{'content-type':'application/json'}:{}),...(tok?{authorization:'Bearer '+tok}:{})},body:body!==undefined?JSON.stringify(body):undefined,signal:ctl.signal,credentials:'omit',cache:'no-store',redirect:'error'});
    }catch(e){
      throw e&&e.name==='AbortError'?new ApiError(0,'timeout','The server took too long to answer.'):new ApiError(0,'network','Could not reach the server. Check the address, that the server is running, and that it allows this page’s origin (MELUNE_CORS_ORIGINS on the server).');
    }finally{clearTimeout(to)}
    if(res.status===204)return null;
    let j=null;try{j=await res.json()}catch(e){}
    if(!res.ok){const er=(j&&j.error)||{};throw new ApiError(res.status,er.code||'http_'+res.status,er.message||('The server answered with an error ('+res.status+').'),Number(res.headers.get('retry-after'))||0,er.details)}
    return j;
  }
  function friendly(e){
    if(e instanceof ApiError){if(e.code==='rate_limited')return 'Too many attempts. Try again in '+(e.retry>90?Math.ceil(e.retry/60)+' minutes':(e.retry||60)+' seconds')+'.';return e.message}
    return e&&e.message?e.message:'Something went wrong.';
  }

  /* ---------- local records ---------- */
  const setData=()=>{const o={};for(const k of Object.keys(DEF_SET())){if(!SKIP.includes(k))o[k]=S.set[k]}return o};
  function cleanSettings(d){
    const def=DEF_SET(),o={};
    for(const k of Object.keys(def)){
      if(SKIP.includes(k)||!d||!(k in d))continue;const v=d[k],t=def[k];
      if(Array.isArray(t)){if(Array.isArray(v)&&v.length<=40&&v.every(x=>typeof x===typeof t[0])&&(k!=='eqBands'||v.length===t.length))o[k]=v.slice()}
      else if(typeof v===typeof t&&(typeof v!=='number'||isFinite(v))&&(typeof v!=='string'||v.length<=200))o[k]=v;
    }
    return o;
  }
  const plData=p=>({name:p.n,desc:p.d||'',tracks:[...(p.tr||[]),...(p.ghost||[])].filter(x=>ID_OK.test(x)),art:p.art==null?null:String(p.art)});
  function records(){
    const m=new Map(),seen=new Set();
    S.likes.forEach(id=>{if(ID_OK.test(id))m.set('like:'+id,{})});
    S.saved.forEach(id=>{if(ID_OK.test(id))m.set('saved:'+id,{})});
    S.follows.forEach(id=>{if(ID_OK.test(id))m.set('follow:'+id,{})});
    S.pls.forEach(p=>{if(!p.sid||seen.has(p.sid))p.sid=newUid();seen.add(p.sid);m.set('playlist:'+p.sid,plData(p))});
    m.set('settings:main',setData());
    return m;
  }
  function validRow(r){
    if(!r||typeof r!=='object'||!KINDS.includes(r.kind)||typeof r.id!=='string'||!ID_OK.test(r.id)||!Number.isInteger(r.version)||r.version<1||typeof r.deleted!=='boolean')return false;
    if(r.deleted)return true;const d=r.data;
    switch(r.kind){
      case 'playlist':return !!d&&typeof d.name==='string'&&Array.isArray(d.tracks)&&d.tracks.length<=5000&&d.tracks.every(x=>typeof x==='string'&&x.length<=120)&&(d.desc==null||typeof d.desc==='string')&&(d.art==null||typeof d.art==='string');
      case 'settings':return !!d&&typeof d==='object'&&!Array.isArray(d);
      case 'listen':return !!d&&typeof d.track==='string'&&Number.isFinite(d.at)&&Number.isFinite(d.ms)&&d.ms>=0;
    }
    return true;
  }

  /* ---------- what still has to be sent ---------- */
  function mk(key,base,deleted,data,h){const[kind,id]=split(key);return{key,kind,id,base,deleted,data:deleted?null:data,h}}
  function diff(){
    const a=S.acct,out=[],recs=records();
    const skip=k=>a.conflicts[k]||a.foreign[k];
    for(const[k,d]of recs){
      if(skip(k))continue;const b=a.base[k],h=hd(d);
      if(a.bad[k]===h)continue;
      if(!b)out.push(mk(k,0,false,d,h));else if(b.del||b.h!==h)out.push(mk(k,b.v,false,d,h));
    }
    for(const k of Object.keys(a.base)){
      const b=a.base[k];if(b.del||recs.has(k)||skip(k)||k.startsWith('listen:'))continue;
      out.push(mk(k,b.v,true,null,''));
    }
    if(a.syncHistory){
      const live=Player.sess&&Player.sess.entry;
      for(const e of S.history){
        if(!e.uid)e.uid=newUid();
        if(e.demo||e.ms<1000||e===live)continue;                 // demo-catalogue plays have no audio; the current play is not finished
        const k='listen:'+e.uid;if(a.base[k]||a.conflicts[k]||a.bad[k])continue;
        out.push(mk(k,0,false,{track:e.id,at:e.at,ms:e.ms,done:!!e.done,demo:false},'-'));
      }
      for(const k of Object.keys(a.cleared)){const b=a.base[k];if(!b||b.del){delete a.cleared[k];continue}out.push(mk(k,b.v,true,null,'-'))}
    }
    return out;
  }

  /* ---------- applying what the server has ---------- */
  function applyRow(row,ctx){
    const a=S.acct,k=row.kind+':'+row.id,id=row.id;
    const setBase=(h,del)=>{a.base[k]={v:row.version,h,del:!!del}};
    switch(row.kind){
      case 'like':case 'saved':case 'follow':{
        const set=row.kind==='like'?S.likes:row.kind==='saved'?S.saved:S.follows;
        if(row.deleted){set.delete(id);delete a.foreign[k];setBase('',true)}
        else if(known(row.kind,id)){set.add(id);delete a.foreign[k];setBase(hd({}),false)}
        else{a.foreign[k]=1;setBase(hd({}),false)}      // something this device cannot show (yet): keep it, never delete it
        break}
      case 'playlist':{
        const i=S.pls.findIndex(p=>p.sid===id);
        if(row.deleted){if(i>=0)S.pls.splice(i,1);setBase('',true);break}
        const d=row.data,tr=d.tracks.filter(x=>T[x]),ghost=d.tracks.filter(x=>!T[x]);
        const art=/^\d{1,3}$/.test(d.art||'')&&+d.art<ART_PRESETS.length?+d.art:null;
        const p=i>=0?S.pls[i]:{id:'p'+(S.nextPl++),sid:id};
        Object.assign(p,{n:d.name.slice(0,60),d:String(d.desc||'').slice(0,200),art,tr,ghost:ghost.length?ghost:undefined});
        if(i<0)S.pls.push(p);
        setBase(hd(plData(p)),false);break}
      case 'settings':{
        if(row.deleted){setBase('',true);break}
        Object.assign(S.set,cleanSettings(row.data));if(ctx)ctx.theme=true;setBase(hd(setData()),false);break}
      case 'listen':{
        if(row.deleted){const n=S.history.length;S.history=S.history.filter(e=>e.uid!==id);if(ctx&&S.history.length!==n)ctx.hist=true;a.base[k]={v:row.version,h:'-',del:true};delete a.cleared[k];break}
        const d=row.data;if(ctx&&!ctx.uids)ctx.uids=new Set(S.history.map(e=>e.uid));
        const have=ctx?ctx.uids:new Set(S.history.map(e=>e.uid));
        if(T[d.track]&&!have.has(id)){
          S.history.push({id:d.track,at:d.at,ms:d.ms,done:!!d.done,demo:false,uid:id});have.add(id);if(ctx)ctx.hist=true;
          if(d.done)S.plays[d.track]=(S.plays[d.track]||0)+1;
        }
        a.base[k]={v:row.version,h:'-',del:false};break}
    }
  }
  function finishApply(ctx){
    if(ctx.hist){S.history.sort((x,y)=>y.at-x.at);if(S.history.length>2000)S.history.length=2000}
    if(ctx.theme){applyTheme();if(typeof Engine!=='undefined'&&Engine.applyAudio)Engine.applyAudio()}
  }
  /* A change that arrives while this device has an unsent change to the same record is a conflict, never an overwrite. */
  function dirty(k,row,recs){
    const a=S.acct,cur=recs.get(k),b=a.base[k];
    if(k.startsWith('listen:'))return false;
    if(b){if(a.foreign[k])return false;return b.del?!!cur:(cur?hd(cur)!==b.h:true)}
    return !!cur&&(row.deleted||hd(cur)!==hd(row.data));
  }
  function applyPull(rows){
    const a=S.acct,recs=records(),ctx={};let n=0;
    for(const row of rows){
      if(!validRow(row))continue;const k=row.kind+':'+row.id;
      if(row.kind==='listen'&&!a.syncHistory)continue;
      if(a.conflicts[k]){a.conflicts[k]=row;continue}
      const b=a.base[k];if(b&&b.v>=row.version)continue;
      if(dirty(k,row,recs)){a.conflicts[k]=row;continue}
      applyRow(row,ctx);n++;
    }
    finishApply(ctx);return n;
  }
  /* Server records that were unknown here become real once the matching file/catalogue entry exists. */
  function reconcileForeign(){
    const a=S.acct;if(!a)return;let ch=false;
    for(const k of Object.keys(a.foreign)){const[kind,id]=split(k);if(known(kind,id)){(kind==='like'?S.likes:kind==='saved'?S.saved:S.follows).add(id);delete a.foreign[k];ch=true}}
    for(const p of S.pls){if(p.ghost&&p.ghost.some(x=>T[x])){const now=p.ghost.filter(x=>T[x]);p.tr=[...p.tr,...now];p.ghost=p.ghost.filter(x=>!T[x]);if(!p.ghost.length)p.ghost=undefined;ch=true;
      const b=a.base['playlist:'+p.sid];if(b)b.h=hd(plData(p))}}
    if(ch)render();
  }

  /* ---------- the sync loop ---------- */
  function setStatus(st,err){const a=S.acct;if(!a)return;a.status=st;a.err=err||'';ui()}
  function ui(){if((S.route==='prefs-account'||S.route==='prefs'||S.route==='profile')&&!S.modal)render()}
  function schedule(ms){const a=S.acct;if(!a||!a.token||!a.auto||a.initial)return;clearTimeout(timer);timer=setTimeout(()=>sync(),ms)}
  async function sync(){
    const a=S.acct;if(!a||!a.token||a.initial)return;
    if(busy){again=true;return}
    busy=true;clearTimeout(timer);setStatus('syncing');
    try{
      for(let round=0;round<12;round++){
        const ch=diff().slice(0,400),sent=new Map(ch.map(c=>[c.key,c]));
        let r;
        try{r=await api('POST','/v1/sync',{device:'web-'+device(),cursor:a.cursor,changes:ch.map(c=>({kind:c.kind,id:c.id,base:c.base,deleted:c.deleted,data:c.data}))})}
        catch(e){
          if(e instanceof ApiError&&e.code==='invalid_changes'&&Array.isArray(e.details)&&round<11){e.details.forEach(x=>{const c=ch[x&&x.index];if(c)a.bad[c.key]=c.h||'x'});continue}   // set aside what the server rejects, send the rest
          throw e;
        }
        if(!r||!Array.isArray(r.applied)||!Array.isArray(r.conflicts)||!Array.isArray(r.pull)||!Number.isInteger(r.cursor))throw new ApiError(0,'bad_response','The server sent a reply Melune does not understand.');
        if(S.acct!==a)return;                                   // signed out while waiting
        for(const x of r.applied){
          const k=x&&x.kind+':'+x.id,c=sent.get(k);
          if(c&&Number.isInteger(x.version)){
            a.base[k]={v:x.version,h:c.h,del:c.deleted};
            if(x.deleted===true&&c.kind==='listen'&&!c.deleted){S.history=S.history.filter(e=>e.uid!==c.id);a.base[k].del=true}   // removed elsewhere: drop it here too
          }
        }
        for(const row of r.conflicts)if(validRow(row))a.conflicts[row.kind+':'+row.id]=row;
        applyPull(r.pull);a.cursor=r.cursor;
        if(!r.more&&(!ch.length||(ch.length<400&&!diff().length)))break;
      }
      a.last=Date.now();retryN=0;a.status=Object.keys(a.conflicts).length?'conflict':'idle';a.err='';render();
    }catch(e){fail(a,e)}
    finally{busy=false;if(again){again=false;schedule(500)}Persist.flush()}
  }
  function fail(a,e){
    if(S.acct!==a)return;
    if(e instanceof ApiError&&e.status===401){a.token=null;a.status='expired';a.err='';clearTimeout(timer);render();return}
    a.status=navigator.onLine===false?'offline':'error';a.err=friendly(e);
    const wait=e instanceof ApiError&&e.status===429?Math.max(60,e.retry)*1000:BACKOFF[Math.min(retryN++,BACKOFF.length-1)];
    schedule(wait);render();
  }
  function onPersist(){const a=S.acct;if(!a||!a.token||a.initial)return;reconcileForeign();if(a.auto&&!busy&&diff().length)schedule(2500)}

  /* ---------- sign-in, first sync, sign-out ---------- */
  async function fetchAll(){
    const rows=[];let cur=0;
    for(let i=0;i<200;i++){
      const r=await api('POST','/v1/sync',{device:'web-'+device(),cursor:cur,changes:[]});
      if(!r||!Array.isArray(r.pull)||!Number.isInteger(r.cursor))throw new ApiError(0,'bad_response','The server sent a reply Melune does not understand.');
      rows.push(...r.pull.filter(validRow));cur=r.cursor;if(!r.more)return{rows,cursor:cur};
    }
    throw new ApiError(0,'too_large','The account holds more than Melune can load in one go.');
  }
  const blank=(o)=>({server:'',token:null,user:null,cursor:0,base:{},foreign:{},conflicts:{},bad:{},cleared:{},last:0,status:'idle',err:'',syncHistory:false,auto:true,initial:true,...o});
  async function begin(mode,f){
    const res=await api('POST','/v1/auth/'+(mode==='signup'?'signup':'login'),{email:f.email,password:f.password,...(mode==='signup'&&f.name?{name:f.name}:{}),device:'Melune web '+device()},{server:f.server,token:null});
    if(!res||typeof res.token!=='string'||!res.user||res.user.id==null)throw new ApiError(0,'bad_response','The server sent a reply Melune does not understand.');
    const old=S.acct;
    if(old&&old.user&&String(old.user.id)===String(res.user.id)&&old.server===f.server&&!old.initial){Object.assign(old,{token:res.token,user:res.user,status:'idle',err:''});}   // same account again: carry on where we left off
    else{if(old&&old.token)api('POST','/v1/auth/logout',undefined,{server:old.server,token:old.token,timeout:4000}).catch(()=>{});S.acct=blank({server:f.server,token:res.token,user:res.user})}
    S.acctLast={server:f.server,email:res.user.email||f.email};
    closeModal();Persist.flush();
    if(S.acct.initial)await join();else{toast('Signed in');render();sync()}
  }
  const devCounts=()=>({likes:S.likes.size,saved:S.saved.size,follows:S.follows.size,playlists:S.pls.length});
  const srvCounts=rows=>{const c={likes:0,saved:0,follows:0,playlists:0};rows.forEach(r=>{if(r.deleted)return;if(r.kind==='like')c.likes++;else if(r.kind==='saved')c.saved++;else if(r.kind==='follow')c.follows++;else if(r.kind==='playlist')c.playlists++});return c};
  function pristine(){
    const seed={likes:[...SEED_LIKES].sort(),saved:[...SEED_SAVED].sort(),follows:[...SEED_FOLLOWS].sort(),pls:SEED_PLAYLISTS.map(p=>({sid:'seed-'+p.id,n:p.n,d:p.d,art:p.art,tr:p.tr.split(' ')})),set:canon(DEF_SET())};
    const now={likes:[...S.likes].sort(),saved:[...S.saved].sort(),follows:[...S.follows].sort(),pls:S.pls.map(p=>({sid:p.sid,n:p.n,d:p.d,art:p.art,tr:p.tr})),set:canon(S.set)};
    return canon(seed)===canon(now)&&!(S.pls.some(p=>p.ghost&&p.ghost.length));
  }
  async function join(){
    const a=S.acct;if(!a||!a.token)return;
    setStatus('syncing');
    try{
      const got=await fetchAll();if(S.acct!==a)return;
      pending=got;
      const live=got.rows.filter(r=>!r.deleted&&r.kind!=='listen');
      if(!live.length)return finishJoin('device');
      if(pristine())return finishJoin('account');
      a.status='setup';render();
      openModal({type:'acctjoin',dev:devCounts(),srv:srvCounts(got.rows)});
    }catch(e){fail(a,e);if(S.acct===a&&a.token)a.status='setup'}
  }
  function finishJoin(mode){
    const a=S.acct;if(!a||!pending)return;
    const rows=pending.rows.filter(r=>r.kind!=='listen'),ctx={};
    a.base={};a.foreign={};a.conflicts={};a.bad={};
    if(mode==='account'){
      S.likes=new Set();S.saved=new Set();S.follows=new Set();S.pls=[];
      rows.forEach(r=>applyRow(r,ctx));
    }else if(mode==='device'){
      rows.forEach(r=>{a.base[r.kind+':'+r.id]={v:r.version,h:'',del:r.deleted}});    // h:'' = "differs", so everything local is sent, and account-only records are removed
    }else{                                                                            // merge: keep everything from both
      const recs=records();
      for(const r of rows){
        const k=r.kind+':'+r.id;
        if(r.deleted){a.base[k]={v:r.version,h:'',del:true};continue}
        if(!recs.has(k)){applyRow(r,ctx);continue}
        if(r.kind==='playlist'){
          const p=S.pls.find(x=>x.sid===r.id),all=[...p.tr,...(p.ghost||[])];
          r.data.tracks.forEach(t=>{if(!all.includes(t))all.push(t)});
          p.tr=all.filter(t=>T[t]);const g=all.filter(t=>!T[t]);p.ghost=g.length?g:undefined;
          a.base[k]={v:r.version,h:'',del:false};
        }else if(r.kind==='settings')applyRow(r,ctx);
        else a.base[k]={v:r.version,h:hd({}),del:false};
      }
    }
    finishApply(ctx);
    a.cursor=pending.cursor;a.initial=false;a.status='idle';pending=null;
    if(S.modal&&S.modal.type==='acctjoin')closeModal();
    toast(mode==='account'?'Signed in. Your account’s library is now on this device.':mode==='device'?'Signed in. This device’s library is now your account’s.':'Signed in. Your library was merged with your account.');
    render();Persist.soon();sync();
  }
  async function signOut(quiet){
    const a=S.acct;if(!a)return;
    S.acct=null;clearTimeout(timer);pending=null;
    if(a.token)try{await api('POST','/v1/auth/logout',undefined,{server:a.server,token:a.token,timeout:4000})}catch(e){}
    await Persist.flush();
    if(!quiet){toast('Signed out. Your library on this device is unchanged.');render()}
  }

  /* ---------- conflicts ---------- */
  function resolve(k,choice){
    const a=S.acct,row=a&&a.conflicts[k];if(!row)return;
    delete a.conflicts[k];
    if(choice==='server'){applyRow(row,{})}
    else{
      if(choice==='both'&&row.kind==='playlist'&&!row.deleted){
        const d=row.data,p={id:'p'+(S.nextPl++),sid:newUid(),n:(d.name+' (account copy)').slice(0,60),d:String(d.desc||'').slice(0,200),art:/^\d{1,3}$/.test(d.art||'')&&+d.art<ART_PRESETS.length?+d.art:null,tr:d.tracks.filter(x=>T[x])};
        const g=d.tracks.filter(x=>!T[x]);if(g.length)p.ghost=g;S.pls.push(p);
      }
      a.base[k]={v:row.version,h:'',del:row.deleted};         // "this device wins": resend on top of the account's version
    }
    a.status=Object.keys(a.conflicts).length?'conflict':'idle';
    render();Persist.soon();schedule(300);
  }
  function conflictList(){
    const a=S.acct,recs=records();
    return Object.entries(a.conflicts).map(([k,row])=>{
      const cur=recs.get(k),[kind,id]=split(k);
      const name=kind==='playlist'?(cur?cur.name:(row.data&&row.data.name)||'Playlist'):kind==='settings'?'Settings':(kind==='like'||kind==='saved'||kind==='follow')?(kind==='like'&&T[id]?T[id].n:kind==='saved'&&AL[id]?AL[id].t:kind==='follow'&&AR[id]?AR[id].n:id):id;
      let msg;
      if(row.deleted)msg='Deleted on another device, but changed on this one.';
      else if(!cur)msg='Deleted on this device, but changed on another one.';
      else msg='Changed on this device and on another one.';
      if(kind==='playlist'&&cur&&!row.deleted)msg+=' Here: '+plural(cur.tracks.length,'song')+'. Account: '+plural(row.data.tracks.length,'song')+'.';
      return{k,kind,name,msg,canBoth:kind==='playlist'&&!row.deleted&&!!cur};
    });
  }

  /* ---------- account actions ---------- */
  async function submit(){
    const m=S.modal;if(!m||m.type!=='acct'||m.busy)return;
    const v=id=>{const e=document.getElementById(id);return e?e.value:''},err=t=>{const e=$('#acct-err');if(e)e.textContent=t},btn=$('#acct-go');
    err('');const lab=btn?btn.textContent:'';
    try{
      if(m.mode==='signin'||m.mode==='signup'){
        const server=normServer(v('ma-s')),email=v('ma-e').trim(),pw=v('ma-p');
        if(!EMAIL.test(email))throw new Error('Enter a valid email address.');
        if(m.mode==='signup'?(pw.length<10||pw.length>200):!pw)throw new Error(m.mode==='signup'?'Use a password of 10 to 200 characters.':'Enter your password.');
        m.busy=true;if(btn){btn.disabled=true;btn.textContent='Working…'}
        await begin(m.mode,{server,email,password:pw,name:v('ma-n').trim()});return;
      }
      if(m.mode==='password'){
        const cur=v('ma-c'),next=v('ma-p');if(!cur)throw new Error('Enter your current password.');if(next.length<10||next.length>200)throw new Error('Use a new password of 10 to 200 characters.');
        m.busy=true;if(btn){btn.disabled=true;btn.textContent='Working…'}
        await api('POST','/v1/me/password',{current:cur,next});closeModal();toast('Password changed. Other devices were signed out.');return;
      }
      if(m.mode==='delete'){
        const pw=v('ma-p');if(!pw)throw new Error('Enter your password to confirm.');
        m.busy=true;if(btn){btn.disabled=true;btn.textContent='Working…'}
        await api('DELETE','/v1/me',{password:pw});S.acct=null;clearTimeout(timer);closeModal();await Persist.flush();toast('Account deleted from the server. Your library on this device is unchanged.');render();return;
      }
    }catch(e){err(friendly(e));if(e instanceof ApiError&&e.status===401&&S.acct){S.acct.token=null;S.acct.status='expired'}}
    finally{m.busy=false;if(btn&&document.contains(btn)){btn.disabled=false;btn.textContent=lab}}
  }
  /* When the page is served by a Melune server, offer that server's address (checked, not assumed). */
  async function probeOrigin(){
    try{
      if(!/^https?:$/.test(location.protocol)||location.origin==='null')return;
      const r=await fetch(location.origin+'/v1/health',{cache:'no-store',credentials:'omit'}),j=await r.json();
      const el=document.getElementById('ma-s');if(j&&j.ok===true&&j.version===1&&el&&!el.value){el.value=location.origin}
    }catch(e){}
  }
  async function exportData(){
    try{const j=await api('GET','/v1/me/export');if(await saveFile('melune-account-export.json',JSON.stringify(j,null,2)))toast('Account data saved')}
    catch(e){toast(friendly(e))}
  }
  async function backupDevice(){try{if(await saveFile('melune-device-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(snapshot(),null,2)))toast('Backup saved')}catch(e){toast('Could not save the backup. Settings → Storage & Data → Backup shows it as text you can copy.')}}
  function setOpt(k){
    const a=S.acct;if(!a)return;
    if(k==='auto'){a.auto=!a.auto;if(a.auto)schedule(300)}
    else if(k==='syncHistory'){a.syncHistory=!a.syncHistory;if(a.syncHistory){a.cursor=0;schedule(300)}}   // cursor 0: also fetch listening events other devices already sent
    render();Persist.soon();
  }
  function historyCleared(list){const a=S.acct;if(!a||!a.syncHistory)return;list.forEach(e=>{const k='listen:'+e.uid;if(e.uid&&a.base[k]&&!a.base[k].del)a.cleared[k]=1});schedule(500)}

  /* ---------- saving and loading ---------- */
  function persistable(){
    const a=S.acct;if(!a)return null;
    const{server,token,user,cursor,base,foreign,conflicts,bad,cleared,last,syncHistory,auto,initial}=a;
    return{server,token,user,cursor,base,foreign,conflicts,bad,cleared,last,syncHistory,auto,initial};
  }
  const cleanMap=(o,ok,max)=>{const r={};if(o&&typeof o==='object'&&!Array.isArray(o)){let n=0;for(const k of Object.keys(o)){if(n>=max)break;if(ID_OK.test(k)&&ok(o[k],k)){r[k]=o[k];n++}}}return r};
  function restore(d){
    const top=d||{};
    S.devId=typeof top.devId==='string'&&/^[a-z0-9]{4,20}$/.test(top.devId)?top.devId:'';
    const l=top.acctLast;S.acctLast=l&&typeof l.server==='string'&&typeof l.email==='string'?{server:l.server.slice(0,200),email:l.email.slice(0,254)}:null;
    const o=top.acct;S.acct=null;
    if(!o||typeof o!=='object')return;
    let server;try{server=normServer(o.server)}catch(e){return}
    if(!(o.token===null||(typeof o.token==='string'&&o.token.length>=20&&o.token.length<=100)))return;
    if(!o.user||typeof o.user!=='object')return;
    const a=blank({server,token:o.token,user:{id:o.user.id,email:String(o.user.email||'').slice(0,254),name:String(o.user.name||'').slice(0,80)},
      cursor:Number.isInteger(o.cursor)&&o.cursor>=0?o.cursor:0,last:Number.isFinite(o.last)?o.last:0,syncHistory:!!o.syncHistory,auto:o.auto!==false,initial:!!o.initial});
    a.base=cleanMap(o.base,b=>b&&Number.isInteger(b.v)&&b.v>=0&&typeof b.h==='string'&&b.h.length<=40&&typeof b.del==='boolean',30000);
    a.foreign=cleanMap(o.foreign,x=>x===1,30000);
    a.conflicts=cleanMap(o.conflicts,(r,k)=>validRow(r)&&k===r.kind+':'+r.id,500);
    a.bad=cleanMap(o.bad,x=>typeof x==='string'&&x.length<=40,2000);
    a.cleared=cleanMap(o.cleared,x=>x===1,5000);
    if(!a.token)a.status='expired';else if(Object.keys(a.conflicts).length)a.status='conflict';
    S.acct=a;
  }
  function start(){
    addEventListener('online',()=>{const a=S.acct;if(a&&a.token&&a.auto)sync()});
    addEventListener('offline',()=>{const a=S.acct;if(a&&a.token&&!busy)setStatus('offline')});
    document.addEventListener('visibilitychange',()=>{const a=S.acct;if(!document.hidden&&a&&a.token&&a.auto&&!a.initial&&Date.now()-(a.last||0)>60000)sync()});
    setInterval(()=>{const a=S.acct;if(a&&a.token&&a.auto&&!a.initial&&!document.hidden&&navigator.onLine!==false)sync()},300000);
    const a=S.acct;if(a&&a.token){if(a.initial)setTimeout(join,600);else if(a.auto)setTimeout(sync,1200)}
  }

  /* ---------- UI ---------- */
  const host=a=>{try{return new URL(a.server).host}catch(e){return a.server}};
  function statusText(a){
    if(a.initial)return 'Finish setting up: choose how to combine this device with your account.';
    if(!a.token)return 'Your session ended, so syncing is paused. Everything on this device is untouched. Sign in again to resume.';
    const n=Object.keys(a.conflicts).length;
    if(a.status==='syncing')return 'Syncing…';
    if(a.status==='offline')return 'Offline. Changes are kept on this device and will sync when you are back online.';
    if(a.status==='error')return 'The last sync did not work: '+a.err+' Melune will try again.';
    if(n)return plural(n,'item')+' need'+(n===1?'s':'')+' your decision before they can sync.';
    return a.last?'Synced '+ago(a.last)+'.':'Not synced yet.';
  }
  const aSwitch=(k,label,desc,on)=>`<div class="srow">${rIco(k==='auto'?'refresh':'clock')}<span class="tx"><b id="l-a-${k}">${label}</b><span>${desc}</span></span><button class="sw" role="switch" aria-checked="${on}" aria-labelledby="l-a-${k}" data-act="atog" data-k="${k}"></button></div>`;
  function section(){
    const a=S.acct;
    if(!a)return `<div class="card sg"><div class="srow">${rIco('user')}<span class="tx"><b>Melune account</b><span>Optional. Sync your library and settings between devices through a Melune server you run or trust.</span></span></div>
      <div class="srow"><span class="tx"><span>Melune does not run a public server. Without an account everything keeps working on this device, and nothing is sent anywhere.</span></span><span class="row" style="gap:8px"><button class="btn btn-g btn-s" data-act="acctopen" data-mode="signin">Sign in</button><button class="btn btn-p btn-s" data-act="acctopen" data-mode="signup">Create account</button></span></div></div>`;
    const conf=conflictList(),n=conf.length;
    return `<div class="card sg"><div class="srow">${rIco('user')}<span class="tx"><b>${esc(a.user.name||a.user.email)}</b><span>${esc(a.user.email)} · ${esc(host(a))}</span></span>${!a.token?`<button class="btn btn-p btn-s" data-act="acctopen" data-mode="signin">Sign in</button>`:a.initial?`<button class="btn btn-p btn-s" data-act="acctjoinopen">Finish setup</button>`:`<button class="btn btn-g btn-s" data-act="acctsync"${a.status==='syncing'?' disabled':''}>${ic('refresh')} Sync now</button>`}</div>
      <div class="srow"><span class="tx"><span role="status" aria-live="polite">${esc(statusText(a))}</span></span></div>
      ${a.token&&!a.initial?aSwitch('auto','Sync automatically','Send and fetch changes in the background while Melune is open.',a.auto)+aSwitch('syncHistory','Sync listening history','Off by default. Plays you finish are stored on your server so statistics match across devices. Demo-catalogue plays are never sent.',a.syncHistory):''}</div>
      ${n?`<h3 class="eyebrow" style="margin:14px 6px 8px">Needs your decision</h3><div class="card sg">${conf.map(c=>`<div class="srow col"><span class="tx"><b>${esc(LABEL[c.kind])}: ${esc(c.name)}</b><span>${esc(c.msg)}</span></span><div class="row wrap" style="gap:8px"><button class="btn btn-g btn-s" data-act="acctres" data-k="${esc(c.k)}" data-c="device">Keep this device</button><button class="btn btn-g btn-s" data-act="acctres" data-k="${esc(c.k)}" data-c="server">Use account version</button>${c.canBoth?`<button class="btn btn-g btn-s" data-act="acctres" data-k="${esc(c.k)}" data-c="both">Keep both</button>`:''}</div></div>`).join('')}</div>`:''}
      <div class="card sg" style="margin-top:14px">${a.token?`<div class="srow"><span class="tx"><b>Download my account data</b><span>Everything the server holds about you, as a JSON file.</span></span><button class="btn btn-g btn-s" data-act="acctexport">Download</button></div>
      <div class="srow"><span class="tx"><b>Change password</b><span>Signs your other devices out.</span></span><button class="btn btn-g btn-s" data-act="acctopen" data-mode="password">Change</button></div>`:''}
      <div class="srow"><span class="tx"><b>Sign out</b><span>Stops syncing on this device. Your library here stays as it is.</span></span><button class="btn btn-g btn-s" data-act="acctout">Sign out</button></div>
      ${a.token?`<div class="srow"><span class="tx"><b>Delete account</b><span>Permanently removes your account and its data from the server. This device keeps its own copy.</span></span><button class="btn btn-d btn-s" data-act="acctopen" data-mode="delete">Delete</button></div>`:''}</div>`;
  }
  function modal(m){
    if(m.type==='acctjoin'){
      const f=c=>`${plural(c.likes,'liked song')}, ${plural(c.saved,'saved album')}, ${plural(c.follows,'followed artist')}, ${plural(c.playlists,'playlist')}`;
      return {label:'Combine this device with your account',body:`<h2>Combine this device with your account</h2>
      <p class="sub">Both this device and your account already have a library. Nothing changes until you choose.</p>
      <div class="flat pad" style="padding:12px;margin:10px 0"><div class="t2"><b>This device:</b> ${esc(f(m.dev))}</div><div class="t2" style="margin-top:4px"><b>Your account:</b> ${esc(f(m.srv))}</div></div>
      <div style="display:flex;flex-direction:column;gap:10px">
       <button class="card row" style="padding:12px;text-align:left;width:100%" data-act="acctjoin" data-m="merge"><span class="grow"><b style="display:block">Merge (recommended)</b><span class="t3">Keep everything from both. Playlists that exist on both combine their songs. Your account’s settings replace this device’s settings.</span></span></button>
       <button class="card row" style="padding:12px;text-align:left;width:100%" data-act="acctjoin" data-m="account"><span class="grow"><b style="display:block">Use my account’s data</b><span class="t3">This device’s likes, saved albums, follows, playlists and settings are replaced by your account’s.</span></span></button>
       <button class="card row" style="padding:12px;text-align:left;width:100%" data-act="acctjoin" data-m="device"><span class="grow"><b style="display:block">Keep this device’s data</b><span class="t3">Your account is overwritten to match this device. Anything that exists only in the account is deleted from it.</span></span></button></div>
      <div class="acts"><button class="btn btn-g" data-act="acctbackup">${ic('download')} Back up this device first</button><button class="btn btn-g" data-act="mclose">Decide later</button></div>`};
    }
    const mode=m.mode,su=mode==='signup',pw=mode==='password',del=mode==='delete';
    const title=su?'Create account':pw?'Change password':del?'Delete account':'Sign in';
    const last=S.acctLast||{},a=S.acct;
    const fields=pw?`<div class="field"><label for="ma-c">Current password</label><input class="inp" id="ma-c" type="password" autocomplete="current-password" maxlength="200"></div><div class="field"><label for="ma-p">New password</label><input class="inp" id="ma-p" type="password" autocomplete="new-password" maxlength="200"><span class="t3">10 to 200 characters.</span></div>`
      :del?`<p class="sub">This permanently deletes your account and everything synced to it from <b>${esc(a?host(a):'the server')}</b>. Your library on this device is not touched. This cannot be undone.</p><div class="field"><label for="ma-p">Confirm with your password</label><input class="inp" id="ma-p" type="password" autocomplete="current-password" maxlength="200"></div>`
      :`<div class="field"><label for="ma-s">Server address</label><input class="inp" id="ma-s" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://melune.example.com" value="${esc((a&&a.server)||last.server||'')}" maxlength="200"><span class="t3">Melune does not run a public server. Use the address of one you run or trust. Plain http:// works only for localhost.</span></div>
         <div class="field"><label for="ma-e">Email</label><input class="inp" id="ma-e" type="email" autocomplete="email" autocapitalize="off" maxlength="254" value="${esc((a&&a.user&&a.user.email)||last.email||'')}"></div>
         ${su?`<div class="field"><label for="ma-n">Name (optional)</label><input class="inp" id="ma-n" maxlength="80" autocomplete="name"></div>`:''}
         <div class="field"><label for="ma-p">Password</label><input class="inp" id="ma-p" type="password" autocomplete="${su?'new-password':'current-password'}" maxlength="200">${su?'<span class="t3">10 to 200 characters. There is no password reset yet, so keep it somewhere safe.</span>':''}</div>`;
    return {label:title,body:`<h2>${title}</h2><div style="display:flex;flex-direction:column;gap:14px">${fields}</div><p class="t3" id="acct-err" role="alert" style="margin-top:8px;color:#ff8a8a;min-height:1.2em"></p><div class="acts"><button class="btn btn-g" data-act="mclose">Cancel</button><button class="btn ${del?'btn-d':'btn-p'}" id="acct-go" data-act="acctgo">${su?'Create account':pw?'Change password':del?'Delete account':'Sign in'}</button></div>`};
  }
  return{section,modal,start,restore,persistable,onPersist,sync,join,finishJoin,submit,probeOrigin,signOut,detach:()=>signOut(true),resolve,exportData,backupDevice,setOpt,historyCleared,
    schedule,
    get busy(){return busy},_t:{host,diff,records,hd,applyPull,validRow,normServer,pristine}};
})();
