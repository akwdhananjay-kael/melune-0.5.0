/* ===== MELUNE · STATE (save, restore, boot) =====
   buildState() is what Persist writes to IndexedDB. restoreState() reads it back before the first render.
   The document is versioned (STATE_VERSION). Unknown ids are dropped rather than trusted. */
function buildState(){
  return{
    v:STATE_VERSION,melune:1,savedAt:Date.now(),
    settings:S.set,likes:[...S.likes],saved:[...S.saved],follows:[...S.follows],
    playlists:S.pls,shelves:S.shelves,sources:S.srcs.map(({id,n,enabled,search,path})=>({id,n,enabled,search,path})),
    history:S.history,recents:S.recents,plays:S.plays,libTab:S.libTab,localView:S.localView||'tracks',
    play:{shuffle:S.play.shuffle,repeat:S.play.repeat,vol:S.play.vol,ctx:S.play.ctx,pos:Math.round(S.play.pos*10)/10},
    q:{list:S.q.list,i:S.q.i,nextN:S.q.nextN,hist:S.q.hist,pre:S.q.pre},
    local:LOCAL.map(t=>Library.slim(t)),
    remote:Sources.persistable(),
    acct:Account.persistable(),acctLast:S.acctLast,devId:S.devId
  };
}
const DEFAULT_QUEUE=()=>({list:['al1_0','al1_1','al1_2','al1_3','al1_4'],i:2,pre:null,nextN:0,hist:[]});
async function restoreState(){
  await Store.init();
  const d=await Store.getState();
  if(!d||typeof d!=='object'||!d.melune)return false;
  const have=await Store.keys();
  let lost=0;
  for(const r of (Array.isArray(d.local)?d.local:[])){
    if(!r||typeof r.id!=='string')continue;
    if(have&&!have.includes(r.id)){lost++;continue}
    let ab=null;if(r.art)ab=await Store.getBlob('art:'+r.art);
    Library.attach(r,ab);
  }
  Sources.restore(d.remote);
  Account.restore(d);
  applySnapshot(d);   // settings, likes, saved, follows, playlists, shelves, sources (drops ids that no longer exist)
  S.history=(d.history||[]).filter(h=>h&&T[h.id]&&Number.isFinite(h.at)).slice(0,2000);
  S.recents=(d.recents||[]).filter(x=>typeof x==='string').slice(0,8);
  S.plays={};Object.entries(d.plays||{}).forEach(([k,v])=>{if(T[k]&&v>0)S.plays[k]=v|0});
  if(['playlists','albums','artists','liked','recent','history','local'].includes(d.libTab))S.libTab=d.libTab;
  if(['tracks','albums','artists'].includes(d.localView))S.localView=d.localView;
  const p=d.play||{};
  S.play.shuffle=!!p.shuffle;S.play.repeat=['off','all','one'].includes(p.repeat)?p.repeat:'off';
  S.play.vol=clamp(+p.vol>=0?+p.vol:78,0,100);S.play.ctx=typeof p.ctx==='string'?p.ctx.slice(0,80):'';S.play.on=false;
  const q=d.q||{},list=(q.list||[]).filter(id=>T[id]);
  if(list.length){
    const before=(q.list||[]).slice(0,q.i||0).filter(id=>T[id]).length;
    S.q={list,i:clamp(before,0,list.length-1),pre:null,nextN:0,hist:(q.hist||[]).filter(id=>T[id]).slice(0,50)};
    S.q.nextN=clamp(q.nextN|0,0,list.length-1-S.q.i);
    S.play.pos=clamp(+p.pos||0,0,Math.max(0,cur().dur-1));   // restored paused; Play resumes from here
  }else{S.q=DEFAULT_QUEUE();S.play.pos=0}
  if(lost)setTimeout(()=>toast(plural(lost,'imported track')+' could not be found in browser storage and '+(lost===1?'was':'were')+' removed from your library'),600);
  return true;
}
/* Everything the listener has imported, saved, or changed is removed. */
async function wipeEverything(){
  Engine.stop();await Account.detach();
  LOCAL.slice().forEach(t=>{if(t.artUrl)try{URL.revokeObjectURL(t.artUrl)}catch(e){}delete T[t.id]});LOCAL.length=0;
  S.plays={};S.q=DEFAULT_QUEUE();S.play={...S.play,on:false,pos:0,shuffle:false,repeat:'off',vol:78,ctx:''};Player.sess=null;
  freshStart();
  await Store.clearAll();Persist.t&&clearTimeout(Persist.t);await Persist.flush();
}
