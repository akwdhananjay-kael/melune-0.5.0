/* ===== MELUNE · LIBRARY (local music) =====
   Imports audio files the listener picks (files, a folder, or drag and drop), reads their tags, stores the audio in
   IndexedDB and exposes them as ordinary tracks. Nothing here talks to a provider, so local playback never depends on one.
   Browsers cannot scan arbitrary folders: the listener chooses what to import. Android folder scanning belongs to Phase D. */
const AUDIO_EXT=/\.(mp3|flac|ogg|oga|opus|m4a|mp4|aac|wav|wave|weba|webm)$/i;
const Library={
  /* a file's identity: same name, size and modified time is the same file, so re-importing never duplicates */
  async fid(f){
    const s=f.name+'|'+f.size+'|'+f.lastModified;
    try{if(crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s));return Array.from(new Uint8Array(b)).slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')}}catch(e){}
    return hash(s).toString(16)+hash(s+'x').toString(16);
  },
  isAudio(f){return /^audio\//.test(f.type)||AUDIO_EXT.test(f.name)},
  probe(blob){
    return new Promise(res=>{
      const a=new Audio(),u=URL.createObjectURL(blob);let done=false;
      const fin=v=>{if(done)return;done=true;clearTimeout(to);a.removeAttribute('src');try{a.load()}catch(e){}URL.revokeObjectURL(u);res(v)};
      const to=setTimeout(()=>fin(null),12000);
      a.preload='metadata';a.onloadedmetadata=()=>fin({dur:a.duration});a.onerror=()=>fin(null);a.src=u;
    });
  },
  /* turn a stored record into a live track: indexes it, creates artwork classes */
  attach(r,artBlob){
    const t=T[r.id]||(T[r.id]={});Object.assign(t,r,{local:true,ar:null,al:null,plays:0,trend:0});
    if(artBlob){
      if(t.artUrl)try{URL.revokeObjectURL(t.artUrl)}catch(e){}
      t.artUrl=URL.createObjectURL(artBlob);t.artKey='lt'+t.art;artFromUrl(t.artKey,t.artUrl);
    }
    if(!LOCAL.includes(t))LOCAL.push(t);
    return t;
  },
  /* the record that gets persisted: no runtime fields */
  slim(t){const{id,n,artist,album,albumArtist,year,genre,no,disc,dur,file,size,mb,fmt,addedAt,art,artMime,lyrics,isrc,iswc,mbid}=t;return{id,n,artist,album,albumArtist,year,genre,no,disc,dur,file,size,mb,fmt,addedAt,art,artMime,lyrics,isrc,iswc,mbid}},
  async import(files){
    files=Array.from(files||[]);
    if(S.imp){toast('An import is already running');return}
    const audio=files.filter(f=>this.isAudio(f));
    if(!audio.length){toast(files.length?'No audio files found in that selection':'Nothing selected');return}
    const imp=S.imp={done:0,total:audio.length,added:0,dup:0,bad:[],full:false};this.paint();
    for(const f of audio){
      try{
        const id='lt'+await this.fid(f);
        if(T[id]&&T[id].local){imp.dup++;continue}
        const tags=await Tags.read(f).catch(()=>({}));
        const pr=await this.probe(f);
        if(!pr){imp.bad.push(f.name);continue}
        const art=tags.picture&&tags.picture.data&&tags.picture.data.length?id.slice(2,10)+(tags.picture.data.length).toString(16):null;
        const rec={id,n:tags.title||Tags.titleFromName(f.name),artist:tags.artist||'',album:tags.album||'',albumArtist:tags.albumArtist||tags.artist||'',year:tags.year||null,genre:tags.genre||'',no:tags.track||null,disc:tags.disc||null,
          dur:isFinite(pr.dur)&&pr.dur>0?Math.round(pr.dur):0,file:f.name,size:f.size,mb:Math.max(1,Math.round(f.size/1048576)),fmt:tags.format||(f.name.split('.').pop()||'').toLowerCase(),addedAt:Date.now(),isrc:Catalogue.isrc(tags.isrc),iswc:Catalogue.iswc(tags.iswc),mbid:Catalogue.mbid(tags.mbid),art,artMime:art?tags.picture.mime||'image/jpeg':null,lyrics:tags.lyrics||''};
        let artBlob=null;
        try{
          await Store.putBlob(id,f);
          if(art){artBlob=new Blob([tags.picture.data],{type:rec.artMime});await Store.putBlob('art:'+art,artBlob)}
        }catch(e){await Store.delBlob(id);imp.full=true;imp.bad.push(f.name+' (storage full)');break}
        this.attach(rec,artBlob);imp.added++;
      }catch(e){imp.bad.push(f.name)}
      finally{imp.done++;this.paint()}
    }
    S.imp=null;
    const parts=[];
    if(imp.added)parts.push(plural(imp.added,'track')+' added');
    if(imp.dup)parts.push(plural(imp.dup,'file')+' already in your library');
    if(imp.bad.length)parts.push(imp.bad.length+' could not be imported'+(imp.full?' — browser storage is full':' — this browser can’t play '+(imp.bad.length===1?'it':'them')));
    toast(parts.join(' · ')||'Nothing imported');
    if(imp.bad.length)console.warn('Melune import skipped:',imp.bad);
    Persist.soon();render();
  },
  paint(){
    const i=S.imp;$$('[data-imp]').forEach(e=>{e.textContent=i?'Importing '+i.done+' of '+i.total+'…':e.dataset.idle||''});
    $$('[data-act="addfiles"],[data-act="addfolder"]').forEach(b=>{b.disabled=!!i});
  },
  async remove(id){
    const t=T[id];if(!t||!t.local)return;
    const wasCur=curId()===id;
    LOCAL.splice(LOCAL.indexOf(t),1);
    S.likes.delete(id);S.pls.forEach(p=>{p.tr=p.tr.filter(x=>x!==id)});
    S.history=S.history.filter(h=>h.id!==id);S.recents=S.recents;delete S.plays[id];
    S.q.hist=S.q.hist.filter(x=>x!==id);
    const q=S.q;
    if(wasCur)Engine.stop();
    const keep=[];let ni=q.i,nn=q.nextN;
    q.list.forEach((x,k)=>{if(x===id){if(k<q.i)ni--;else if(k>q.i&&k<=q.i+q.nextN)nn--}else keep.push(x)});
    q.list=keep;q.i=clamp(ni,0,Math.max(0,keep.length-1));q.nextN=Math.max(0,nn);q.pre=null;
    if(wasCur){S.play.on=false;S.play.pos=0}
    /* a queue can never be empty: the player always has a current track. This must happen before any await. */
    if(!q.list.length){q.list=['al1_0'];q.i=0;q.nextN=0;S.play.on=false;S.play.pos=0}
    delete T[id];
    if(t.artUrl)try{URL.revokeObjectURL(t.artUrl)}catch(e){}
    await Store.delBlob(id);
    if(t.art&&!LOCAL.some(x=>x.art===t.art))await Store.delBlob('art:'+t.art);
    Persist.soon();
  },
  /* grouped views of the local library. Albums group by album artist + album, never by title alone. */
  albums(){
    const m=new Map();
    LOCAL.forEach(t=>{const al=t.album||'Unknown album',ar=t.albumArtist||t.artist||'Unknown artist',k=(ar+'\u0000'+al).toLowerCase();let g=m.get(k);if(!g){g={id:hash(k).toString(36),t:al,ar,ids:[],y:t.year,key:t.artKey||'local'};m.set(k,g)}g.ids.push(t.id);if(g.key==='local'&&t.artKey)g.key=t.artKey;if(!g.y&&t.year)g.y=t.year});
    const out=[...m.values()];out.forEach(g=>g.ids.sort((a,b)=>((T[a].disc||1)-(T[b].disc||1))||((T[a].no||999)-(T[b].no||999))||T[a].n.localeCompare(T[b].n)));
    return out.sort((a,b)=>a.t.localeCompare(b.t));
  },
  artists(){
    const m=new Map();
    LOCAL.forEach(t=>{const ar=t.artist||'Unknown artist',k=ar.toLowerCase();let g=m.get(k);if(!g){g={id:hash(k).toString(36),n:ar,ids:[],key:t.artKey||'local'};m.set(k,g)}g.ids.push(t.id);if(g.key==='local'&&t.artKey)g.key=t.artKey});
    return [...m.values()].sort((a,b)=>a.n.localeCompare(b.n));
  },
  album(id){return this.albums().find(a=>a.id===id)||null},
  artist(id){return this.artists().find(a=>a.id===id)||null},
  bytes(){return LOCAL.reduce((s,t)=>s+(t.size||(t.mb||0)*1048576),0)}
};
