/* ===== MELUNE · APP =====
   shell · router · render loop · event delegation · modals · drag reorder · equalizer · Melune Pulse · keyboard
   Everything here is UI plumbing over the in-memory state `S`. Part 2 swaps Player/state persistence, not this layer. */
const rmOn=()=>S.set.reduceMotion||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);

/* ---------- routes ---------- */
const TAB_ROUTES={home:1,explore:1,library:1,search:1};
const STATIC_ROUTES={home:vHome,explore:vExplore,library:vLibrary,search:vSearch,prefs:vPrefs,'prefs-account':vPrefsAccount,'prefs-sources':vPrefsSources,'prefs-background':vPrefsBackground,'prefs-appearance':vPrefsAppearance,'prefs-eq':vEQ,'prefs-audio':vPrefsAudio,'prefs-player':vPrefsPlayer,'prefs-playback':vPrefsPlayback,'prefs-privacy':vPrefsPrivacy,'prefs-storage':vPrefsStorage,profile:vProfile,about:vAbout,stats:vStats,queue:vQueue};
const DYN=[['al-',vAlbum,id=>AL[id]],['ar-',vArtist,id=>AR[id]],['gn-',vGenre,id=>GN[id]],['co-',vCollection,id=>CO[id]],['pl-',vPlaylist,id=>findPl(id)],['lar-',vLocalArtist,id=>Library.artist(id)],['la-',vLocalAlbum,id=>Library.album(id)],['more-',vMore,id=>SH[id]]];
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function routeOK(r){if(has(STATIC_ROUTES,r))return true;return DYN.some(d=>r.startsWith(d[0])&&d[2](r.slice(d[0].length)))}
function viewFor(r){
  if(has(STATIC_ROUTES,r))return STATIC_ROUTES[r]();
  for(const d of DYN)if(r.startsWith(d[0]))return d[1](r.slice(d[0].length));
  return vNotFound();
}
const settingsish=r=>r.startsWith('prefs')||r==='about'||r==='profile'||r==='stats';
function ctxLabel(){
  const r=S.route,id=r.slice(3);
  if(r.startsWith('al-')&&AL[id])return 'Album · '+AL[id].t;
  if(r.startsWith('ar-')&&AR[id])return 'Artist · '+AR[id].n;
  if(r.startsWith('gn-')&&GN[id])return 'Genre · '+GN[id].n;
  if(r.startsWith('co-')&&CO[id])return (CO[id].kind==='mix'?'Mix · ':'Collection · ')+CO[id].n;
  if(r.startsWith('pl-')){const p=findPl(id);if(p)return 'Playlist · '+p.n}
  if(r==='library')return({songs:'Liked Songs',recent:'Recently played',history:'Listening history',local:'Local music'})[S.libTab]||'Your library';
  return({explore:'Trending Music',search:'Search results',stats:'Recently played'})[r]||'Your music';
}
function go(r,o={}){
  if(!r||!routeOK(r))r='home';
  if(S.np)closeNP(true);
  if(r===S.route&&!o.force){const m=$('#main');m.scrollTo(0,0);const h=$('[data-h1]',m);if(h)h.focus({preventScroll:true});return}
  if(has(TAB_ROUTES,r)){S.stack=[];S.tab=r}else S.stack.push(S.route);
  setRoute(r);
}
function setRoute(r){
  S.route=r;S.plEdit=false;
  try{history.replaceState(null,'','#'+r)}catch(e){}
  renderMain(true);renderChrome();
}
function back(){
  if(S.np){closeNP();return}
  const r=S.stack.pop();
  setRoute(r&&routeOK(r)?r:(S.tab||'home'));
}

/* ---------- focus helpers (keep keyboard position across re-renders) ---------- */
function focusSig(root){
  const a=document.activeElement;if(!a||a===root||!root||!root.contains(a))return null;
  if(a.id)return '#'+CSS.escape(a.id);
  const d=a.dataset;if(!d.act&&!d.input&&!d.band)return null;
  let s=a.tagName.toLowerCase();
  for(const k of ['act','input','k','v','id','i','d','p','f','r','pl','x','band'])if(d[k]!=null)s+='[data-'+k+'="'+CSS.escape(d[k])+'"]';
  return s;
}
function restoreFocus(root,sig){if(!sig||!root)return;try{const el=root.querySelector(sig);if(el)el.focus({preventScroll:true})}catch(e){}}

/* ---------- rendering ---------- */
function renderMain(reset){
  const m=$('#main'),st=reset?0:m.scrollTop,sig=reset?null:focusSig(m);
  for(const k in CTX)delete CTX[k];
  m.innerHTML=viewFor(S.route);
  const vw=m.firstElementChild;if(vw&&!reset)vw.classList.add('na');
  m.scrollTop=st;
  if(reset){const h=$('[data-h1]',m);(h||m).focus({preventScroll:true})}else restoreFocus(m,sig);
}
const NAV=[['home','Home','home'],['explore','Explore','compass'],['library','Library','library'],['search','Search','search']];
function renderChrome(){renderNav();renderBar()}
function renderNav(){
  const r=S.route,onTab=!settingsish(r);
  const cur=k=>onTab&&S.tab===k?' aria-current="page"':'';
  const item=(k,l,i)=>`<button class="nv" data-act="go" data-r="${k}"${cur(k)}>${ic(i)}<span>${l}</span></button>`;
  $('#tabs').innerHTML=NAV.map(([k,l,i])=>`<button data-act="go" data-r="${k}"${cur(k)}>${ic(i)}<span>${l}</span></button>`).join('');
  const pls=S.pls.slice(0,8).map(p=>`<button class="side-pl" data-act="go" data-r="pl-${p.id}">${artEl(plArtKey(p))}<span>${esc(p.n)}</span></button>`).join('');
  $('#side').innerHTML=`<div class="brand"><span style="display:grid;width:30px;height:30px">${LOGO}</span><span>Melune</span></div>${NAV.map(([k,l,i])=>item(k,l,i)).join('')}
  <h2 class="eyebrow side-sec">Your playlists</h2>${pls}<div class="spacer"></div>
  <button class="nv" data-act="go" data-r="profile"${r==='profile'||r==='stats'?' aria-current="page"':''}>${ic('user')}<span>Profile</span></button>
  <button class="nv" data-act="go" data-r="prefs"${r.startsWith('prefs')||r==='about'?' aria-current="page"':''}>${ic('sliders')}<span>Settings</span></button>`;
}
function renderBar(){
  const t=cur(),pl=S.play,lk=isLiked(t.id),pct=(pl.pos/t.dur*100).toFixed(1);
  const key=tArtKey(t),end=S.set.timeMode==='remaining'?'-'+fmt(t.dur-pl.pos):fmt(t.dur);
  const open=`aria-label="Open player: ${esc(t.n)} by ${esc(tArtist(t))}"`;
  const sig=focusSig($('#bar'));
  $('#bar').innerHTML=`<div class="bar-m"><button class="row" style="flex:1;min-width:0;gap:10px" data-act="np" ${open}>${artEl(key)}<span class="meta"><span class="t1" style="display:block">${esc(t.n)}</span><span class="t2" style="display:block">${esc(tArtist(t))}</span></span></button>
   <button class="ib" data-act="go" data-r="queue" aria-label="Open queue">${ic('queue')}</button>
   <button class="ib pl" data-act="toggle" data-pp aria-label="${pl.on?'Pause':'Play'}">${ic(pl.on?'pause':'play')}</button><div class="mprog" aria-hidden="true"><i data-mprog style="width:${pct}%"></i></div></div>
  <div class="bar-d"><div class="bd-l"><button class="row" style="gap:12px;min-width:0;text-align:left" data-act="np" ${open}>${artEl(key)}<span style="min-width:0"><span class="t1" style="display:block">${esc(t.n)}</span><span class="t2" style="display:block">${esc(tArtist(t))}</span></span></button><button class="ib sm like${lk?' on':''}" data-act="like" data-id="${t.id}" aria-pressed="${lk}" aria-label="${lk?'Unlike':'Like'} ${esc(t.n)}">${ic(lk?'heartf':'heart')}</button></div>
   <div class="bd-c"><div class="ctl">${S.set.showShuffle?`<button class="ib sm${pl.shuffle?' on':''}" data-act="shuffle" aria-pressed="${pl.shuffle}" aria-label="Shuffle">${ic('shuffle')}</button>`:''}<button class="ib" data-act="prev" aria-label="Previous track">${ic('prev')}</button><button class="ib pl" style="width:44px;height:44px" data-act="toggle" data-pp aria-label="${pl.on?'Pause':'Play'}">${ic(pl.on?'pause':'play')}</button><button class="ib" data-act="next" aria-label="Next track">${ic('next')}</button>${S.set.showRepeat?`<button class="ib sm${pl.repeat!=='off'?' on':''}" data-act="repeat" aria-label="Repeat: ${pl.repeat}">${ic(pl.repeat==='one'?'repeat1':'repeat')}</button>`:''}</div>
    <div class="sk-row"><span data-cur>${fmt(pl.pos)}</span><input class="rng pb" type="range" min="0" max="${t.dur}" step="1" value="${Math.floor(pl.pos)}" aria-label="Seek" data-seek data-input="seek" style="--p:${pct}%"><span data-end>${end}</span></div></div>
   <div class="bd-r"><button class="ib sm" data-act="go" data-r="queue" aria-label="Open queue">${ic('queue')}</button><button class="ib sm" data-act="mute" aria-label="${pl.vol?'Mute':'Unmute'}">${ic('speaker')}</button><input class="rng vol" type="range" min="0" max="100" value="${pl.vol}" aria-label="Volume" data-input="vol" style="--p:${pl.vol}%"><button class="ib sm" data-act="np" aria-label="Open full-screen player">${ic('chu')}</button></div></div>`;
  restoreFocus($('#bar'),sig);
}
function render(){renderMain(false);renderChrome();if(S.np)renderNP();simNotice();Persist.soon()}
function simNotice(){if(S.play.on&&Engine.mode==='demo'&&!S.toldSim){S.toldSim=true;toast('This is a demo track with no audio. Import your own music in Library › Local files to hear it.')}}
function renderTransport(){
  $$('[data-pp]').forEach(b=>{b.innerHTML=ic(S.play.on?'pause':'play');b.setAttribute('aria-label',S.play.on?'Pause':'Play')});
  $$('.eqb').forEach(e=>e.classList.toggle('paused',!S.play.on));
  simNotice();
}

/* ---------- live updates (progress, lyrics) ---------- */
let seekEl=null;
function onTick(){
  const t=cur(),p=S.play.pos,pct=(t.dur>0?Math.min(100,p/t.dur*100):0).toFixed(1)+'%';
  $$('[data-cprog],[data-mprog]').forEach(e=>e.style.width=pct);
  $$('[data-seek]').forEach(i=>{if(i===seekEl)return;i.max=t.dur||Math.max(1,Math.ceil(p));i.value=Math.floor(p);i.style.setProperty('--p',pct);i.setAttribute('aria-valuetext',fmt(p)+' of '+fmt(t.dur))});
  $$('[data-cur]').forEach(e=>e.textContent=fmt(p));
  $$('[data-end]').forEach(e=>e.textContent=S.set.timeMode==='remaining'?'-'+fmt(t.dur-p):fmt(t.dur));
  if(!S.np)return;
  const L=lyricsFor(t);if(L.type!=='synced')return;
  const k=lyIdx(L,p),mini=$('[data-lysync]');
  if(mini&&String(k)!==mini.dataset.k){mini.outerHTML=lyMini(t)}
  const lf=$('#lyfull');
  if(lf&&String(k)!==lf.dataset.k){lf.dataset.k=k;const ps=$$('p',lf);ps.forEach((x,i)=>x.classList.toggle('on',i===k));if(k>=0)centerIn(lf,ps[k])}
}
function centerIn(box,el){if(!box||!el)return;const b=box.getBoundingClientRect(),e=el.getBoundingClientRect();box.scrollTo({top:box.scrollTop+(e.top-b.top)-b.height/2+e.height/2,behavior:rmOn()?'auto':'smooth'})}

/* ---------- Now Playing ---------- */
const NPS={last:null};
function renderNP(){
  const el=$('#np');if(!S.np)return;
  const sig=focusSig(el),ps=$('#lyfull,.np-qlist',el),st=ps?ps.scrollTop:0;
  el.innerHTML=npHTML();
  const sc=$('#lyfull,.np-qlist',el);if(sc&&st)sc.scrollTop=st;
  if(S.npPanel==='lyrics'&&!st){const on=$('#lyfull p.on');if(on)centerIn(sc,on)}
  restoreFocus(el,sig);
}
function openNP(){
  if(S.np)return;
  NPS.last=document.activeElement;S.np=true;
  if(!S.set.artFocus&&!S.npPanel)S.npPanel='lyrics';
  const el=$('#np');el.classList.add('open');renderNP();updateInert();
  const b=$('.np-top .ib',el);if(b)b.focus({preventScroll:true});
  Pulse.start();
}
function closeNP(skipFocus){
  if(!S.np)return;
  S.np=false;S.npPanel=null;$('#np').classList.remove('open');$('#np').innerHTML='';Pulse.stop();updateInert();
  if(!skipFocus&&NPS.last&&document.contains(NPS.last))NPS.last.focus({preventScroll:true});
}
function updateInert(){const m=!!S.modal;$('#app').inert=S.np||m;$('#np').inert=m;document.body.classList.toggle('np-open',S.np)}

/* ---------- Melune Pulse: reacts to the real audio of imported files; a slow idle animation for demo tracks ---------- */
const Pulse={raf:0,
  start(){if(!this.raf)this.raf=requestAnimationFrame(t=>this.frame(t))},
  stop(){cancelAnimationFrame(this.raf);this.raf=0},
  frame(ts){
    this.raf=requestAnimationFrame(t=>this.frame(t));
    const c=$('#pulse');if(!c||!S.np)return;
    const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
    const d=Math.min(window.devicePixelRatio||1,2);
    if(c.width!==Math.round(w*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
    const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
    const [r,gg,b]=hexRgb(S.set.pulseAccent||'#2ad4d0'),col=a=>`rgba(${r},${gg},${b},${a.toFixed(3)})`;
    const lv=Engine.live(),t=rmOn()?1200:ts,on=S.play.on,cx=w/2,cy=h/2,ar=w*.28*(lv?1+lv.bass*.07:1),st=S.set.pulseStyle,k=lv?clamp(.4+lv.bass*1.5+lv.mid*.7,.4,1.7):on?.45:.25;
    if(st==='rings'||st==='both'){
      for(let i=0;i<5;i++){const ph=((t/3200)+i/5)%1;g.beginPath();g.arc(cx,cy,ar*(1.05+ph*.82),0,6.2832);g.strokeStyle=col((1-ph)*.55*k);g.lineWidth=1.6;g.stroke()}
    }
    if(st==='wave'||st==='both'){
      const n=120;g.beginPath();
      for(let i=0;i<=n;i++){const a=i/n*6.2832,amp=(Math.sin(a*5+t/520)*.5+Math.sin(a*11-t/340)*.3+Math.sin(a*3+t/900)*.2),rr=ar*(1.12+amp*.07*k+.02);const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?g.lineTo(x,y):g.moveTo(x,y)}
      g.closePath();g.strokeStyle=col(.85);g.lineWidth=2;g.stroke();
      g.beginPath();for(let i=0;i<=n;i++){const a=i/n*6.2832,amp=Math.sin(a*7-t/430)*.5+Math.sin(a*2+t/700)*.5,rr=ar*(1.24+amp*.06*k);const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?g.lineTo(x,y):g.moveTo(x,y)}
      g.closePath();g.strokeStyle=col(.35);g.lineWidth=1.2;g.stroke();
    }
  }
};

/* ---------- modals ---------- */
const M={last:null,sig:null,root:null};
const rootOf=el=>el&&el.closest?el.closest('#np,#main,#bar,#side,#tabs'):null;
function openModal(m){
  if(!S.modal){M.last=document.activeElement;M.root=rootOf(M.last);M.sig=focusSig(M.root)}
  S.modal=m;const el=$('#modal');el.innerHTML=modalHTML(m);el.classList.add('open');updateInert();
  const f=$('.mp input,.mp textarea',el)||$('.mp button:not([disabled])',el);if(f){f.focus({preventScroll:true});if(f.select&&f.tagName==='INPUT'&&f.id.startsWith('mf-'))f.select()}
}
function reModal(){
  if(!S.modal)return;const el=$('#modal'),mp=$('.mp',el),sig=focusSig(el),st=mp?mp.scrollTop:0,l=$('.lst',el),ls=l?l.scrollTop:0;
  el.innerHTML=modalHTML(S.modal);const n=$('.mp',el);if(n)n.scrollTop=st;const l2=$('.lst',el);if(l2)l2.scrollTop=ls;restoreFocus(el,sig);
}
function closeModal(skipFocus){
  if(!S.modal)return;
  S.modal=null;const el=$('#modal');el.classList.remove('open');el.innerHTML='';updateInert();
  if(skipFocus)return;
  if(M.last&&document.contains(M.last))M.last.focus({preventScroll:true});else if(M.root&&document.contains(M.root))restoreFocus(M.root,M.sig);
}
function syncPlForm(){const m=S.modal;if(!m||m.type!=='plform')return;const n=$('#mf-n'),d=$('#mf-d');if(n)m.n=n.value;if(d)m.d=d.value}
function confirmModal(o){openModal({type:'confirm',...o})}

/* ---------- data helpers ---------- */
function newPlaylist(n,d,art,tr){const p={id:'p'+(S.nextPl++),sid:newUid(),n,d,art,tr:tr||[]};S.pls.push(p);return p}
function snapshot(){return{melune:1,v:STATE_VERSION,exportedAt:new Date().toISOString(),note:'Melune backup. Audio files are not included; imported tracks are referenced by id and restore only where the same files are imported.',settings:S.set,likes:[...S.likes],saved:[...S.saved],follows:[...S.follows],playlists:S.pls,shelves:S.shelves,sources:S.srcs.map(({id,n,enabled,search,path})=>({id,n,enabled,search,path})),history:S.history,recents:S.recents,plays:S.plays,localTracks:LOCAL.map(t=>({id:t.id,n:t.n,artist:t.artist,album:t.album,file:t.file}))}}
const validSid=x=>typeof x==='string'&&/^[A-Za-z0-9_.:\-]{1,100}$/.test(x);
function applySnapshot(d){
  const ok=id=>!!T[id];
  const saved=d.settings||{};S.set={...DEF_SET(),...saved};
  /* Settings saved before the pure-black default existed have no `base`. Only values that still equal the old defaults move to the new look;
     anything the person customised (accent, glass, radius, another wallpaper...) is kept. */
  if(!('base' in saved)){if(saved.wp===undefined||saved.wp==='midnight'){S.set.wp='ink';S.set.tint=false;S.set.grain=false}}
  S.likes=new Set((d.likes||[]).filter(ok));S.saved=new Set((d.saved||[]).filter(id=>AL[id]));S.follows=new Set((d.follows||[]).filter(id=>AR[id]));
  S.pls=(d.playlists||[]).filter(p=>p&&p.id&&typeof p.n==='string').map(p=>({id:String(p.id),sid:validSid(p.sid)?p.sid:(SEED_PLAYLISTS.some(x=>x.id===String(p.id)&&x.n===p.n)?'seed-'+p.id:undefined),ghost:Array.isArray(p.ghost)?p.ghost.filter(x=>typeof x==='string'&&x.length<=120).slice(0,5000):undefined,n:p.n.slice(0,60),d:String(p.d||'').slice(0,200),art:Number.isInteger(p.art)&&p.art>=0&&p.art<ART_PRESETS.length?p.art:null,tr:(p.tr||[]).filter(ok)}));
  S.nextPl=S.pls.reduce((m,p)=>Math.max(m,parseInt(String(p.id).replace(/\D/g,''))||0),0)+1;
  if(Array.isArray(d.shelves)){const ids=S.shelves.map(s=>s.id);const got=d.shelves.filter(s=>s&&ids.includes(s.id)).map(s=>({id:s.id,on:!!s.on}));ids.forEach(id=>{if(!got.find(s=>s.id===id))got.push({id,on:true})});S.shelves=got}
  if(Array.isArray(d.sources))d.sources.forEach(x=>{const s=S.srcs.find(y=>y.id===x.id);if(s&&s.status!=='unavailable'){if(!s.lock)s.enabled=!!x.enabled;s.search=!!x.search;if(typeof x.path==='string')s.path=x.path.slice(0,120);if(typeof x.n==='string'&&x.n)s.n=x.n.slice(0,40)}});
  applyTheme();
}
function freshStart(){
  S.set=DEF_SET();S.likes=new Set();S.saved=new Set();S.follows=new Set();S.pls=[];S.nextPl=1;S.history=[];S.recents=[];
  S.shelves=['mix','rot','recent','disc','pls','newrel','pop','gen'].map(id=>({id,on:true}));applyTheme();
}
function toggleLike(id){
  if(S.likes.has(id)){S.likes.delete(id);toast('Removed from Liked Songs')}else{S.likes.add(id);toast('Added to Liked Songs')}
  render();
}
function addRecent(q){q=(q||'').trim();if(q.length<2)return;S.recents=[q,...S.recents.filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8)}
function updateSearch(){
  const box=$('#sres');if(!box)return;const sig=focusSig(box);
  box.innerHTML=searchBody();const c=$('#qclear');if(c)c.hidden=!S.sq.q;restoreFocus(box,sig);
}
let searchT=0;
function setQuery(q,commit){
  S.sq.q=q;S.sq.f='all';const i=$('#q');if(i)i.value=q;
  if(commit)addRecent(q);
  S.sq.loading=!!q.trim();Sources.search(q);updateSearch();clearTimeout(searchT);
  searchT=setTimeout(()=>{S.sq.loading=false;updateSearch()},q.trim()?320:0);
}
function refreshAdd(){const l=$('#addlist'),i=$('#addq');if(l&&S.modal)l.innerHTML=addList(S.modal,i?i.value:'')}
function moveIn(arr,i,d){const j=i+d;if(i<0||j<0||j>=arr.length)return false;[arr[i],arr[j]]=[arr[j],arr[i]];return true}
const plById=id=>S.pls.find(p=>p.id===id);

/* ---------- click actions ---------- */
const ACT={
  go:el=>go(el.dataset.r),
  back:()=>back(),
  np:()=>openNP(),npclose:()=>closeNP(),
  npgo:el=>go(el.dataset.r),
  nppanel:el=>{const p=el.dataset.p;S.npPanel=S.npPanel===p?null:p;renderNP()},
  npulse:()=>{S.set.pulse=!S.set.pulse;renderNP();toast(S.set.pulse?'Melune Pulse on':'Melune Pulse off')},
  toggle:()=>Player.toggle(),next:()=>Player.next(),prev:()=>Player.prev(),shuffle:()=>Player.toggleShuffle(),repeat:()=>Player.cycleRepeat(),
  mute:()=>{const p=S.play;if(p.vol){p.pv=p.vol;p.vol=0}else p.vol=p.pv||60;Engine.applyAudio();Persist.soon();renderBar();toast(p.vol?'Volume '+p.vol+'%':'Muted')},
  like:el=>toggleLike(el.dataset.id),
  playx:el=>{const x=xList(el.dataset.x);Player.playList(x.ids,0,x.label)},
  shufx:el=>{const x=xList(el.dataset.x);Player.shufflePlay(x.ids,x.label)},
  playids:el=>Player.playList(CTX[el.dataset.ctx]||[],0,el.dataset.label||ctxLabel()),
  queuex:el=>{const x=xList(el.dataset.x);const ids=x.ids.filter(id=>T[id]&&visibleTrack(T[id]));if(ids.length)Player.addMany(ids);else toast('Nothing to add')},
  rowplay:el=>{
    const i=+el.dataset.i,c=el.dataset.ctx;
    if(c==='q'){Player.playAt(i);return}
    const ids=CTX[c];if(!ids)return;
    if(ids.length===1&&ids[0]===curId()&&el.closest('#qblock,#npq')){Player.toggle();return}
    Player.playList(ids,i,ctxLabel());
  },
  tmenu:el=>openModal({type:'track',id:el.dataset.id,pl:el.dataset.pl||null}),
  minfo:el=>openModal({type:'info',id:el.dataset.id}),
  mnext:el=>Player.addNext(el.dataset.id),
  mqueue:el=>Player.addQueue(el.dataset.id),
  mpick:el=>openModal({type:'pick',id:el.dataset.id}),
  mpickpl:el=>{const p=plById(el.dataset.pl),id=el.dataset.id;if(!p)return;if(p.tr.includes(id))toast('Already in '+p.n);else{p.tr.push(id);toast('Added to '+p.n)}reModal();render()},
  mnewpl:el=>openModal({type:'plform',mode:'new',n:'',d:'',art:null,add:el.dataset.id}),
  mplrm:el=>{const p=plById(el.dataset.pl);if(!p)return;const i=p.tr.indexOf(el.dataset.id);if(i>=0)p.tr.splice(i,1);toast('Removed from '+p.n);closeModal();render()},
  mclose:()=>closeModal(),
  mconfirm:()=>{const m=S.modal;closeModal();if(m&&m.fn)m.fn()},
  /* playlists */
  newpl:()=>openModal({type:'plform',mode:'new',n:'',d:'',art:null}),
  editpl:el=>{const p=plById(el.dataset.id);if(p)openModal({type:'plform',mode:'edit',id:p.id,n:p.n,d:p.d,art:p.art})},
  mart:el=>{syncPlForm();const v=el.dataset.i;S.modal.art=v==='auto'?null:+v;reModal()},
  plsave:()=>{
    syncPlForm();const m=S.modal,n=m.n.trim();
    if(!n){toast('Give your playlist a name');const i=$('#mf-n');if(i)i.focus();return}
    if(m.mode==='new'){
      const p=newPlaylist(n,m.d.trim(),m.art,m.add?[m.add]:[]);closeModal(true);
      if(m.add){toast('Created “'+n+'” with 1 song');render()}else{toast('Created “'+n+'”');go('pl-'+p.id)}
    }else{const p=plById(m.id);if(p){p.n=n;p.d=m.d.trim();p.art=m.art}closeModal();toast('Playlist saved');render()}
  },
  delpl:el=>{const p=plById(el.dataset.id);if(!p)return;confirmModal({title:'Delete “'+p.n+'”?',msg:'This removes the playlist from your library. The songs themselves stay in the catalogue.',ok:'Delete playlist',danger:true,fn:()=>{S.pls=S.pls.filter(x=>x.id!==p.id);S.plEdit=false;toast('Playlist deleted');if(S.route==='pl-'+p.id)back();else render()}})},
  pledit:()=>{S.plEdit=!S.plEdit;render()},
  plmove:el=>{const p=plById(el.dataset.id);if(p&&moveIn(p.tr,+el.dataset.i,+el.dataset.d))render()},
  plrm:el=>{const p=plById(el.dataset.id);if(!p)return;const[t]=p.tr.splice(+el.dataset.i,1);toast('Removed “'+(T[t]?T[t].n:'track')+'”');render()},
  savefp:el=>{
    const f=FP[el.dataset.id];if(!f)return;
    if(S.pls.some(p=>p.from===f.id)){toast('Already in your playlists');return}
    const p=newPlaylist(f.n,f.d,null,f.ids.slice());p.from=f.id;toast('Saved “'+f.n+'” to your playlists');render();
  },
  addtracks:el=>openModal({type:'add',id:el.dataset.id}),
  addone:el=>{
    const id=el.dataset.id,mode=el.dataset.mode;
    if(mode==='queue'){Player.addQueue(id);return}
    const p=plById(mode);if(!p)return;p.tr.push(id);toast('Added to '+p.n);refreshAdd();render();
  },
  savealbum:el=>{const id=el.dataset.id;if(S.saved.has(id)){S.saved.delete(id);toast('Removed from saved albums')}else{S.saved.add(id);toast('Album saved to your library')}render()},
  follow:el=>{const id=el.dataset.id;if(S.follows.has(id)){S.follows.delete(id);toast('Unfollowed '+AR[id].n)}else{S.follows.add(id);toast('Following '+AR[id].n)}render()},
  /* queue */
  qmove:el=>Player.move(+el.dataset.i,+el.dataset.d),
  qrm:el=>Player.removeUp(+el.dataset.i),
  clearq:()=>Player.clearUp(),
  saveq:()=>{const ids=[...new Set(S.q.list)].filter(id=>T[id]);if(!ids.length)return;const d=new Date().toLocaleDateString('en',{day:'numeric',month:'short'});const p=newPlaylist('Queue · '+d,'Saved from the play queue',null,ids);render();toast('Saved '+plural(ids.length,'song')+' as “'+p.n+'”')},
  /* library & search */
  libtab:el=>{S.libTab=el.dataset.k;render()},
  scroll:el=>{const sh=el.closest('section').querySelector('.shelf');if(sh)sh.scrollBy({left:+el.dataset.d*sh.clientWidth*.8,behavior:rmOn()?'auto':'smooth'})},
  trysearch:el=>{if(S.route!=='search'){S.sq.q=el.dataset.q;go('search');setQuery(el.dataset.q,true)}else setQuery(el.dataset.q,true)},
  recent:el=>setQuery(S.recents[+el.dataset.i],true),
  rmrecent:el=>{S.recents.splice(+el.dataset.i,1);updateSearch()},
  clearrecents:()=>{S.recents=[];updateSearch();toast('Search history cleared')},
  resetsearch:()=>{S.sq.q='';S.sq.f='all';S.sq.loading=false;const i=$('#q');if(i){i.value='';i.focus()}updateSearch()},
  sfilter:el=>{S.sq.f=el.dataset.f;updateSearch()},
  sliked:()=>{S.sq.liked=!S.sq.liked;updateSearch()},
  addfiles:()=>{const i=$('#file-in');if(i)i.click()},
  addfolder:()=>{const i=$('#dir-in');if(i)i.click()},
  localview:el=>{S.localView=el.dataset.k;Persist.soon();const c=$('#libc');if(c)c.innerHTML=libContent();else render()},
  shuffleids:el=>Player.shufflePlay(CTX[el.dataset.ctx]||[],el.dataset.label||ctxLabel()),
  mrmlocal:el=>{const t=T[el.dataset.id];if(!t||!t.local)return;closeModal(true);confirmModal({title:'Remove “'+t.n+'”?',msg:'It is deleted from Melune’s storage and removed from playlists, likes, history and the queue. The original file on your device is not touched.',ok:'Remove',danger:true,fn:async()=>{await Library.remove(t.id);toast('Removed from your library');render()}})},
  rmalllocal:()=>confirmModal({title:'Remove all imported music?',msg:'All '+plural(LOCAL.length,'track')+' are deleted from Melune’s storage and removed from playlists, likes, history and the queue. Your original files are not touched.',ok:'Remove all',danger:true,fn:async()=>{for(const t of LOCAL.slice())await Library.remove(t.id);toast('Imported music removed');render()}}),
  /* home shelves */
  shelvesmodal:()=>openModal({type:'shelves'}),
  shmove:el=>{if(moveIn(S.shelves,+el.dataset.i,+el.dataset.d)){reModal();renderMain(false);Persist.soon()}},
  shtog:el=>{const s=S.shelves[+el.dataset.i];if(s){s.on=!s.on;reModal();renderMain(false);Persist.soon()}},
  shreset:()=>{S.shelves=['mix','rot','recent','disc','pls','newrel','pop','gen'].map(id=>({id,on:true}));reModal();renderMain(false);Persist.soon();toast('Home shelves reset')},
  /* settings */
  tog:el=>{const k=el.dataset.k;S.set[k]=!S.set[k];applyTheme();render();if(k==='pulse'&&S.np)renderNP()},
  seg:el=>{S.set[el.dataset.k]=el.dataset.v;applyTheme();render()},
  color:el=>{S.set[el.dataset.k]=el.dataset.v;applyTheme();render()},
  preset:el=>{const p=THEME_PRESETS.find(x=>x.id===el.dataset.id);if(!p)return;Object.assign(S.set,{theme:p.theme,base:p.base||'black',accent:p.accent,play:p.play,wp:p.wp,radius:p.r});applyTheme();render();toast(p.n+' theme applied')},
  wp:el=>{S.set.wp=el.dataset.id;applyTheme();render()},
  resetglass:()=>{const d=DEF_SET();['glass','blur','alpha','gedge'].forEach(k=>S.set[k]=d[k]);applyTheme();render();toast('Glass settings restored')},
  resetlook:()=>{const d=DEF_SET();['theme','base','accent','play','glass','blur','alpha','gedge','radius','wp','grain','glow','tint','reduceMotion','density','motion'].forEach(k=>S.set[k]=d[k]);applyTheme();render();toast('Appearance reset')},
  avatar:el=>{S.set.avatar=+el.dataset.i;render()},
  editregion:()=>openModal({type:'form',title:'Your region',label:'Two-letter country code, for example DE or US. Leave empty to clear.',v:S.set.region||'',max:2,key:'region'}),
  editname:()=>openModal({type:'form',title:'Display name',label:'Name',v:S.set.displayName,max:30,key:'displayName'}),
  acctopen:el=>{openModal({type:'acct',mode:el.dataset.mode});if(el.dataset.mode==='signin'||el.dataset.mode==='signup')Account.probeOrigin()},
  acctgo:()=>Account.submit(),
  acctsync:()=>Account.sync(),
  acctout:()=>confirmModal({title:'Sign out?',msg:'Syncing stops on this device. Your library here stays exactly as it is, and your account keeps its data.',ok:'Sign out',fn:()=>Account.signOut()}),
  atog:el=>Account.setOpt(el.dataset.k),
  acctres:el=>Account.resolve(el.dataset.k,el.dataset.c),
  acctjoin:el=>Account.finishJoin(el.dataset.m),
  acctjoinopen:()=>Account.join(),
  acctbackup:()=>Account.backupDevice(),
  acctexport:()=>Account.exportData(),
  mformsave:()=>{const m=S.modal,i=$('#mf-v');let v=i?i.value.trim():'';if(m.key==='region'){v=v.toUpperCase();if(v&&!/^[A-Z]{2}$/.test(v)){toast('Use a two-letter country code such as DE or US');return}if(!v)delete S.set.region}if(!(m.key==='region'&&!v))S.set[m.key]=v;closeModal();render();toast(m.key==='region'&&!v?'Region cleared':'Saved')},
  pgenre:el=>{const id=el.dataset.id,a=S.set.genres,i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);render()},
  eqpreset:el=>{const p=el.dataset.p;S.set.eqBands=EQ_PRESETS[p].slice();S.set.eqPreset=p;Engine.applyAudio();Persist.soon();render()},
  eqreset:()=>{S.set.eqBands=EQ_PRESETS.Flat.slice();S.set.eqPreset='Flat';S.set.eqPre=0;Engine.applyAudio();Persist.soon();render();toast('Equalizer reset')},
  srctog:el=>{const s=S.srcs.find(x=>x.id===el.dataset.id);if(!s||s.lock||s.status==='unavailable')return;s.enabled=!s.enabled;toast(s.n+(s.enabled?' enabled':' disabled'));render()},
  srcsearch:el=>{const s=S.srcs.find(x=>x.id===el.dataset.id);if(s&&s.enabled){s.search=!s.search;render()}},
  srcmove:el=>{if(moveIn(S.srcs,+el.dataset.i,+el.dataset.d))render()},
  srccfg:el=>openModal({type:'src',id:el.dataset.id}),
  srcsave:el=>{const s=S.srcs.find(x=>x.id===el.dataset.id),n=$('#mf-sn'),p=$('#mf-sp');if(s){if(n&&n.value.trim())s.n=n.value.trim();if(p)s.path=p.value.trim()}closeModal();render();toast('Source saved')},
  /* privacy / storage */
  clearhist:()=>confirmModal({title:'Clear listening history?',msg:'This removes '+plural(S.history.length,'recorded play')+' from this browser. Likes and playlists are not affected.',ok:'Clear history',danger:true,fn:()=>{Account.historyCleared(S.history);S.history=[];toast('Listening history cleared');render()}}),
  export:()=>openModal({type:'json',mode:'export',text:JSON.stringify(snapshot(),null,2)}),
  restore:()=>openModal({type:'json',mode:'restore'}),
  dorestore:()=>{
    const i=$('#jsonin');let d;
    try{d=JSON.parse(i?i.value:'')}catch(e){toast('That is not valid JSON');return}
    if(!d||d.melune!==1){toast('That does not look like a Melune backup');return}
    const ids=[...(d.likes||[]),...(d.playlists||[]).flatMap(p=>p&&p.tr||[]),...(d.history||[]).map(h=>h&&h.id)];
    const gone=new Set(ids.filter(id=>typeof id==='string'&&!T[id])).size;
    applySnapshot(d);
    S.history=(d.history||[]).filter(h=>h&&T[h.id]&&Number.isFinite(h.at)).slice(0,2000);
    S.recents=(d.recents||[]).filter(x=>typeof x==='string').slice(0,8);
    S.plays={};Object.entries(d.plays||{}).forEach(([k,v])=>{if(T[k]&&v>0)S.plays[k]=v|0});
    closeModal();render();toast('Backup restored'+(gone?' · '+plural(gone,'track')+' skipped (not in this library)':''));
  },
  copyjson:()=>{
    const b=$('#jsonbox');if(!b)return;
    const sel=()=>{const r=document.createRange();r.selectNodeContents(b);const s=getSelection();s.removeAllRanges();s.addRange(r)};
    try{navigator.clipboard.writeText(b.textContent).then(()=>toast('Copied to clipboard')).catch(()=>{sel();toast('Press Ctrl+C to copy the selected text')})}catch(e){sel();toast('Press Ctrl+C to copy the selected text')}
  },
  wipe:()=>confirmModal({title:'Delete all data?',msg:'Playlists, likes, saved albums, followed artists, history and settings return to a fresh, empty start. This cannot be undone. If you are signed in to a Melune account you are signed out here; the account’s data stays on its server.',ok:'Delete everything',danger:true,fn:async()=>{await wipeEverything();toast('All data deleted');render()}}),
  statrange:el=>{S.statRange=el.dataset.r;render()},
  lyseek:el=>{Player.seek(+el.dataset.t);onTick()}
};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el||el.disabled||el.getAttribute('aria-disabled')==='true')return;
  const a=el.dataset.act,fn=ACT[a];if(!fn)return;
  if(S.route==='search'&&S.sq.q.trim()&&el.closest('#sres')&&(a==='go'||a==='rowplay'||a==='playx'))addRecent(S.sq.q);
  fn(el,e);
  if(el.hasAttribute('data-close'))closeModal(a==='go');
});

/* ---------- input events ---------- */
const INPUT={
  search:el=>setQuery(el.value,false),
  libq:el=>{S.libQ=el.value;$('#libc').innerHTML=libContent()},
  setq:el=>{S.setQ=el.value;$('#setc').innerHTML=prefsBody()},
  addq:el=>{const l=$('#addlist');if(l&&S.modal)l.innerHTML=addList(S.modal,el.value)},
  seek:el=>{seekEl=el;el.style.setProperty('--p',(el.value/el.max*100).toFixed(1)+'%');Player.seek(+el.value)},
  vol:el=>{S.play.vol=+el.value;el.style.setProperty('--p',el.value+'%');Engine.applyAudio();Persist.soon()},
  range:el=>{
    const k=el.dataset.k,v=+el.value,mn=+el.min,mx=+el.max;S.set[k]=v;
    el.style.setProperty('--p',((v-mn)/(mx-mn)*100).toFixed(1)+'%');
    const lab=$(`[data-val="${k}"]`);if(lab)lab.textContent=v+(el.dataset.u||'');
    applyTheme();
  },
  color:el=>{S.set[el.dataset.k]=el.value;applyTheme()}
};
document.addEventListener('input',e=>{const el=e.target,k=el.dataset&&el.dataset.input;if(k&&INPUT[k])INPUT[k](el,e)});
document.addEventListener('change',e=>{
  const el=e.target;if(!el.dataset)return;
  if(el.dataset.input==='seek')seekEl=null;
  if(el.dataset.input==='color')render();
  if(el.dataset.input==='range'&&el.dataset.k==='cacheLimit')render();
});
document.addEventListener('pointerup',()=>setTimeout(()=>{seekEl=null},0));

/* ---------- equalizer sliders ---------- */
function matchPreset(){for(const[n,b]of Object.entries(EQ_PRESETS))if(b.every((x,k)=>x===S.set.eqBands[k]))return n;return 'Custom'}
function eqSet(i,v){
  v=clamp(Math.round(v),-12,12);if(S.set.eqBands[i]===v)return;
  S.set.eqBands[i]=v;S.set.eqPreset=matchPreset();Engine.applyAudio();Persist.soon();
  const sl=$(`.vsl[data-band="${i}"]`);if(!sl)return;
  const pct=(12-v)/24*100;$('.kn',sl).style.top=pct+'%';const f=$('.fill',sl);f.style.top=Math.min(50,pct)+'%';f.style.height=Math.abs(pct-50)+'%';
  sl.setAttribute('aria-valuenow',v);sl.setAttribute('aria-valuetext',v+' decibels');
  const lab=$(`[data-eqv="${i}"]`);if(lab)lab.textContent=(v>0?'+':'')+v;
  const c=$('#eqcurve');if(c)c.setAttribute('d',eqPath(S.set.eqBands));
  const b=$('#eqpreset');if(b)b.textContent=S.set.eqPreset;
  $$('[data-act="eqpreset"]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.p===S.set.eqPreset));
}
let eqDrag=null;
document.addEventListener('pointerdown',e=>{
  const sl=e.target.closest('.vsl');if(!sl)return;
  eqDrag=sl;try{sl.setPointerCapture(e.pointerId)}catch(x){}sl.focus({preventScroll:true});eqMove(e);e.preventDefault();
});
function eqMove(e){if(!eqDrag)return;const r=eqDrag.getBoundingClientRect(),p=clamp((e.clientY-r.top-6)/(r.height-12),0,1);eqSet(+eqDrag.dataset.band,12-p*24)}
document.addEventListener('pointermove',eqMove);
document.addEventListener('pointerup',()=>{eqDrag=null});

/* ---------- drag & drop reorder (queue, playlists). Arrow buttons remain for touch and keyboard. ---------- */
let dragSrc=null;
const dragRow=e=>e.target.closest&&e.target.closest('[data-drag]');
document.addEventListener('dragstart',e=>{const r=dragRow(e);if(!r)return;dragSrc={kind:r.dataset.drag,di:+r.dataset.di};r.classList.add('dragging');try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','melune-row')}catch(x){}});
document.addEventListener('dragover',e=>{const r=dragRow(e);if(!r||!dragSrc||r.dataset.drag!==dragSrc.kind)return;e.preventDefault();$$('.dragover').forEach(x=>x!==r&&x.classList.remove('dragover'));r.classList.add('dragover')});
document.addEventListener('dragleave',e=>{const r=dragRow(e);if(r&&!r.contains(e.relatedTarget))r.classList.remove('dragover')});
document.addEventListener('dragend',()=>{dragSrc=null;$$('.dragover,.dragging').forEach(x=>x.classList.remove('dragover','dragging'))});
document.addEventListener('drop',e=>{
  const r=dragRow(e);if(!r||!dragSrc||r.dataset.drag!==dragSrc.kind)return;e.preventDefault();
  const from=dragSrc.di,to=+r.dataset.di,kind=dragSrc.kind;dragSrc=null;$$('.dragover,.dragging').forEach(x=>x.classList.remove('dragover','dragging'));
  if(from===to)return;
  if(kind==='q')Player.moveTo(from,to);
  else if(kind.startsWith('pl:')){const p=plById(kind.slice(3));if(p){const[x]=p.tr.splice(from,1);p.tr.splice(to,0,x);render()}}
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown',e=>{
  const tg=e.target;
  if(e.key==='Escape'){if(S.modal){closeModal();e.preventDefault()}else if(S.np){closeNP();e.preventDefault()}return}
  if(S.modal&&e.key==='Tab'){
    const f=$$('.mp button:not([disabled]),.mp input,.mp textarea,.mp [tabindex="0"]',$('#modal')).filter(x=>x.offsetParent!==null);
    if(f.length){const a=f[0],z=f[f.length-1];if(e.shiftKey&&(document.activeElement===a||!$('.mp').contains(document.activeElement))){z.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===z){a.focus();e.preventDefault()}}
    return;
  }
  if(e.key==='Enter'&&S.modal){if(tg.id==='mf-n'){e.preventDefault();ACT.plsave()}else if(tg.id==='mf-v'){e.preventDefault();ACT.mformsave()}else if(tg.id.startsWith('ma-')&&S.modal.type==='acct'){e.preventDefault();Account.submit()}else if(tg.id==='mf-sn'||tg.id==='mf-sp'){e.preventDefault();ACT.srcsave({dataset:{id:S.modal.id}})}}
  if(tg.id==='q'&&e.key==='Enter'){addRecent(S.sq.q)}
  if(tg.classList&&tg.classList.contains('vsl')){
    const i=+tg.dataset.band,v=S.set.eqBands[i];let n=null;
    if(e.key==='ArrowUp'||e.key==='ArrowRight')n=v+1;else if(e.key==='ArrowDown'||e.key==='ArrowLeft')n=v-1;else if(e.key==='PageUp')n=v+3;else if(e.key==='PageDown')n=v-3;else if(e.key==='Home')n=12;else if(e.key==='End')n=-12;
    if(n!=null){e.preventDefault();eqSet(i,n)}return;
  }
  if((e.key==='Enter'||e.key===' ')&&tg.getAttribute&&tg.getAttribute('role')==='button'&&tg.dataset.act){e.preventDefault();tg.click();return}
  const typing=tg.matches&&tg.matches('input,textarea,select,[contenteditable]');
  if(typing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(S.modal)return;
  if(e.key==='/'){e.preventDefault();go('search');const i=$('#q');if(i)i.focus();return}
  if(e.code==='Space'&&!(tg.closest&&tg.closest('button,a,[role=button],[role=slider],[role=switch],[role=tab],[role=radio]'))){e.preventDefault();Player.toggle();return}
  if(e.shiftKey&&e.key==='ArrowRight'){Player.next();return}
  if(e.shiftKey&&e.key==='ArrowLeft'){Player.prev();return}
  if(e.key==='l'||e.key==='L'){toggleLike(curId())}
});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h&&h!==S.route&&/^[a-z0-9-]+$/.test(h)&&routeOK(h))go(h)});

/* ---------- local import wiring ---------- */
function bindImport(){
  const pick=id=>{const i=document.getElementById(id);if(i)i.addEventListener('change',()=>{const f=Array.from(i.files||[]);i.value='';Library.import(f)})};
  pick('file-in');pick('dir-in');
  /* drag and drop files (or folders) anywhere on the page */
  const hasFiles=e=>e.dataTransfer&&Array.from(e.dataTransfer.types||[]).includes('Files');
  window.addEventListener('dragover',e=>{if(hasFiles(e)){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
  window.addEventListener('drop',async e=>{
    if(!hasFiles(e))return;e.preventDefault();
    const items=Array.from(e.dataTransfer.items||[]).map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);
    const out=[];
    const walk=async en=>{
      if(en.isFile){await new Promise(r=>en.file(f=>{out.push(f);r()},r))}
      else if(en.isDirectory){const rd=en.createReader();for(;;){const batch=await new Promise(r=>rd.readEntries(r,()=>r([])));if(!batch.length)break;for(const c of batch)await walk(c)}}
    };
    if(items.length){for(const en of items)await walk(en)}else out.push(...Array.from(e.dataTransfer.files||[]));
    Library.import(out);
  });
}

/* ---------- boot ---------- */
(async function boot(){
  const h=(location.hash||'').slice(1);
  try{await restoreState()}catch(e){console.warn('Melune: could not restore saved state',e)}
  Persist.ready=true;Account.start();
  /* offline notice: informational only; local playback never needs the network */
  const off=document.createElement('div');off.id='offline';off.setAttribute('role','status');off.hidden=true;off.textContent='You’re offline. Your own music keeps playing; syncing and online providers will wait.';document.body.appendChild(off);
  const net=()=>{off.hidden=navigator.onLine!==false};addEventListener('online',net);addEventListener('offline',net);net();
  if(h&&/^[a-z0-9-]+$/.test(h)&&routeOK(h)){S.route=h;if(has(TAB_ROUTES,h))S.tab=h}
  applyTheme();renderMain(true);renderChrome();Player.start();bindImport();Engine.init();Engine.applyAudio();Engine.syncSession();
  {const mq=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-transparency: reduce)');if(mq&&mq.addEventListener)mq.addEventListener('change',()=>{applyTheme();render()})}
  /* content scrolls under the translucent player and tab bar when glass is on, so measure their height */
  {const app=$('#app'),m=()=>{const h=($('#bar')?$('#bar').offsetHeight:0)+(getComputedStyle($('#tabs')).display!=='none'?$('#tabs').offsetHeight:0);app.style.setProperty('--chrome-h',h+'px')};
   if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(m);ro.observe($('#bar'));ro.observe($('#tabs'))}addEventListener('resize',m);m();}
  {const sp=document.getElementById('splash');if(sp){sp.classList.add('gone');setTimeout(()=>sp.remove(),450)}}
  Store.estimate().then(e=>{S.storeEst=e;if(S.route==='prefs-storage')render()});
  const el=document.getElementById('boot');if(el)el.remove();
})();
