/* ===== MELUNE · VIEWS (1/2) =====
   shared components · Home · Explore · Search · Library · detail pages · Queue */
const CTX={};let ctxN=0;
const reg=ids=>{const k='c'+(ctxN++);CTX[k]=ids;return k};
const agoDays=d=>d<=0?'today':d===1?'yesterday':d<30?d+' days ago':d<365?Math.round(d/30)+' mo ago':'over a year ago';
const hl=(s,q)=>{if(!q)return esc(s);const tk=q.trim().split(/\s+/)[0].toLowerCase();const i=tk?s.toLowerCase().indexOf(tk):-1;return i<0?esc(s):esc(s.slice(0,i))+'<mark>'+esc(s.slice(i,i+tk.length))+'</mark>'+esc(s.slice(i+tk.length))};
const artEl=(key,cls='',inner='')=>`<div class="art ${A(key)} ${cls}">${inner}</div>`;
const eqbHTML=`<span class="eqb" aria-hidden="true"><i></i><i></i><i></i></span>`;
const emptyState=(icon,title,msg,btn='')=>`<div class="empty"><span class="ico">${ic(icon)}</span><h3>${esc(title)}</h3><p>${msg}</p>${btn}</div>`;
const artistTracks=id=>TRACKS.filter(t=>t.ar===id).sort((a,b)=>b.plays-a.plays).map(t=>t.id);
const genreTracks=id=>TRACKS.filter(t=>AL[t.al].g===id).sort((a,b)=>b.plays-a.plays).map(t=>t.id);
const genreAlbums=id=>ALBUMS.filter(a=>a.g===id);

/* x = "kind:id" -> playable list */
function xList(x){
  const[k,id]=x.split(':');
  if(k==='al')return{ids:AL[id].tracks,label:'Album · '+AL[id].t};
  if(k==='pl'){const p=findPl(id);return{ids:p.tr,label:'Playlist · '+p.n}}
  if(k==='co')return{ids:colTracks(CO[id]),label:(CO[id].kind==='mix'?'Mix · ':'Collection · ')+CO[id].n};
  if(k==='ar')return{ids:artistTracks(id),label:'Artist · '+AR[id].n};
  if(k==='gn')return{ids:genreTracks(id),label:'Genre · '+GN[id].n};
  if(k==='la'){const a=Library.album(id);return a?{ids:a.ids,label:'Local album · '+a.t}:{ids:[],label:''}}
  if(k==='lar'){const a=Library.artist(id);return a?{ids:a.ids,label:'Local artist · '+a.n}:{ids:[],label:''}}
  if(k==='lall')return{ids:LOCAL.slice().sort((a,b)=>a.n.localeCompare(b.n)).map(t=>t.id),label:'Local music'};
  return{ids:[],label:''};
}

/* ---------- cards ---------- */
function card(o){
  return `<div class="sc${o.round?' ar':''}"><button class="sc-hit" data-act="go" data-r="${o.r}">${artEl(o.key)}<span><span class="t1">${esc(o.t)}</span><span class="t2">${esc(o.s)}</span></span></button>${o.play?`<button class="ib pl sc-play" data-act="playx" data-x="${o.play}" aria-label="Play ${esc(o.t)}">${ic('play')}</button>`:''}</div>`;
}
const cAlbum=(a,sub)=>card({key:a.key,t:a.t,s:sub||(a.y+' · '+AR[a.ar].n),r:'al-'+a.id,play:'al:'+a.id});
const cArtist=a=>card({key:a.key,t:a.n,s:'Artist',r:'ar-'+a.id,play:'ar:'+a.id,round:true});
const cGenre=g=>card({key:g.key,t:g.n,s:'Genre',r:'gn-'+g.id,play:'gn:'+g.id});
const cCo=c=>card({key:c.key,t:c.n,s:c.kind==='mix'?plural(colTracks(c).length,'track'):(c.kind==='mood'?'Mood':'Activity'),r:'co-'+c.id,play:'co:'+c.id});
const cFp=f=>card({key:f.key,t:f.n,s:'Featured · '+plural(f.ids.length,'song'),r:'pl-'+f.id,play:'pl:'+f.id});
const cPl=p=>card({key:p.key,t:p.n,s:'Playlist · '+plural(p.tr.length,'song'),r:'pl-'+p.id,play:'pl:'+p.id});
const userPls=()=>S.pls.map(p=>findPl(p.id));
function tile(c,r,sub){return `<button class="tile ${A(c.key)}" data-act="go" data-r="${r}"><span><b>${esc(c.n)}</b><small>${esc(sub)}</small></span></button>`}

function shelf(id,title,items,all){
  return `<section aria-labelledby="h-${id}"><div class="sec-h"><h2 class="h2" id="h-${id}">${esc(title)}</h2><span class="row gap8">${all?`<button class="link" data-act="go" data-r="more-${id}">See all</button>`:''}<span class="scroll-b"><button class="ib sm" data-act="scroll" data-d="-1" aria-label="Scroll ${esc(title)} back">${ic('chl')}</button><button class="ib sm" data-act="scroll" data-d="1" aria-label="Scroll ${esc(title)} forward">${ic('chr')}</button></span></span></div><div class="shelf">${items.join('')}</div></section>`;
}

/* ---------- track rows ---------- */
function trackRow(t,o={}){
  const on=curId()===t.id;
  const lead=o.rank!=null?`<span class="rank">${o.rank}</span>`:artEl(tArtKey(t));
  const sub=hasTags(t)?(t.artist||'Unknown artist')+(o.noAlbum||!t.album?'':' · '+t.album):tArtist(t)+(o.noAlbum?'':' · '+tAlbum(t));
  const av=Sources.availability(t);
  const main=`<button class="tr-main" data-act="rowplay" data-ctx="${o.ctx}" data-i="${o.i}" aria-label="Play ${esc(t.n)} by ${esc(tArtist(t))}">${lead}<span class="txt"><span class="t1">${o.q?hl(t.n,o.q):esc(t.n)}${on?' '+eqbHTML:''}</span><span class="t2">${esc(sub)}</span></span></button>`;
  const badge=!av.ok?`<span class="badge mu" style="flex:none" title="${esc(av.reason)}">Unavailable</span>`:(S.set.srcBadges&&hasTags(t)&&!o.noBadge)?`<span class="badge mu" style="flex:none">${esc(t.local?'Local':Sources.sourceName(t))}</span>`:'';
  const dur=`<span class="dur">${o.when||fmt(t.dur)}</span>`;
  let b;
  if(o.mode==='edit')b=`<span class="ib sm" aria-hidden="true" style="cursor:grab">${ic('grip')}</span><button class="ib sm" data-act="plmove" data-id="${o.pl}" data-i="${o.i}" data-d="-1" aria-label="Move ${esc(t.n)} up"${o.i===0?' disabled':''}>${ic('up')}</button><button class="ib sm" data-act="plmove" data-id="${o.pl}" data-i="${o.i}" data-d="1" aria-label="Move ${esc(t.n)} down"${o.last?' disabled':''}>${ic('down')}</button><button class="ib sm" data-act="plrm" data-id="${o.pl}" data-i="${o.i}" aria-label="Remove ${esc(t.n)} from playlist">${ic('trash')}</button>`;
  else if(o.mode==='queue')b=`<button class="ib sm" data-act="qmove" data-i="${o.abs}" data-d="-1" aria-label="Move ${esc(t.n)} up"${o.first?' disabled':''}>${ic('up')}</button><button class="ib sm" data-act="qmove" data-i="${o.abs}" data-d="1" aria-label="Move ${esc(t.n)} down"${o.last?' disabled':''}>${ic('down')}</button><button class="ib sm" data-act="qrm" data-i="${o.abs}" aria-label="Remove ${esc(t.n)} from queue">${ic('x')}</button>`;
  else{const lk=isLiked(t.id);b=`<button class="ib sm like${lk?' on':''}" data-act="like" data-id="${t.id}" aria-pressed="${lk}" aria-label="${lk?'Unlike':'Like'} ${esc(t.n)}">${ic(lk?'heartf':'heart')}</button><button class="ib sm" data-act="tmenu" data-id="${t.id}"${o.pl?` data-pl="${o.pl}"`:''} aria-label="More actions for ${esc(t.n)}">${ic('dots')}</button>`}
  const dr=o.drag?` draggable="true" data-drag="${o.drag}" data-di="${o.di}"`:'';
  return `<div class="tr${on?' cur':''}${av.ok?'':' na'}"${dr}>${main}${badge}${dur}${b}</div>`;
}
function trackList(ids,o={}){
  const ctx=reg(ids);
  return `<div class="tl" role="list">${ids.map((id,i)=>trackRow(T[id],{...o,ctx,i,last:i===ids.length-1,rank:o.numbered?i+1:null,di:i})).join('')}</div>`;
}
const playBtns=(x,ids)=>`<button class="btn btn-play" data-act="playx" data-x="${x}"${ids&&!ids.length?' disabled':''}>${ic('play')} Play</button><button class="btn btn-g" data-act="shufx" data-x="${x}"${ids&&!ids.length?' disabled':''}>${ic('shuffle')} Shuffle</button>`;
const subHead=(title,extra='',label)=>`<div class="sub-h"><button class="ib back" data-act="back" aria-label="Go back">${ic('chl')}</button>${label?`<p class="h1">${esc(title)}</p>`:`<h1 class="h1" tabindex="-1" data-h1>${esc(title)}</h1>`}${extra}</div>`;/* label=true: the page's own h1 lives in the hero below */

/* ---------- HOME ---------- */
function greetParts(){
  const h=new Date().getHours(),n=S.set.displayName.trim();
  const g=h<5?'Still up':h<12?'Good morning':h<17?'Good afternoon':h<22?'Good evening':'Good night';
  return{h,title:S.set.greeting?(n?g+', '+n:g):'Home',sub:h<5?'Something soft for the small hours.':h<12?'Start the day with something good.':h<17?'Keep the afternoon moving.':'Wind down or pick up where you left off.'};
}
function featuredRule(){const h=new Date().getHours();return FEAT_RULES[h<12?0:h<17?1:2]}
const SH={
  mix:{t:'Made for You',list:()=>MIXES.map(cCo)},
  rot:{t:'Your Rotation',list:()=>{const cnt={};S.history.forEach(h=>{const t=T[h.id];if(t&&t.al)cnt[t.al]=(cnt[t.al]||0)+1});return ALBUMS.slice().sort((a,b)=>((S.set.useHistory?(cnt[b.id]||0)*100:0)+b.plays/10)-((S.set.useHistory?(cnt[a.id]||0)*100:0)+a.plays/10)).map(a=>cAlbum(a,AR[a.ar].n))}},
  recent:{t:'Recently Added',list:()=>ALBUMS.slice().sort((a,b)=>a.added-b.added).map(a=>cAlbum(a,'Added '+agoDays(a.added)))},
  disc:{t:'Discover Something New',list:()=>{const pr=S.set.genres;return ALBUMS.filter(a=>!S.saved.has(a.id)).sort((a,b)=>(pr.includes(b.g)?1:0)-(pr.includes(a.g)?1:0)||b.plays-a.plays).map(a=>cAlbum(a,GN[a.g].n+' · '+AR[a.ar].n))}},
  pls:{t:'Your Playlists',list:()=>[cPl(findPl('liked')),...userPls().map(cPl)]},
  newrel:{t:'New Releases',list:()=>ALBUMS.filter(a=>a.rel<=120).sort((a,b)=>a.rel-b.rel).map(a=>cAlbum(a,'New · '+AR[a.ar].n))},
  pop:{t:'Popular Albums',list:()=>ALBUMS.slice().sort((a,b)=>b.plays-a.plays).map(a=>cAlbum(a))},
  gen:{t:'Recommended Genres',list:()=>GENRES.slice().sort((a,b)=>(S.set.genres.includes(b.id)?1:0)-(S.set.genres.includes(a.id)?1:0)).map(cGenre)}
};
function vHome(){
  const gp=greetParts(),fr=featuredRule(),fc=CO[fr.co],t=cur();
  const newest=ALBUMS.slice().sort((a,b)=>a.added-b.added)[0];
  const fa=[...S.follows][0],far=fa?AR[fa]:ARTISTS[0];
  const qp=[
    {key:'liked',t:'Liked Songs',s:plural(S.likes.size,'song'),r:'pl-liked'},
    {key:fc.key,t:fc.n,s:'Mood · picked for now',r:'co-'+fc.id},
    {key:newest.key,t:newest.t,s:'Album · added '+agoDays(newest.added),r:'al-'+newest.id},
    {key:far.key,t:far.n,s:fa?'Artist · you follow':'Artist · to start with',r:'ar-'+far.id}
  ];
  return `<div class="vw">
  <header class="row between"><div class="row" style="gap:10px"><span style="width:34px;height:34px;display:grid">${LOGO}</span><span class="h2" style="font-size:20px">Melune</span></div>
   <div class="row gap8"><button class="ib" data-act="go" data-r="prefs" aria-label="Settings">${ic('sliders')}</button><button class="ib" data-act="go" data-r="profile" aria-label="Your profile" style="padding:0">${artEl('av'+S.set.avatar,'round').replace('class="art','style="width:38px" class="art')}</button></div></header>
  <div><h1 class="h1" tabindex="-1" data-h1>${esc(gp.title)}</h1><p class="sub" style="margin-top:6px">${esc(gp.sub)}</p></div>
  <section class="feat" aria-label="Featured collection"><div><span class="eyebrow">Curated · chosen by time of day</span><h2 style="margin-top:6px">${esc(fr.t)}</h2><p>${esc(fr.d)}</p><button class="btn btn-p" data-act="go" data-r="co-${fc.id}">${ic('compass')} Explore Collection</button></div>${artEl(fc.key)}</section>
  <section aria-labelledby="h-qp"><h2 class="h2 sr" id="h-qp">Quick picks</h2><div class="qp">${qp.map(q=>`<button class="qpc" data-act="go" data-r="${q.r}">${artEl(q.key)}<span style="min-width:0"><span class="t1" style="display:block">${esc(q.t)}</span><span class="t2" style="display:block">${esc(q.s)}</span></span></button>`).join('')}</div></section>
  <section aria-label="Continue listening"><div class="cont card"><button class="row grow" data-act="np" style="min-width:0" aria-label="Open player for ${esc(t.n)}">${artEl(tArtKey(t))}<span class="grow" style="display:block;min-width:0"><span class="eyebrow" style="display:block">Continue listening</span><span class="t1" style="display:block;margin:2px 0 0">${esc(t.n)}</span><span class="t2" style="display:block;margin-bottom:8px">${esc(tArtist(t))}</span><span class="prog" style="display:block"><i data-cprog style="width:${(S.play.pos/t.dur*100).toFixed(1)}%"></i></span></span></button><button class="ib pl" style="width:48px;height:48px" data-act="toggle" data-pp aria-label="${S.play.on?'Pause':'Play'}">${ic(S.play.on?'pause':'play')}</button></div></section>
  ${S.shelves.filter(s=>s.on).map(s=>shelf(s.id,SH[s.id].t,SH[s.id].list().slice(0,10),true)).join('')}
  <div><button class="btn btn-g btn-s" data-act="shelvesmodal">${ic('sliders')} Customize Home</button></div>
  </div>`;
}
function vMore(id){
  const s=SH[id];if(!s)return vNotFound();
  return `<div class="vw">${subHead(s.t)}<div class="grid">${s.list().join('')}</div></div>`;
}

/* ---------- EXPLORE ---------- */
function vExplore(){
  const gens=GENRES.slice().sort((a,b)=>genreTracks(b.id).length-genreTracks(a.id).length);
  const trending=TRACKS.slice().sort((a,b)=>b.trend-a.trend).slice(0,10).map(t=>t.id);
  return `<div class="vw">
  <div><h1 class="h1" tabindex="-1" data-h1>Explore</h1><p class="sub" style="margin-top:6px">Genres, moods and collections to get lost in.</p></div>
  <button class="sbox" data-act="go" data-r="search" style="width:100%;color:var(--fg3)" aria-label="Search Melune">${ic('search')}<span style="flex:1;text-align:left">Search songs, artists, albums…</span></button>
  <section aria-labelledby="h-g"><div class="sec-h"><h2 class="h2" id="h-g">Popular Genres</h2><button class="link" data-act="go" data-r="more-gen">See all</button></div><div class="tiles">${gens.slice(0,8).map(g=>tile(g,'gn-'+g.id,plural(genreAlbums(g.id).length,'album'))).join('')}</div></section>
  <section aria-labelledby="h-m"><div class="sec-h"><h2 class="h2" id="h-m">Moods</h2></div><div class="tiles">${MOODS.map(m=>tile(m,'co-'+m.id,plural(colTracks(m).length,'track'))).join('')}</div></section>
  <section aria-labelledby="h-a"><div class="sec-h"><h2 class="h2" id="h-a">Activities</h2></div><div class="tiles">${ACTIVITIES.map(m=>tile(m,'co-'+m.id,plural(colTracks(m).length,'track'))).join('')}</div></section>
  ${shelf('newrel','New Releases',SH.newrel.list(),true)}
  ${shelf('pop','Popular Albums',SH.pop.list().slice(0,10),true)}
  ${shelf('fp','Featured Playlists',FEATURED.map(cFp),false)}
  <section aria-labelledby="h-t"><div class="sec-h"><h2 class="h2" id="h-t">Trending Music</h2><button class="btn btn-g btn-s" data-act="playids" data-ctx="${reg(trending)}" data-label="Trending Music">${ic('play')} Play all</button></div>${trackList(trending,{numbered:true})}</section>
  </div>`;
}

/* ---------- SEARCH ---------- */
function runSearch(q,f){
  const toks=q.toLowerCase().split(/\s+/).filter(Boolean);
  const sc=s=>{s=s.toLowerCase();if(!toks.every(t=>s.includes(t)))return 0;return s.startsWith(toks[0])?3:s.includes(' '+toks[0])?2:1};
  const r={tracks:[],artists:[],albums:[],playlists:[],genres:[],local:[],sources:[]};
  const idq=Catalogue.idQuery(q);   // an ISRC, ISWC or MusicBrainz id in the box searches by that identifier
  const cat=S.srcs.find(s=>s.id==='cat'),dev=S.srcs.find(s=>s.id==='dev');
  if(cat.search)TRACKS.forEach(t=>{const a=AL[t.al],s=sc(t.n)*3+sc(t.n+' '+AR[t.ar].n+' '+a.t+' '+GN[a.g].n);if(s&&(!S.sq.liked||isLiked(t.id)))r.tracks.push([s+t.plays/2000,t.id])});
  ARTISTS.forEach(a=>{const s=sc(a.n)*3+sc(a.n+' '+GN[a.g].n);if(s)r.artists.push([s,a.id])});
  ALBUMS.forEach(a=>{const s=sc(a.t)*3+sc(a.t+' '+AR[a.ar].n+' '+a.y+' '+GN[a.g].n);if(s)r.albums.push([s,a.id])});
  [...S.pls.map(p=>({id:p.id,n:p.n,d:p.d})),{id:'liked',n:'Liked Songs',d:''},...FEATURED].forEach(p=>{const s=sc(p.n)*3+sc(p.n+' '+(p.d||''));if(s)r.playlists.push([s,p.id])});
  GENRES.forEach(g=>{const s=sc(g.n)*3+sc(g.n+' '+g.d);if(s)r.genres.push([s,'gn-'+g.id,g])});
  [...MOODS,...ACTIVITIES].forEach(c=>{const s=sc(c.n)*3+sc(c.n+' '+c.d);if(s)r.genres.push([s,'co-'+c.id,c])});
  if(idq&&dev.enabled&&dev.search)LOCAL.forEach(l=>{if(l[idq.kind]===idq.value)r.local.push([99,l.id])});
  else if(dev.enabled&&dev.search)LOCAL.forEach(l=>{const s=sc(l.n)*3+sc(l.n+' '+l.artist+' '+l.album+' '+l.genre+' '+l.file+' local');if(s&&(!S.sq.liked||isLiked(l.id)))r.local.push([s,l.id])});
  S.srcs.forEach(s=>{const x=sc(s.n)*3+sc(s.n+' '+s.kind+' source provider '+s.status);if(x)r.sources.push([x,s.id])});
  Object.keys(r).forEach(k=>r[k].sort((a,b)=>b[0]-a[0]));
  return r;
}
const SEARCH_TRY=['rain','night drive','instrumental','Nova Vale','jazz','study','local','ambient'];
function searchChips(counts){
  const F=[['all','All'],['tracks','Tracks'],['artists','Artists'],['albums','Albums'],['playlists','Playlists'],['genres','Genres'],['local','Local'],['sources','Sources']];
  return `<div class="chips" role="group" aria-label="Filter results">${F.map(([k,l])=>`<button class="chip" aria-pressed="${S.sq.f===k}" data-act="sfilter" data-f="${k}">${l}${counts&&k!=='all'&&counts[k]!=null?` <span class="num" style="opacity:.7">${counts[k]}</span>`:''}</button>`).join('')}<button class="chip" aria-pressed="${S.sq.liked}" data-act="sliked">${ic('heart')} Liked only</button></div>`;
}
function searchBody(){
  const q=S.sq.q.trim();
  if(!q){
    return `${searchChips()}
    ${S.recents.length?`<section><div class="sec-h"><h2 class="h2">Recent searches</h2><button class="link" data-act="clearrecents">Clear all</button></div><ul>${S.recents.map((r,i)=>`<li class="row" style="gap:4px"><button class="mi grow" data-act="recent" data-i="${i}">${ic('clock')}<span>${esc(r)}</span></button><button class="ib sm" data-act="rmrecent" data-i="${i}" aria-label="Remove ${esc(r)} from history">${ic('x')}</button></li>`).join('')}</ul></section>`:`<p class="t3">No recent searches. Your search history appears here.</p>`}
    <section><div class="sec-h"><h2 class="h2">Try searching for</h2></div><div class="chips" style="flex-wrap:wrap">${SEARCH_TRY.map(s=>`<button class="chip" data-act="trysearch" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div></section>
    <section><div class="sec-h"><h2 class="h2">Browse genres</h2></div><div class="tiles">${GENRES.slice(0,8).map(g=>tile(g,'gn-'+g.id,plural(genreAlbums(g.id).length,'album'))).join('')}</div></section>`;
  }
  if(S.sq.loading)return `${searchChips()}<div aria-busy="true" aria-label="Searching">${[0,1,2,3,4,5].map(()=>`<div class="skr"><div class="sk"></div><div style="flex:1"><div class="sk" style="height:12px;width:60%;margin-bottom:8px"></div><div class="sk" style="height:10px;width:35%"></div></div></div>`).join('')}</div>`;
  const R=runSearch(q,S.sq.f);
  const counts={tracks:R.tracks.length,artists:R.artists.length,albums:R.albums.length,playlists:R.playlists.length,genres:R.genres.length,local:R.local.length,sources:R.sources.length};
  const total=Object.values(counts).reduce((a,b)=>a+b,0);
  const f=S.sq.f,all=f==='all',lim=all?6:60;
  const show=k=>(all||f===k)&&R[k].length;
  let out=searchChips(counts);
  const rm=remoteBlock(q);
  if(!total&&!rm)return out+emptyState('search','No results for “'+esc(q)+'”','Check the spelling, try a shorter word, or turn off “Liked only”. Sources that are switched off or excluded from search are not searched.',`<button class="btn btn-g btn-s" data-act="resetsearch">Clear search</button>`)+`<div class="chips" style="flex-wrap:wrap;justify-content:center">${SEARCH_TRY.slice(0,5).map(s=>`<button class="chip" data-act="trysearch" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
  if(f!=='all'&&!R[f].length)return out+emptyState('search','Nothing in '+f,'No '+f+' match “'+esc(q)+'”. Try another category.',`<button class="btn btn-g btn-s" data-act="sfilter" data-f="all">Show all results</button>`);
  const names=new Set(),sug=[];
  [...ARTISTS.map(a=>a.n),...ALBUMS.map(a=>a.t),...TRACKS.map(t=>t.n),...GENRES.map(g=>g.n)].forEach(n=>{if(n.toLowerCase().startsWith(q.toLowerCase())&&n.toLowerCase()!==q.toLowerCase()&&!names.has(n)){names.add(n);sug.push(n)}});
  if(all&&sug.length)out+=`<section><h2 class="eyebrow" style="margin-bottom:6px">Suggestions</h2><ul>${sug.slice(0,4).map(s=>`<li><button class="mi" data-act="trysearch" data-q="${esc(s)}">${ic('search')}<span>${hl(s,q)}</span></button></li>`).join('')}</ul></section>`;
  const head=(t,k)=>`<div class="sec-h"><h2 class="h2">${t}</h2>${all&&R[k].length>lim?`<button class="link" data-act="sfilter" data-f="${k}">Show all ${R[k].length}</button>`:''}</div>`;
  if(show('tracks')){const ids=R.tracks.slice(0,lim).map(x=>x[1]);const ctx=reg(ids);out+=`<section>${head('Tracks','tracks')}<div class="tl">${ids.map((id,i)=>trackRow(T[id],{ctx,i,q})).join('')}</div></section>`}
  if(show('artists'))out+=`<section>${head('Artists','artists')}<div class="grid sm">${R.artists.slice(0,all?6:lim).map(x=>cArtist(AR[x[1]])).join('')}</div></section>`;
  if(show('albums'))out+=`<section>${head('Albums','albums')}<div class="grid sm">${R.albums.slice(0,all?6:lim).map(x=>cAlbum(AL[x[1]])).join('')}</div></section>`;
  if(show('playlists'))out+=`<section>${head('Playlists','playlists')}<div class="grid sm">${R.playlists.slice(0,all?6:lim).map(x=>{const p=findPl(x[1]);return cPl(p).replace('Playlist ·',p.editorial?'Featured ·':'Playlist ·')}).join('')}</div></section>`;
  if(show('genres'))out+=`<section>${head('Genres &amp; moods','genres')}<div class="tiles">${R.genres.slice(0,all?6:lim).map(x=>tile(x[2],x[1],x[1].startsWith('gn')?'Genre':'Collection')).join('')}</div></section>`;
  if(show('local')){const ids=R.local.slice(0,lim).map(x=>x[1]);const ctx=reg(ids);out+=`<section>${head('Local music','local')}<div class="tl">${ids.map((id,i)=>trackRow(T[id],{ctx,i,q,noBadge:true})).join('')}</div></section>`}
  if(show('sources'))out+=`<section>${head('Music sources','sources')}<div class="card sg">${R.sources.slice(0,lim).map(x=>{const s=S.srcs.find(z=>z.id===x[1]);return `<button class="srow" data-act="go" data-r="prefs-sources"><span class="ico">${ic(s.id==='dev'?'phone':s.id==='cat'?'db':'server')}</span><span class="tx"><b>${hl(s.n,q)}</b><span>${esc(s.kind)}</span></span>${srcBadge(s)}${ic('chr')}</button>`}).join('')}</div></section>`;
  return out+rm;
}
/* results from connected providers: labelled with their source, failures reported without hiding local results */
function remoteBlock(q){
  const r=S.sq.remote;if(!r||r.q!==q)return '';
  if(r.loading)return `<section aria-busy="true"><div class="sec-h"><h2 class="h2">From connected providers</h2></div><div class="skr"><div class="sk"></div><div style="flex:1"><div class="sk" style="height:12px;width:55%;margin-bottom:8px"></div><div class="sk" style="height:10px;width:30%"></div></div></div></section>`;
  const ids=r.items.filter(id=>T[id]),ctx=ids.length?reg(ids):null;
  const notes=r.errors.map(e=>`<p class="t3" role="status" style="margin-top:8px">${esc(e.name||e.provider)} ${e.partial?'returned some unusable results':'could not be searched'}: ${esc(e.message)}. Your local results are not affected.</p>`).join('');
  if(!ids.length&&!notes)return '';
  return `<section><div class="sec-h"><h2 class="h2">From connected providers</h2></div>${ids.length?`<div class="tl">${ids.map((id,i)=>trackRow(T[id],{ctx,i,q})).join('')}</div>`:''}${notes}</section>`;
}
function srcBadge(s){return s.status==='unavailable'?'<span class="badge mu">Not connected</span>':s.enabled?'<span class="badge">Active</span>':'<span class="badge mu">Off</span>'}
function vSearch(){
  return `<div class="vw"><h1 class="h1" tabindex="-1" data-h1>Search</h1>
  <div class="sbox" role="search">${ic('search')}<input id="q" type="search" placeholder="Songs, artists, albums, playlists, genres…" value="${esc(S.sq.q)}" autocomplete="off" spellcheck="false" aria-label="Search Melune" data-input="search"><button class="ib sm" id="qclear" data-act="resetsearch" aria-label="Clear search"${S.sq.q?'':' hidden'}>${ic('x')}</button></div>
  <div id="sres" aria-live="polite">${searchBody()}</div></div>`;
}

/* ---------- LIBRARY ---------- */
const LIB_TABS=[['playlists','Playlists'],['songs','Liked Songs'],['albums','Albums'],['artists','Artists'],['recent','Recent'],['history','History'],['local','Local Music']];
function dayLabel(ts){const d=new Date(ts),n=new Date();const a=new Date(d.getFullYear(),d.getMonth(),d.getDate()),b=new Date(n.getFullYear(),n.getMonth(),n.getDate());const diff=Math.round((b-a)/864e5);return diff===0?'Today':diff===1?'Yesterday':d.toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'})}
function libContent(){
  const q=S.libQ.trim().toLowerCase(),m=s=>!q||s.toLowerCase().includes(q);
  const tab=S.libTab;
  if(tab==='playlists'){
    const items=[findPl('liked'),...userPls()].filter(p=>m(p.n));
    return `<div class="grid"><button class="sc-hit" data-act="newpl" style="align-items:stretch"><span class="art" style="display:grid;place-items:center;border:2px dashed var(--line);background:var(--surface2)">${ic('plus')}</span><span><span class="t1">New playlist</span><span class="t2">Name it, then add songs</span></span></button>${items.map(cPl).join('')}</div>${q&&!items.length?emptyState('search','No playlists match','Nothing in your playlists matches “'+esc(S.libQ)+'”.'):''}`;
  }
  if(tab==='songs'){
    const ids=[...S.likes].reverse().filter(id=>T[id]&&visibleTrack(T[id])&&m(T[id].n+' '+tArtist(T[id])));
    if(!ids.length)return emptyState('heart',q?'No liked songs match':'No liked songs yet','Tap the heart on any track to keep it here.',`<button class="btn btn-g btn-s" data-act="go" data-r="explore">Browse Explore</button>`);
    return `<div class="row wrap" style="margin-bottom:10px">${playBtns('pl:liked',ids)}<span class="t3">${plural(ids.length,'song')} · ${fmtLong(sumDur(ids))}</span></div>${trackList(ids)}`;
  }
  if(tab==='albums'){const l=ALBUMS.filter(a=>S.saved.has(a.id)&&m(a.t+' '+AR[a.ar].n));return l.length?`<div class="grid">${l.map(a=>cAlbum(a)).join('')}</div>`:emptyState('disc',q?'No albums match':'No saved albums','Save an album from its page and it will appear here.',`<button class="btn btn-g btn-s" data-act="go" data-r="explore">Find albums</button>`)}
  if(tab==='artists'){const l=ARTISTS.filter(a=>S.follows.has(a.id)&&m(a.n));return l.length?`<div class="grid">${l.map(cArtist).join('')}</div>`:emptyState('user',q?'No artists match':'No followed artists','Follow artists to keep up with them here.',`<button class="btn btn-g btn-s" data-act="go" data-r="explore">Find artists</button>`)}
  if(tab==='recent'){
    const seen=new Set(),rp=[];S.history.forEach(h=>{if(!seen.has(h.id)&&T[h.id]&&m(T[h.id].n+' '+tArtist(T[h.id]))){seen.add(h.id);rp.push(h.id)}});
    const ra=ALBUMS.filter(a=>m(a.t+' '+AR[a.ar].n)).sort((a,b)=>a.added-b.added).slice(0,8);
    return `<section><div class="sec-h"><h2 class="h2">Recently Played</h2></div>${rp.length?trackList(rp.slice(0,12)):emptyState('clock','Nothing played yet','Play something and it shows up here.')}</section><section style="margin-top:24px"><div class="sec-h"><h2 class="h2">Recently Added</h2></div><div class="grid">${ra.map(a=>cAlbum(a,'Added '+agoDays(a.added))).join('')}</div></section>`;
  }
  if(tab==='history'){
    const items=S.history.filter(h=>T[h.id]&&m(T[h.id].n+' '+tArtist(T[h.id]))).slice(0,80);
    if(!items.length)return emptyState('clock',S.set.pauseHistory?'History is paused':'No listening history','Listening history is recorded as you play music'+(S.set.pauseHistory?', but you’ve paused it in Privacy settings.':'.'),S.set.pauseHistory?`<button class="btn btn-g btn-s" data-act="go" data-r="prefs-privacy">Privacy settings</button>`:'');
    const ids=items.map(h=>h.id),ctx=reg(ids);let last='',out=`<div class="row between wrap" style="margin-bottom:6px"><span class="t3">${S.set.pauseHistory?'History is paused. New plays are not recorded.':'Newest first'}</span><button class="btn btn-g btn-s" data-act="clearhist">${ic('trash')} Clear history</button></div>`;
    items.forEach((h,i)=>{const d=dayLabel(h.at);if(d!==last){out+=`<h3 class="eyebrow" style="margin:16px 6px 6px">${esc(d)}</h3>`;last=d}out+=trackRow(T[h.id],{ctx,i,when:new Date(h.at).toLocaleTimeString('en',{hour:'numeric',minute:'2-digit'}),noAlbum:false})});
    return out;
  }
  return localTab(m);
}
const impLine=()=>`<span class="t3" data-imp aria-live="polite">${S.imp?'Importing '+S.imp.done+' of '+S.imp.total+'…':''}</span>`;
function localTab(m){
  const dev=S.srcs.find(s=>s.id==='dev');
  if(!dev.enabled)return emptyState('phone','Local files are off','Turn on Local files in Music Sources to see imported music.',`<button class="btn btn-p btn-s" data-act="go" data-r="prefs-sources">Music Sources</button>`);
  const busy=S.imp?' disabled':'';
  const head=`<div class="card pad row between wrap" style="margin-bottom:12px"><div><b>Local files</b><div class="t2">${LOCAL.length?plural(LOCAL.length,'track')+' · '+fmtSize(Library.bytes())+' stored in this browser. Your original files are not changed.':'Add music from this device. Files are copied into this browser’s storage and play without any provider or network.'}</div>${impLine()}</div><div class="row gap8 wrap"><button class="btn btn-p btn-s" data-act="addfiles"${busy}>${ic('plus')} Add files</button><button class="btn btn-g btn-s" data-act="addfolder"${busy}>${ic('folder')} Add folder</button></div></div>`;
  if(!LOCAL.length)return head+emptyState('note','No local music yet','Choose audio files or a folder. MP3, FLAC, Ogg, Opus, M4A/AAC and WAV import where this browser can play them. You can also drop files anywhere on this page.');
  const sub=S.localView||'tracks';
  const seg=`<div class="tabs" role="tablist" aria-label="Local music view" style="margin-bottom:10px">${[['tracks','Tracks'],['albums','Albums'],['artists','Artists']].map(([k,l])=>`<button role="tab" aria-selected="${sub===k}" data-act="localview" data-k="${k}">${l}</button>`).join('')}</div>`;
  const q=(S.libQ||'').trim().toLowerCase(),mt=s=>!q||s.toLowerCase().includes(q);
  let body='';
  if(sub==='albums'){
    const l=Library.albums().filter(a=>mt(a.t+' '+a.ar));
    body=l.length?`<div class="grid">${l.map(a=>card({key:a.key,t:a.t,s:(a.y?a.y+' · ':'')+a.ar,r:'la-'+a.id,play:'la:'+a.id})).join('')}</div>`:emptyState('disc',q?'No albums match':'No albums','Albums appear when your files have album tags.');
  }else if(sub==='artists'){
    const l=Library.artists().filter(a=>mt(a.n));
    body=l.length?`<div class="grid">${l.map(a=>card({key:a.key,t:a.n,s:plural(a.ids.length,'track'),r:'lar-'+a.id,play:'lar:'+a.id,round:true})).join('')}</div>`:emptyState('user',q?'No artists match':'No artists','Artists appear when your files have artist tags.');
  }else{
    const ids=LOCAL.filter(t=>mt(t.n+' '+t.artist+' '+t.album+' '+t.file)).sort((a,b)=>a.n.localeCompare(b.n)).map(t=>t.id);
    body=ids.length?`<div class="row wrap" style="margin-bottom:6px"><button class="btn btn-play btn-s" data-act="playids" data-ctx="${reg(ids)}" data-label="Local music">${ic('play')} Play all</button><button class="btn btn-g btn-s" data-act="shuffleids" data-ctx="${reg(ids)}" data-label="Local music">${ic('shuffle')} Shuffle</button></div>${trackList(ids,{noBadge:true})}`:emptyState('search','No files match','Nothing local matches “'+esc(S.libQ)+'”.');
  }
  return head+seg+body;
}
function libTabs(){return `<div class="tabs" role="tablist" aria-label="Library sections">${LIB_TABS.map(([k,l])=>`<button role="tab" aria-selected="${S.libTab===k}" data-act="libtab" data-k="${k}">${l}</button>`).join('')}</div>`}
function vLibrary(){
  return `<div class="vw"><div class="row between"><div><h1 class="h1" tabindex="-1" data-h1>Your Library</h1><p class="sub" style="margin-top:6px">Everything you’ve saved, in one place.</p></div><button class="btn btn-p btn-s" data-act="newpl">${ic('plus')} New playlist</button></div>
  <div class="sbox" style="height:44px">${ic('search')}<input id="libq" type="search" placeholder="Filter this section" value="${esc(S.libQ)}" aria-label="Filter library" autocomplete="off" data-input="libq"></div>
  <div id="libtabs">${libTabs()}</div><div id="libc" role="tabpanel">${libContent()}</div></div>`;
}

/* ---------- DETAIL PAGES ---------- */
function totalMeta(ids){return plural(ids.length,'song')+' · '+fmtLong(sumDur(ids))}
function vNotFound(){return `<div class="vw">${subHead('Not found')}${emptyState('info','This page isn’t available','The item may have been deleted.',`<button class="btn btn-p btn-s" data-act="go" data-r="home">Go home</button>`)}</div>`}
function vAlbum(id){
  const a=AL[id];if(!a)return vNotFound();
  const ar=AR[a.ar],more=ALBUMS.filter(x=>x.ar===a.ar&&x.id!==a.id),sv=S.saved.has(a.id);
  return `<div class="vw">${subHead('Album','',1)}
  <div class="hero">${artEl(a.key)}<div class="info"><span class="eyebrow">Album · ${a.y}</span><h1 tabindex="-1" data-h1>${esc(a.t)}</h1><div class="row wrap gap8"><button class="link" data-act="go" data-r="ar-${ar.id}" style="font-size:15px">${esc(ar.n)}</button><span class="t3">· ${totalMeta(a.tracks)}</span></div>
  <div class="row wrap gap8" style="margin-top:8px"><button class="chip" data-act="go" data-r="gn-${a.g}">${esc(GN[a.g].n)}</button>${[...a.ms].slice(0,3).map(m=>CO[m]?`<button class="chip" data-act="go" data-r="co-${m}">${esc(CO[m].n)}</button>`:'').join('')}</div>
  <div class="acts">${playBtns('al:'+a.id)}<button class="btn btn-g" data-act="savealbum" data-id="${a.id}" aria-pressed="${sv}">${ic(sv?'check':'plus')} ${sv?'Saved':'Save album'}</button><button class="ib" data-act="queuex" data-x="al:${a.id}" aria-label="Add album to queue">${ic('queue')}</button></div></div></div>
  <section aria-label="Tracks">${trackList(a.tracks,{numbered:true,noAlbum:true})}</section>
  ${more.length?shelf('more-ar','More by '+ar.n,more.map(x=>cAlbum(x)),false):''}</div>`;
}
function vArtist(id){
  const a=AR[id];if(!a)return vNotFound();
  const top=artistTracks(id),fo=S.follows.has(id),albs=ALBUMS.filter(x=>x.ar===id),rel=ARTISTS.filter(x=>x.g===a.g&&x.id!==id);
  return `<div class="vw">${subHead('Artist','',1)}
  <div class="hero ar">${artEl(a.key,'round')}<div class="info"><span class="eyebrow">Artist · ${esc(GN[a.g].n)}</span><h1 tabindex="-1" data-h1>${esc(a.n)}</h1><div class="t3">${plural(albs.length,'album')} · ${plural(top.length,'song')}</div><div class="acts">${playBtns('ar:'+id)}<button class="btn btn-g" data-act="follow" data-id="${id}" aria-pressed="${fo}">${ic(fo?'check':'plus')} ${fo?'Following':'Follow'}</button></div></div></div>
  <section><div class="sec-h"><h2 class="h2">Popular</h2></div>${trackList(top.slice(0,5),{numbered:true})}</section>
  ${shelf('alb','Albums',albs.map(x=>cAlbum(x,x.y+' · Album')),false)}
  <section class="card pad"><h2 class="h3" style="margin-bottom:6px">About</h2><p class="sub">${esc(a.bio)}</p><div class="row wrap gap8" style="margin-top:12px"><button class="chip" data-act="go" data-r="gn-${a.g}">${esc(GN[a.g].n)}</button></div></section>
  ${rel.length?shelf('rel','More '+GN[a.g].n,rel.map(cArtist),false):''}</div>`;
}
function listingPage(o){
  const ids=o.ids,albs=[...new Set(ids.map(id=>T[id].al).filter(Boolean))].map(id=>AL[id]),ars=[...new Set(ids.map(id=>T[id].ar).filter(Boolean))].map(id=>AR[id]);
  return `<div class="vw">${subHead(o.head,'',1)}
  <div class="hero">${artEl(o.key)}<div class="info"><span class="eyebrow">${esc(o.eyebrow)}</span><h1 tabindex="-1" data-h1>${esc(o.title)}</h1><p class="sub" style="max-width:56ch">${esc(o.desc)}</p><div class="t3" style="margin-top:6px">${totalMeta(ids)}</div><div class="acts">${playBtns(o.x,ids)}${o.extra||''}</div></div></div>
  <section><div class="sec-h"><h2 class="h2">Tracks</h2></div>${ids.length?trackList(ids.slice(0,o.max||20),{numbered:true}):emptyState('note','No tracks here yet',o.empty||'Nothing in the sample catalogue matches this collection.')}${ids.length>(o.max||20)?`<p class="t3" style="margin:8px 6px">Showing ${o.max||20} of ${ids.length}. Press Play to hear the full collection.</p>`:''}</section>
  ${albs.length?shelf('al-'+o.x.replace(':','-'),'Albums',albs.slice(0,12).map(a=>cAlbum(a)),false):''}
  ${ars.length?shelf('ar-'+o.x.replace(':','-'),'Artists',ars.slice(0,12).map(cArtist),false):''}</div>`;
}
function vLocalAlbum(id){
  const a=Library.album(id);if(!a)return vNotFound();
  return listingPage({head:'Local album',key:a.key,eyebrow:'Local album',title:a.t,desc:a.ar+(a.y?' · '+a.y:''),ids:a.ids,x:'la:'+id,max:200,empty:'This album has no tracks left.'});
}
function vLocalArtist(id){
  const a=Library.artist(id);if(!a)return vNotFound();
  const albs=Library.albums().filter(x=>x.ar.toLowerCase()===a.n.toLowerCase());
  return listingPage({head:'Local artist',key:a.key,eyebrow:'Local artist',title:a.n,desc:plural(albs.length,'album')+' · from your imported files',ids:a.ids,x:'lar:'+id,max:200,empty:'No tracks left.'});
}
function vGenre(id){const g=GN[id];if(!g)return vNotFound();return listingPage({head:'Genre',key:g.key,eyebrow:'Genre',title:g.n,desc:g.d,ids:genreTracks(id),x:'gn:'+id})}
function vCollection(id){
  const c=CO[id];if(!c)return vNotFound();
  const ids=colTracks(c);
  return listingPage({head:c.kind==='mix'?'Made for You':'Collection',key:c.key,eyebrow:c.kind==='mix'?'Mix · rule-based, refreshed daily':c.kind==='mood'?'Mood':'Activity',title:c.n,desc:c.d,ids,x:'co:'+id});
}
function vPlaylist(id){
  const p=findPl(id);if(!p)return vNotFound();
  const ids=p.tr.filter(x=>T[x]),edit=S.plEdit&&p.own;
  const sub=p.virtual?'Your likes':p.editorial?'Featured playlist · Melune editors (sample)':'Your playlist';
  let list;
  if(!ids.length)list=emptyState('note',p.virtual?'No liked songs yet':'This playlist is empty',p.own?'Add songs to start building it.':'Tap the heart on any track to like it.',p.own?`<button class="btn btn-p btn-s" data-act="addtracks" data-id="${p.id}">${ic('plus')} Add songs</button>`:'');
  else if(edit){const ctx=reg(ids);list=`<div class="tl">${ids.map((x,i)=>trackRow(T[x],{ctx,i,mode:'edit',pl:p.id,last:i===ids.length-1,drag:'pl:'+p.id,di:i})).join('')}</div>`}
  else list=trackList(ids,{pl:p.own?p.id:null});
  const own=p.own;
  return `<div class="vw">${subHead('Playlist','',1)}
  <div class="hero">${artEl(p.key)}<div class="info"><span class="eyebrow">${sub}</span><h1 tabindex="-1" data-h1>${esc(p.n)}</h1>${p.d?`<p class="sub" style="max-width:56ch">${esc(p.d)}</p>`:own?`<p class="t3">No description yet.</p>`:''}<div class="t3" style="margin-top:6px">${totalMeta(ids)}</div>
  <div class="acts">${playBtns('pl:'+p.id,ids)}${own?`<button class="btn btn-g" data-act="addtracks" data-id="${p.id}">${ic('plus')} Add songs</button><button class="ib" data-act="editpl" data-id="${p.id}" aria-label="Edit name, description and artwork">${ic('edit')}</button><button class="btn btn-g btn-s" data-act="pledit" aria-pressed="${S.plEdit}">${ic('grip')} ${S.plEdit?'Done':'Reorder'}</button><button class="ib" data-act="delpl" data-id="${p.id}" aria-label="Delete playlist">${ic('trash')}</button>`:''}${p.editorial?`<button class="btn btn-g" data-act="savefp" data-id="${p.id}">${ic('plus')} Save to library</button>`:''}</div></div></div>
  <section aria-label="Tracks">${S.plEdit&&own?`<p class="t3" style="margin:0 6px 8px">Reorder mode: drag a row, or use the arrows. Press Done when finished.</p>`:''}${list}</section></div>`;
}

/* ---------- QUEUE ---------- */
function queueBlock(){
  const t=cur(),q=S.q,base=q.i+1,up=q.list.slice(base),man=Math.min(q.nextN,up.length);
  const nowCtx=reg([t.id]);
  const row=(id,i,first,last)=>trackRow(T[id],{ctx:'q',i:base+i,mode:'queue',abs:base+i,first,last,drag:'q',di:base+i});
  const manIds=up.slice(0,man),restIds=up.slice(man);
  const hist=q.hist.filter(id=>T[id]).slice(0,10);
  return `${hist.length?`<section><h2 class="eyebrow" style="margin:0 6px 6px">Previously played</h2><div class="tl">${trackList(hist,{noBadge:true})}</div></section>`:''}
  <section style="margin-top:${hist.length?16:0}px"><h2 class="eyebrow" style="margin:0 6px 6px">Now playing</h2><div class="tl">${trackRow(t,{ctx:nowCtx,i:0})}</div></section>
  <section style="margin-top:16px"><div class="row between wrap" style="margin:0 6px 6px"><h2 class="eyebrow">Next up · ${up.length}</h2><div class="row gap8"><button class="btn btn-g btn-s" data-act="addtracks" data-id="queue">${ic('plus')} Add</button><button class="btn btn-g btn-s" data-act="saveq"${S.q.list.length>1?'':' disabled'}>${ic('plus')} Save as playlist</button><button class="btn btn-g btn-s" data-act="clearq"${up.length?'':' disabled'}>${ic('trash')} Clear</button></div></div>
  ${man?`<h3 class="t3" style="margin:6px 8px">Next in queue · you added these</h3><div class="tl" data-qlist>${manIds.map((id,i)=>row(id,i,i===0,i===up.length-1)).join('')}</div>`:''}
  ${restIds.length?`<h3 class="t3" style="margin:10px 8px 6px">Next from ${esc(S.play.ctx||'your queue')}</h3><div class="tl" ${man?'':'data-qlist'}>${restIds.map((id,i)=>row(id,man+i,man+i===0,man+i===up.length-1)).join('')}</div>`:''}
  ${up.length?'':emptyState('queue','Nothing queued','Add tracks, or start a playlist or album.',`<button class="btn btn-p btn-s" data-act="addtracks" data-id="queue">${ic('plus')} Add tracks</button>`)}</section>`;
}
function vQueue(){return `<div class="vw">${subHead('Queue')}<div class="t3" style="margin-top:-12px">Playing from ${esc(S.play.ctx||'your queue')}${S.play.shuffle?' · shuffle on':''}</div><div id="qblock">${queueBlock()}</div></div>`}
