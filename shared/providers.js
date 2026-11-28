/* ===== MELUNE · SHARED · PROVIDER ADAPTERS =====
   A provider adapter is a small object that declares what it can do and implements only that.

     {
       id:'example', name:'Example', kind:'remote',            // 'remote' | 'local' | 'demo'
       capabilities:{ trackSearch, artistSearch, albumSearch, playlists, playback, lyrics, offline, quality:['standard','high','lossless'] },
       async status()                         -> { state:'ready'|'needs_auth'|'not_configured'|'offline'|'error', detail }
       async search(q,{types,limit,signal})   -> { tracks:[recording], artists:[...], albums:[...] }     (unified shape, see catalogue.js)
       async resolvePlayback(rec,{quality,territory,signal}) -> { url, format:'progressive'|'hls'|'dash', quality, expiresAt }
       async refreshAuth()                    -> optional; called once after an 'auth_expired' error
     }

   Search access and playback rights are separate: an adapter may search a catalogue it cannot play. The registry only asks an adapter
   for a stream when the track's rights allow it, and it only accepts short-lived https (or loopback) stream URLs.
   Whatever an adapter does wrong (throws, hangs, returns garbage) is contained here: it cannot break local playback or other providers. */
const Providers=(()=>{
  const _R=typeof Rights!=='undefined'?Rights:require('./rights.js');
  const QUALITIES=['standard','high','lossless'];
  const FORMATS=['progressive','hls','dash'];
  const CODES=['auth_expired','unavailable','region','rate_limited','network','timeout','provider','not_supported','bad_response'];
  class ProviderError extends Error{
    constructor(code,message,o={}){super(message||code);this.name='ProviderError';this.code=CODES.includes(code)?code:'provider';this.retryable=o.retryable!=null?!!o.retryable:['network','timeout','rate_limited','provider'].includes(this.code);this.retryAfter=o.retryAfter||0;this.provider=o.provider||null}
  }
  const CAP_KEYS=['trackSearch','artistSearch','albumSearch','playlists','playback','lyrics','offline'];
  function capabilities(c){
    c=c||{};const o={};CAP_KEYS.forEach(k=>o[k]=c[k]===true);
    o.quality=Array.isArray(c.quality)?QUALITIES.filter(q=>c.quality.includes(q)):[];
    if(!o.playback)o.quality=[];                         // no playback, no quality to advertise
    return o;
  }
  const isHttps=u=>{try{const x=new URL(u);return x.protocol==='https:'||(x.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(x.hostname))||x.protocol==='blob:'}catch(e){return false}};
  const isRec=r=>r&&r.kind==='recording'&&typeof r.title==='string'&&r.title&&typeof r.id==='string';

  function createRegistry(opt={}){
    const timeoutMs=opt.timeoutMs||8000,failThreshold=opt.failThreshold||3,cooldownMs=opt.cooldownMs||30000,now=opt.now||Date.now,log=opt.log||(()=>{});
    const adapters=new Map(),health=new Map();
    const h=id=>{let x=health.get(id);if(!x){x={fails:0,openUntil:0,state:'ready',lastError:null,lastOk:0};health.set(id,x)}return x};

    function register(a){
      if(!a||typeof a.id!=='string'||!/^[a-z0-9_-]{1,40}$/.test(a.id))throw new Error('Provider needs an id (a-z, 0-9, _ or -)');
      if(adapters.has(a.id))throw new Error('Provider already registered: '+a.id);
      const caps=capabilities(a.capabilities);
      if((caps.trackSearch||caps.artistSearch||caps.albumSearch)&&!a.builtin&&typeof a.search!=='function')throw new Error(a.id+' declares search but has no search()');
      if(caps.playback&&!a.builtin&&typeof a.resolvePlayback!=='function')throw new Error(a.id+' declares playback but has no resolvePlayback()');
      adapters.set(a.id,Object.assign({kind:'remote',name:a.id},a,{capabilities:caps}));h(a.id);return a.id;
    }
    const unregister=id=>{adapters.delete(id);health.delete(id)};
    const get=id=>adapters.get(id)||null;
    const list=()=>[...adapters.values()].map(a=>({id:a.id,name:a.name,kind:a.kind,builtin:!!a.builtin,capabilities:a.capabilities,health:Object.assign({},h(a.id))}));

    /* run one adapter call with a timeout, error mapping, a single auth refresh, and a circuit breaker */
    async function call(id,fn,o={}){
      const a=adapters.get(id);if(!a)throw new ProviderError('unavailable','Provider is not connected',{provider:id});
      const st=h(id),t0=now();
      if(st.openUntil>t0)throw new ProviderError('unavailable',a.name+' is paused after repeated errors. It will be tried again shortly.',{provider:id,retryable:true,retryAfter:st.openUntil-t0});
      const attempt=async()=>{
        const ac=new AbortController();let to;
        const guard=new Promise((_,rej)=>{to=setTimeout(()=>{ac.abort();rej(new ProviderError('timeout',a.name+' did not respond',{provider:id}))},o.timeoutMs||timeoutMs)});
        if(o.signal){if(o.signal.aborted)ac.abort();else o.signal.addEventListener('abort',()=>ac.abort(),{once:true})}
        try{return await Promise.race([fn(a,ac.signal),guard])}finally{clearTimeout(to)}
      };
      try{
        let r;
        try{r=await attempt()}
        catch(e){
          if(e instanceof ProviderError&&e.code==='auth_expired'&&typeof a.refreshAuth==='function'){await a.refreshAuth();r=await attempt()}
          else throw e;
        }
        st.fails=0;st.state='ready';st.lastOk=now();st.lastError=null;return r;
      }catch(e){
        const pe=e instanceof ProviderError?e:new ProviderError(e&&e.name==='AbortError'?'timeout':'provider',(e&&e.message)||'Provider error',{provider:id});
        pe.provider=id;
        if(pe.code==='auth_expired'){st.state='needs_auth'}
        else if(['network','timeout','provider','rate_limited','bad_response'].includes(pe.code)){
          st.fails++;st.state=pe.code==='network'?'offline':'error';
          if(st.fails>=failThreshold)st.openUntil=now()+(pe.retryAfter||cooldownMs);
        }
        st.lastError={code:pe.code,message:pe.message,at:now()};
        log({event:'provider_error',provider:id,code:pe.code});
        throw pe;
      }
    }

    /* Search every connected remote provider that can search the asked-for types. Failures are reported, never thrown. */
    async function search(q,o={}){
      const types=o.types||['tracks'],limit=o.limit||20;
      const need={tracks:'trackSearch',artists:'artistSearch',albums:'albumSearch'};
      const out={results:{tracks:[],artists:[],albums:[]},errors:[],skipped:[]};
      const targets=[...adapters.values()].filter(a=>!a.builtin&&(!o.only||o.only.includes(a.id)));
      await Promise.all(targets.map(async a=>{
        const want=types.filter(t=>a.capabilities[need[t]]);
        if(!want.length){out.skipped.push({provider:a.id,reason:'No search capability for this request'});return}
        try{
          const r=await call(a.id,(ad,signal)=>ad.search(q,{types:want,limit,signal}),{signal:o.signal});
          if(!r||typeof r!=='object')throw new ProviderError('bad_response','Unreadable response',{provider:a.id});
          let dropped=0;
          want.forEach(t=>{
            (Array.isArray(r[t])?r[t]:[]).slice(0,limit).forEach(x=>{
              if(t==='tracks'&&!isRec(x)){dropped++;return}
              if(t!=='tracks'&&!(x&&typeof x.id==='string'&&(x.title||x.name))){dropped++;return}
              out.results[t].push(Object.assign({},x,t==='tracks'?{source:{provider:a.id,ref:String(x.source&&x.source.ref!=null?x.source.ref:x.id)}}:{provider:a.id}));   // a provider cannot claim to be another provider
            });
          });
          if(dropped)out.errors.push({provider:a.id,code:'bad_response',message:dropped+' malformed result'+(dropped>1?'s were':' was')+' ignored',partial:true});
        }catch(e){out.errors.push({provider:a.id,name:a.name,code:e.code||'provider',message:e.message,retryable:!!e.retryable})}
      }));
      return out;
    }

    /* Ask for a playable stream. Rights first, then the adapter, then strict validation of what comes back. */
    async function resolvePlayback(rec,o={}){
      const id=rec&&rec.source&&rec.source.provider,a=adapters.get(id);
      if(!a)throw new ProviderError('unavailable','This track’s source is not connected',{provider:id||null});
      if(!a.capabilities.playback)throw new ProviderError('not_supported',a.name+' does not provide playback in Melune',{provider:id});
      const rt=_R.check(rec.rights,{territory:o.territory,now:now()},'stream');
      if(!rt.ok)throw new ProviderError(rt.state.startsWith('region')?'region':'unavailable',rt.reason,{provider:id,retryable:false});
      const supported=a.capabilities.quality;
      let want=o.quality&&QUALITIES.includes(o.quality)?o.quality:'standard';
      const avail=Array.isArray(rec.availableQualities)?supported.filter(q=>rec.availableQualities.includes(q)):supported;
      if(!avail.length)throw new ProviderError('unavailable','No playable quality is offered for this track',{provider:id});
      let downgraded=false;
      if(!avail.includes(want)){const lower=QUALITIES.slice(0,QUALITIES.indexOf(want)+1).filter(q=>avail.includes(q)).pop();want=lower||avail[0];downgraded=true}
      const r=await call(id,(ad,signal)=>ad.resolvePlayback(rec,{quality:want,territory:o.territory,signal}),{signal:o.signal});
      const bad=m=>{throw new ProviderError('bad_response',m,{provider:id})};
      if(!r||typeof r!=='object')bad('Unreadable playback response');
      if(!isHttps(r.url))bad('Stream URL must be https');
      if(!FORMATS.includes(r.format))bad('Unknown stream format');
      if(!avail.includes(r.quality))bad('Provider returned a quality it does not declare');
      const exp=Number(r.expiresAt);
      if(!Number.isFinite(exp)||exp<=now())bad('Playback authorisation is missing or already expired');
      return{url:r.url,format:r.format,quality:r.quality,expiresAt:exp,provider:id,downgraded};
    }
    const qualityOptions=(id,rec)=>{const a=adapters.get(id);if(!a)return[];return Array.isArray(rec&&rec.availableQualities)?a.capabilities.quality.filter(q=>rec.availableQualities.includes(q)):a.capabilities.quality.slice()};
    async function status(id){
      const a=adapters.get(id);if(!a)return{state:'not_configured',detail:'Not connected'};
      const st=h(id);
      if(st.openUntil>now())return{state:'error',detail:'Paused after repeated errors'};
      if(typeof a.status!=='function')return{state:st.state,detail:st.lastError?st.lastError.message:''};
      try{return await call(id,ad=>ad.status())}catch(e){return{state:e.code==='auth_expired'?'needs_auth':'error',detail:e.message}}
    }
    return{register,unregister,get,list,call,search,resolvePlayback,qualityOptions,status,health:id=>Object.assign({},h(id))};
  }
  return{ProviderError,createRegistry,capabilities,QUALITIES,FORMATS,CODES,isHttps};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Providers;
