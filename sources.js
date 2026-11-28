/* ===== MELUNE · SOURCES =====
   Glue between the app and the provider registry (shared/providers.js), the catalogue rules (shared/catalogue.js) and rights (shared/rights.js).
   Built-in sources (local files, sample catalogue) are described here so the Sources screen can show their real capabilities.
   Remote providers are added with Sources.connect(adapter); none ships in this build because a provider needs credentials, a licence and the
   backend that holds its secrets (Phase E). Everything below is exercised by tests with a mock provider. */
const Reg=Providers.createRegistry({log:()=>{}});
Reg.register({id:'dev',name:'Local files',kind:'local',builtin:true,capabilities:{trackSearch:true,artistSearch:true,albumSearch:true,playlists:true,playback:true,lyrics:true,offline:true}});
Reg.register({id:'cat',name:'Melune Sample Catalogue',kind:'demo',builtin:true,capabilities:{trackSearch:true,artistSearch:true,albumSearch:true,playlists:true}});

const Sources={
  /* one unified recording record for any track, built on demand. Local and demo tracks keep their own shape; this is the catalogue view of them. */
  recOf(t){
    if(t.rec)return t.rec;
    if(t._rec)return t._rec;
    return t._rec=Catalogue.recording({id:t.id,title:t.n,artists:[{name:tArtist(t)}],album:{title:tAlbum(t),year:t.year||null},isrc:t.isrc,iswc:t.iswc,mbid:t.mbid,durationMs:(t.dur||0)*1000,genres:t.genre?[t.genre]:[]},{provider:t.local?'dev':t.src||'cat',ref:t.id});
  },
  /* can this track be played right now, and if not, why */
  availability(t){
    if(!t)return{ok:false,state:'unknown',reason:'Track not found'};
    if(t.local)return Rights.check(Rights.local());
    if(t.rec){
      if(!Reg.get(t.src))return{ok:false,state:'unavailable',reason:'Its source is not connected'};
      if(!Reg.get(t.src).capabilities.playback)return{ok:false,state:'no_playback',reason:Reg.get(t.src).name+' provides search only, not playback'};
      return Rights.check(t.rec.rights,{territory:S.set.region||undefined},'stream');
    }
    return Rights.check(Rights.demo());
  },
  sourceName(t){
    if(t.local)return 'Local files';
    if(t.rec){const a=Reg.get(t.src);return a?a.name:t.src}
    return 'Sample catalogue';
  },
  /* plain-language capability list for the Sources screen */
  capLine(id){
    const a=Reg.get(id);
    if(!a)return 'Not connected. Capabilities are shown once it is connected.';
    const c=a.capabilities,out=[];
    if(c.trackSearch||c.artistSearch||c.albumSearch)out.push('Search');
    if(c.playlists)out.push('Playlists');
    out.push(c.playback?'Playback':'No audio playback');
    if(c.lyrics)out.push('Lyrics');
    if(c.offline)out.push('Offline');
    if(c.quality.length)out.push('Quality: '+c.quality.join(', '));
    return out.join(' · ');
  },
  /* ----- remote tracks: provider results become ordinary tracks so every screen can show and queue them ----- */
  add(rec){
    const id='rt_'+rec.source.provider+'_'+hash(rec.source.ref).toString(36);
    const t=T[id]||(T[id]={});
    Object.assign(t,{id,n:rec.title,artist:rec.primaryArtist||'',album:rec.album?rec.album.title:'',year:rec.album?rec.album.year:null,genre:(rec.genres||[])[0]||'',dur:Math.round((rec.durationMs||0)/1000),
      src:rec.source.provider,rec,remote:true,ar:null,al:null,isrc:rec.isrc,iswc:rec.iswc,mbid:rec.mbid,plays:0,trend:0,sources:rec.sources||[rec.source]});
    return t;
  },
  connect(adapter){
    Reg.register(adapter);
    if(!S.srcs.find(s=>s.id===adapter.id))S.srcs.push({id:adapter.id,n:adapter.name,kind:'Provider',status:'active',enabled:true,search:true,path:'',remote:true});
    render();
  },
  disconnect(id){
    Reg.unregister(id);S.srcs=S.srcs.filter(s=>s.id!==id);
    if(S.sq.remote)S.sq.remote=null;
    render();
  },
  remoteTargets(){return Reg.list().filter(p=>!p.builtin&&p.capabilities.trackSearch&&srcOn(p.id)&&(S.srcs.find(s=>s.id===p.id)||{}).search)},
  _t:0,_seq:0,
  search(q){
    clearTimeout(this._t);q=(q||'').trim();
    const targets=this.remoteTargets();
    if(!q||!targets.length){S.sq.remote=null;this._seq++;return}
    const my=++this._seq;S.sq.remote={q,loading:true,items:[],errors:[]};
    this._t=setTimeout(async()=>{
      const r=await Reg.search(q,{types:['tracks'],limit:20,only:targets.map(x=>x.id)});
      if(my!==this._seq)return;
      const merged=Catalogue.mergeResults(r.results.tracks);
      S.sq.remote={q,loading:false,items:merged.map(rec=>this.add(rec).id),errors:r.errors};
      updateSearch();
    },420);
  },
  /* the queue and likes may hold provider tracks across restarts: keep their records (not their audio) */
  persistable(){
    const keep=new Set([...S.q.list,...S.likes,...S.pls.flatMap(p=>p.tr)]);
    return Object.values(T).filter(t=>t.remote&&keep.has(t.id)).slice(0,500).map(t=>t.rec);
  },
  restore(recs){(Array.isArray(recs)?recs:[]).forEach(r=>{try{if(r&&r.kind==='recording'&&r.source&&typeof r.source.provider==='string'&&typeof r.title==='string')Sources.add(r)}catch(e){}})}
};
