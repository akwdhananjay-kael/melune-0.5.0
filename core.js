/* ===== MELUNE · CORE =====
   helpers · icons · generated artwork · indexes · state · Player (simulated engine) · theme
   The Player object is the single boundary Part 2 swaps for a real audio engine. */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function newUid(){const a=new Uint8Array(12);(self.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256);return Array.from(a,b=>b.toString(36).padStart(2,'0').slice(-2)).join('')}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const fmt=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const fmtSize=b=>b<1048576?Math.max(1,Math.round(b/1024))+' KB':b<1073741824?(b/1048576).toFixed(b<1.05e7?1:0)+' MB':(b/1073741824).toFixed(2)+' GB';
const fmtLong=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' hr '+(m%60)+' min'};
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const hexRgb=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255]};
const lum=h=>{const[r,g,b]=hexRgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
const todayKey=()=>{const d=new Date();return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};

/* ---------- icons ---------- */
const IC={
home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
library:'<path d="M4 4v16M9 4v16M14.5 6l4.5 14"/>',
search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c.8-4 4-6 7.5-6s6.7 2 7.5 6"/>',
sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
play:'<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/>',
pause:'<rect x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/>',
next:'<path d="M5 5.5v13a.7.7 0 0 0 1.1.6l9-6.5a.7.7 0 0 0 0-1.2l-9-6.5A.7.7 0 0 0 5 5.5z"/><rect x="17" y="5" width="2.6" height="14" rx="1.1"/>',
prev:'<path d="M19 5.5v13a.7.7 0 0 1-1.1.6l-9-6.5a.7.7 0 0 1 0-1.2l9-6.5a.7.7 0 0 1 1.1.6z"/><rect x="4.4" y="5" width="2.6" height="14" rx="1.1"/>',
shuffle:'<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
repeat:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
repeat1:'<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10h1.2v4"/>',
heart:'<path d="M12 20.3s-7.8-4.6-7.8-10.3A4.4 4.4 0 0 1 12 7.2 4.4 4.4 0 0 1 19.8 10c0 5.7-7.8 10.3-7.8 10.3z"/>',
heartf:'<path d="M12 20.3s-7.8-4.6-7.8-10.3A4.4 4.4 0 0 1 12 7.2 4.4 4.4 0 0 1 19.8 10c0 5.7-7.8 10.3-7.8 10.3z"/>',
queue:'<path d="M4 6h12M4 12h9M4 18h7"/><path d="M17.5 13.5v7l5-3.5z"/>',
dots:'<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>',
plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
x:'<path d="M6 6l12 12M18 6 6 18"/>',check:'<path d="m5 12.5 4.5 4.5L19 7"/>',
chl:'<path d="m15 5-7 7 7 7"/>',chr:'<path d="m9 5 7 7-7 7"/>',chd:'<path d="m5 9 7 7 7-7"/>',chu:'<path d="m5 15 7-7 7 7"/>',
lyrics:'<path d="M4 6h16M4 11h16M4 16h9"/>',
eq:'<path d="M6 4v16M12 4v16M18 4v16"/><circle cx="6" cy="9" r="2"/><circle cx="12" cy="15" r="2"/><circle cx="18" cy="8" r="2"/>',
palette:'<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.9 0-1.1-.8-1.5-.8-2.5 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
speaker:'<path d="M4 9.5v5h3.8L13 19V5L7.8 9.5z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
note:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
server:'<rect x="3" y="4" width="18" height="6.5" rx="2"/><rect x="3" y="13.5" width="18" height="6.5" rx="2"/><path d="M7 7.3h.01M7 16.8h.01"/>',
shield:'<path d="M12 3 4.5 6v6c0 4.6 3.2 7.8 7.5 9 4.3-1.2 7.5-4.4 7.5-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
db:'<path d="M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6h.01"/>',
trash:'<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l.9 13h9.2l.9-13M10 11v6M14 11v6"/>',
edit:'<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>',
grip:'<circle cx="9" cy="7" r="1.3"/><circle cx="15" cy="7" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="17" r="1.3"/><circle cx="15" cy="17" r="1.3"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
trend:'<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
folder:'<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2h7.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>',
moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
wave:'<path d="M3 12h2M7.5 7v10M12 4v16M16.5 8v8M21 11v2"/>',
disc:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/>',
download:'<path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14"/>',
upload:'<path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5M5 20h14"/>',
eye:'<path d="M2 12s3.7-6.5 10-6.5S22 12 22 12s-3.7 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
eyeoff:'<path d="M3 3l18 18M10.6 5.7A9.6 9.6 0 0 1 12 5.5C18.3 5.5 22 12 22 12a17 17 0 0 1-3.3 4M6.2 7.4C3.7 9 2 12 2 12s3.7 6.5 10 6.5c1.5 0 2.8-.3 4-.8"/><path d="M9.9 9.9a3.4 3.4 0 0 0 4.2 4.2"/>',
code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5.5l-3 13"/>',
bulb:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.8.7 1.3 1.5 1.3 2.4h5c0-.9.5-1.7 1.3-2.4A6 6 0 0 0 12 3z"/>',
link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
pulse:'<path d="M3 12h3l2.5-7 4 14 2.5-7H21"/>',
refresh:'<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
up:'<path d="M12 19V5m-6 6 6-6 6 6"/>',down:'<path d="M12 5v14m-6-6 6 6 6-6"/>',
phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
mix:'<path d="M3 17c3 0 4-10 8-10s5 10 10 10M3 7c2 0 3 3 4.5 5"/>',
bell:'<path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21h4"/>',
lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'
};
const FILLED=new Set(['play','pause','next','prev','heartf','dots']);
const ic=(n,c='')=>`<svg class="i${FILLED.has(n)?' f':''}${c?' '+c:''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${IC[n]||''}</svg>`;
/* Official Melune emblem (ivory crescent, tulip, note, stars), embedded at build time from pwa/emblem-small.png. Shown on a black tile so it reads on every theme. */
const LOGO=`<i class="emblem" role="img" aria-label="Melune"><img src="__EMBLEM__" alt="" draggable="false"></i>`;

/* ---------- generated artwork (no external images) ---------- */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const f1=v=>(+v).toFixed(1);
const PAT={
 rings:(c,r)=>{const x=60+r()*80,y=60+r()*80;let s='';for(let i=1;i<=9;i++)s+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="${i*15}" fill="none" stroke="${c[2]}" stroke-opacity="${(.55-i*.05).toFixed(2)}" stroke-width="${i%3?1.2:2.6}"/>`;return s+`<circle cx="${f1(x)}" cy="${f1(y)}" r="15" fill="${c[2]}"/>`},
 sun:(c)=>{let s=`<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><circle cx="100" cy="98" r="54" fill="url(#s)"/>`;for(let i=0;i<7;i++)s+=`<rect x="40" y="${100+i*9}" width="120" height="${f1(1.5+i*.9)}" fill="${c[0]}"/>`;s+=`<rect y="132" width="200" height="68" fill="${c[0]}"/>`;for(let i=0;i<9;i++)s+=`<path d="M${i*26-14} 200L${f1(100+(i-4)*7)} 132" stroke="${c[2]}" stroke-opacity=".5"/>`;for(let i=0;i<5;i++)s+=`<path d="M0 ${f1(138+i*i*3.4+i*3)}H200" stroke="${c[2]}" stroke-opacity=".45"/>`;return s},
 waves:(c,r)=>{let s='';for(let i=0;i<6;i++){const y=60+i*24,a=8+r()*14,ph=r()*6;let d=`M0 200L0 ${y}`;for(let x=0;x<=200;x+=10)d+=`L${x} ${f1(y+Math.sin(x/32+ph+i)*a)}`;s+=`<path d="${d}L200 200Z" fill="${c[i%2?2:1]}" fill-opacity="${(.18+i*.1).toFixed(2)}"/>`}return s},
 orbs:(c,r)=>{let d='<defs>',o='';for(let i=0;i<4;i++){const cc=c[i%3];d+=`<radialGradient id="o${i}"><stop offset="0" stop-color="${cc}" stop-opacity=".95"/><stop offset="1" stop-color="${cc}" stop-opacity="0"/></radialGradient>`;o+=`<circle cx="${f1(20+r()*160)}" cy="${f1(20+r()*160)}" r="${f1(45+r()*45)}" fill="url(#o${i})"/>`}return d+'</defs>'+o},
 grid:(c,r)=>{let s='';for(let i=0;i<=10;i++)s+=`<path d="M${i*20} 0V200M0 ${i*20}H200" stroke="${c[2]}" stroke-opacity=".18"/>`;const x=f1(40+r()*120),y=f1(40+r()*120);return s+`<circle cx="${x}" cy="${y}" r="26" fill="${c[2]}" fill-opacity=".9"/><circle cx="${x}" cy="${y}" r="44" fill="none" stroke="${c[2]}" stroke-opacity=".5"/>`},
 mount:(c,r)=>{let s=`<circle cx="${f1(50+r()*100)}" cy="55" r="22" fill="${c[2]}" fill-opacity=".9"/>`;for(let l=0;l<4;l++){let d=`M0 200L0 ${110+l*20}`;for(let x=0;x<=200;x+=20)d+=`L${f1(x+r()*8)} ${f1(105+l*20-r()*38)}`;s+=`<path d="${d}L200 200Z" fill="${c[l%2?1:2]}" fill-opacity="${(.28+l*.2).toFixed(2)}"/>`}return s},
 stripes:(c,r)=>{let s='';for(let i=0;i<9;i++)s+=`<rect x="${i*24-30}" y="-40" width="${f1(6+r()*12)}" height="280" fill="${c[i%3]}" fill-opacity="${(.25+r()*.5).toFixed(2)}" transform="rotate(24 100 100)"/>`;return s},
 moon:(c,r)=>{let s='';for(let i=0;i<22;i++)s+=`<circle cx="${f1(r()*200)}" cy="${f1(r()*200)}" r="${f1(.4+r()*1.1)}" fill="#fff" fill-opacity="${(.3+r()*.6).toFixed(2)}"/>`;return s+`<circle cx="100" cy="100" r="62" fill="${c[2]}"/><circle cx="${f1(122+r()*8)}" cy="${f1(86+r()*8)}" r="58" fill="url(#g)"/>`},
 dots:(c,r)=>{let s='';const x=60+r()*80,y=60+r()*80;for(let i=0;i<11;i++)for(let j=0;j<11;j++){const px=i*18+9,py=j*18+9,d=Math.hypot(px-x,py-y);s+=`<circle cx="${px}" cy="${py}" r="${f1(Math.max(.7,7.4-d/20))}" fill="${c[2]}" fill-opacity="${Math.max(.2,.9-d/200).toFixed(2)}"/>`}return s},
 blocks:(c,r)=>{let s='';for(let i=0;i<5;i++)for(let j=0;j<5;j++)if(r()<.58)s+=`<rect x="${i*40+3}" y="${j*40+3}" width="34" height="34" rx="${r()<.4?17:3}" fill="${c[(i+j)%3]}" fill-opacity="${(.35+r()*.6).toFixed(2)}"/>`;return s},
 rain:(c,r)=>{let s=`<circle cx="${f1(60+r()*80)}" cy="70" r="30" fill="${c[2]}" fill-opacity=".25"/>`;for(let i=0;i<40;i++)s+=`<path d="M${f1(r()*200)} ${f1(r()*160)}v${f1(14+r()*40)}" stroke="${c[2]}" stroke-opacity="${(.15+r()*.5).toFixed(2)}" stroke-width="${f1(.6+r()*1.2)}"/>`;return s},
 arch:(c)=>{let s='';for(let i=0;i<5;i++){const w=150-i*26,x=100-w/2,y=200-w*1.1-8;s+=`<path d="M${x} 200V${f1(y+w/2)}a${w/2} ${w/2} 0 0 1 ${w} 0V200" fill="${c[i%3]}" fill-opacity="${(.28+i*.14).toFixed(2)}"/>`}return s}
};
function artSVG(sp){const r=rng(sp.s),c=sp.c;return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="200"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>${(PAT[sp.p]||PAT.orbs)(c,r)}</svg>`}
const SPECS={};const artDone=new Set();let artSheet=null;
function spec(key,p,c,seed){SPECS[key]={p,c:typeof c==='string'?PAL[c]:c,s:seed==null?hash(key):seed};return key}
function A(key){
  if(!artSheet){const st=document.createElement('style');st.id='art';document.head.appendChild(st);artSheet=st.sheet}
  if(!artDone.has(key)){artDone.add(key);const sp=SPECS[key];if(sp)artSheet.insertRule(`.a-${key}{background-image:url("data:image/svg+xml,${encodeURIComponent(artSVG(sp))}")}`,artSheet.cssRules.length)}
  return 'a-'+key;
}
function artFromUrl(key,url){
  if(!artSheet){const st=document.createElement('style');st.id='art';document.head.appendChild(st);artSheet=st.sheet}
  if(artDone.has(key))return 'a-'+key;
  artDone.add(key);artSheet.insertRule(`.a-${key}{background-image:url("${url}")}`,artSheet.cssRules.length);return 'a-'+key;
}
const ART_PRESETS=[['rings','teal'],['moon','violet'],['sun','sunset'],['waves','ice'],['stripes','coral'],['blocks','mint'],['orbs','magenta'],['mount','forest'],['arch','amber'],['grid','lime'],['rain','slate'],['dots','crimson']];
ART_PRESETS.forEach((p,i)=>spec('pr'+i,p[0],p[1]));
AVATARS.forEach((p,i)=>spec('av'+i,p[0],p[1]));
spec('local','waves','slate');spec('liked','orbs','crimson');spec('qlist','blocks','ink');

/* ---------- indexes ---------- */
const AR={},AL={},GN={},T={},CO={},FP={},TRACKS=[];
GENRES.forEach(g=>{GN[g.id]=g;g.key=spec('gn_'+g.id,g.p,g.c)});
ARTISTS.forEach(a=>{AR[a.id]=a;a.key=spec(a.id,a.p,a.c)});
ALBUMS.forEach(a=>{
  AL[a.id]=a;a.key=spec(a.id,a.p,a.c);a.ms=new Set(a.m.split(' '));a.tracks=[];
  a.tr.split('|').forEach((n,i)=>{const id=a.id+'_'+i;const t={id,n,al:a.id,ar:a.ar,i,dur:DUR_OVERRIDE[id]||150+hash(id)%170,plays:40+hash(id+'p')%900,trend:hash(id+'t')%1000};T[id]=t;a.tracks.push(id);TRACKS.push(t)});
  a.dur=a.tracks.reduce((s,id)=>s+T[id].dur,0);a.plays=a.tracks.reduce((s,id)=>s+T[id].plays,0);
});
MOODS.forEach(m=>{m.kind='mood';m.key=spec('co_'+m.id,m.p,m.c);CO[m.id]=m});
ACTIVITIES.forEach(m=>{m.kind='activity';m.key=spec('co_'+m.id,m.p,m.c);CO[m.id]=m});
MIXES.forEach(m=>{m.kind='mix';m.key=spec(m.id,m.p,m.c);CO[m.id]=m});
FEATURED.forEach(f=>{f.ids=f.tr.split(' ');f.key=spec(f.id,f.p,f.c);FP[f.id]=f});

/* ---------- state ---------- */
const DEF_SET=()=>({theme:'dark',base:'black',accent:'#2ad4d0',play:'#c6f432',glass:true,blur:22,alpha:62,gedge:60,radius:18,wp:'ink',grain:false,glow:true,tint:false,reduceMotion:false,density:'comfortable',motion:'full',
  pulse:false,pulseStyle:'rings',pulseAccent:'#2ad4d0',artFocus:true,lyricsOn:true,lyricsMode:'synced',lyricsSize:'m',showShuffle:true,showRepeat:true,timeMode:'remaining',artShape:'circle',
  quality:'high',crossfade:0,gapless:true,output:'speaker',norm:true,mono:false,skipSilence:false,
  eqOn:true,eqPre:0,eqBands:[0,0,0,0,0,0,0,0,0,0],eqPreset:'Flat',
  pauseHistory:false,useHistory:true,showStats:true,greeting:true,displayName:'Listener',avatar:0,genres:['dream','amb','lofi'],
  srcBadges:true,preferLocal:false,cacheLimit:512,lang:'English'});
const SEED_SAVED=['al1','al3','al4','al7','al10'],SEED_FOLLOWS=['ar1','ar4','ar7','ar10'];
const S={
  route:'home',tab:'home',built:null,np:false,npPanel:null,stack:[],
  play:{on:false,pos:87,shuffle:false,repeat:'off',vol:78,ctx:'Album · Glasswater',buffering:false},
  q:{list:['al1_0','al1_1','al1_2','al1_3','al1_4'],i:2,pre:null,nextN:0,hist:[]},plays:{},booted:false,imp:null,
  likes:new Set(SEED_LIKES),saved:new Set(SEED_SAVED),follows:new Set(SEED_FOLLOWS),
  pls:SEED_PLAYLISTS.map(p=>({id:p.id,sid:'seed-'+p.id,n:p.n,d:p.d,art:p.art,tr:p.tr.split(' ')})),nextPl:6,
  history:[],recents:[],
  shelves:['mix','rot','recent','disc','pls','newrel','pop','gen'].map(id=>({id,on:true})),
  libTab:'playlists',libQ:'',plEdit:false,statRange:'30',setQ:'',
  sq:{q:'',f:'all',liked:false,loading:false},
  modal:null,set:DEF_SET(),acct:null,acctLast:null,devId:'',
  srcs:SOURCES.map(s=>({...s,enabled:s.status==='active',search:true,path:''})),
  perm:{storage:false,notify:false}
};
const curId=()=>S.q.list[S.q.i];
const cur=()=>T[curId()];
const isLiked=id=>S.likes.has(id);
const hasTags=t=>t.local||t.remote;   // tracks that carry their own tags instead of pointing into the sample catalogue
const tArtist=t=>hasTags(t)?(t.artist||'Unknown artist'):AR[t.ar].n;
const tAlbum=t=>hasTags(t)?(t.album||(t.local?'Local file':'')):AL[t.al].t;
const tArtKey=t=>hasTags(t)?(t.artKey||'local'):AL[t.al].key;
const srcOn=id=>{const s=S.srcs.find(x=>x.id===id);return !!(s&&s.enabled)};
const visibleTrack=t=>t.local?srcOn('dev'):true;
const plArtKey=p=>p.art!=null?'pr'+p.art:(p.tr.length&&T[p.tr[0]]?tArtKey(T[p.tr[0]]):'pr0');
const sumDur=ids=>ids.reduce((s,id)=>s+(T[id]?T[id].dur:0),0);
function findPl(id){
  if(id==='liked')return{id:'liked',n:'Liked Songs',d:'Every track you’ve hearted, newest first.',tr:[...S.likes].reverse(),virtual:true,key:'liked'};
  const u=S.pls.find(p=>p.id===id);if(u)return{...u,key:plArtKey(u),own:true,ref:u};
  const f=FP[id];if(f)return{id:f.id,n:f.n,d:f.d,tr:f.ids,key:f.key,editorial:true};
  return null;
}
function seedSort(ids,k){return ids.slice().sort((a,b)=>hash(a+k)-hash(b+k))}
function colTracks(co){
  const day=todayKey();let ids;
  if(co.kind==='mood'||co.kind==='activity')ids=TRACKS.filter(t=>AL[t.al].ms.has(co.id)).sort((a,b)=>b.plays-a.plays).map(t=>t.id);
  else if(co.id==='mx1'){ids=S.set.useHistory?TRACKS.filter(t=>S.follows.has(t.ar)).map(t=>t.id):TRACKS.slice().sort((a,b)=>b.plays-a.plays).map(t=>t.id);ids=seedSort(ids,co.id+day)}
  else if(co.id==='mx2')ids=seedSort(TRACKS.filter(t=>S.set.genres.includes(AL[t.al].g)).map(t=>t.id),co.id+day);
  else if(co.id==='mx3'){const lg=new Set([...S.likes].filter(id=>T[id]&&T[id].al).map(id=>AL[T[id].al].g));ids=S.set.useHistory?seedSort(TRACKS.filter(t=>lg.has(AL[t.al].g)&&!S.likes.has(t.id)).map(t=>t.id),co.id+day):seedSort(TRACKS.map(t=>t.id),co.id+day)}
  else ids=seedSort(TRACKS.filter(t=>(AL[t.al].ms.has('calm')||AL[t.al].ms.has('relax'))&&t.dur<240).map(t=>t.id),co.id+day);
  return ids.slice(0,co.kind==='mix'?25:60);
}
function userPlaylists(){return S.pls}

/* ---------- toasts ---------- */
function toast(msg){const w=$('#toast');if(!w)return;const d=document.createElement('div');d.className='t';d.textContent=msg;w.appendChild(d);while(w.children.length>2)w.firstChild.remove();setTimeout(()=>d.remove(),2600)}

/* ---------- Player: playback state + queue. Audio output lives in engine.js ---------- */
const Player={
  last:performance.now(),fails:0,sess:null,lastPos:0,posT:0,saveT:0,
  start(){
    setInterval(()=>this.tick(),250);   // clock for demo tracks only; real audio is driven by the media element
    document.addEventListener('visibilitychange',()=>{if(document.hidden)Persist.flush()});
    addEventListener('pagehide',()=>Persist.flush());
  },
  tick(){
    const now=performance.now();let dt=(now-this.last)/1000;this.last=now;if(dt>2)dt=.25;
    if(!S.play.on||Engine.mode!=='demo')return;
    S.play.pos+=dt;this.listen(dt);
    if(S.play.pos>=cur().dur)this.ended();else onTick();
  },
  /* ----- listening events. A play counts once the listener has heard min(30 s, half the track). Seeks and failures add nothing. ----- */
  record(id){
    const t=T[id];this.sess={id,ms:0,dur:t?t.dur:0,entry:null};
    if(S.set.pauseHistory||!t)return;
    const e={id,at:Date.now(),ms:0,done:false,demo:!hasTags(t),uid:newUid()};
    S.history.unshift(e);if(S.history.length>2000)S.history.length=2000;this.sess.entry=e;
  },
  listen(dt){
    const s=this.sess;if(!s||!s.entry)return;
    s.ms+=dt*1000;const e=s.entry;e.ms=Math.round(s.ms);
    if(!e.done&&s.ms>=Math.min(30000,s.dur*500)){e.done=true;S.plays[s.id]=(S.plays[s.id]||0)+1}
  },
  pushHist(oldId){
    if(!oldId||!this.sess||this.sess.id!==oldId||this.sess.ms<1000)return;
    const h=S.q.hist;if(h[0]!==oldId)h.unshift(oldId);if(h.length>50)h.length=50;
  },
  /* ----- media element callbacks ----- */
  onMediaTime(){
    const el=Engine.el;if(!el||Engine.mode!=='audio'||el.seeking||Engine.switching)return;
    const p=el.currentTime,dt=p-this.lastPos;this.lastPos=p;S.play.pos=p;
    if(S.play.on&&dt>0&&dt<1.5)this.listen(dt);
    onTick();
    const n=performance.now();
    if(n-this.posT>1000){this.posT=n;Engine.syncPosition()}
    if(n-this.saveT>5000){this.saveT=n;Persist.soon()}
  },
  onMediaState(k){
    if(k==='playing'){this.fails=0;S.play.buffering=false;if(!S.play.on&&!Engine.switching&&Engine.mode==='audio'&&Engine.el&&!Engine.el.paused&&!Engine.el.ended){S.play.on=true;renderTransport();Engine.syncSession()}}
    else if(k==='waiting')S.play.buffering=true;
    else if(k==='recovered'){S.play.buffering=false;this.fails=0}
  },
  onDuration(d){
    const t=Engine.loadedId&&T[Engine.loadedId];
    if(t&&hasTags(t)&&isFinite(d)&&d>0&&Math.abs(t.dur-d)>1){t.dur=Math.round(d);onTick();Persist.soon()}
  },
  onMediaError(id,err){this.failTrack(id,err&&err.code===4?'This browser can’t decode this file.':'The file could not be read.')},
  failTrack(id,why){
    const t=T[id];S.play.on=false;renderTransport();
    toast((t?'Can’t play “'+t.n+'”. ':'')+why);
    this.fails++;
    if(this.fails<=3&&S.q.i<S.q.list.length-1)setTimeout(()=>{if(curId()===id&&!S.play.on)this.next()},900);
  },
  afterOpen(r,id){
    if(!r||r.stale||curId()!==id)return;
    if(r.demo)simNotice();
    if(r.ok){Engine.syncSession();return}
    if(r.reason==='aborted')return;
    if(r.reason==='provider'||r.reason==='format'||r.reason==='stream'){this.failTrack(id,r.message||'This source is not available.');return}
    if(r.reason==='blocked'){S.play.on=false;renderTransport();toast('Your browser blocked autoplay. Press play to start.');return}
    this.failTrack(id,r.reason==='missing'?'The file is no longer stored in Melune. Import it again from Library › Local Music.':'This browser can’t decode this file.');
  },
  load(startPos=0,autoplay=true){
    const id=curId(),av=Sources.availability(cur());this.lastPos=startPos;
    if(!av.ok){Engine.stop();Engine.mode='none';this.failTrack(id,av.reason+'.');return}   // rights and availability are checked before any audio is requested
    Engine.open(cur(),startPos,autoplay).then(r=>{
      if(r&&r.reason==='stream'&&curId()===id)Engine.recover('load',startPos);   // a provider stream that failed to start gets the same bounded retries as one that drops mid-song
      else this.afterOpen(r,id);
    });
  },
  /* ----- transport ----- */
  changed(){applyTheme();render();Engine.syncSession();Persist.soon()},
  setOn(on){
    if(on===S.play.on)return;
    S.play.on=on;this.last=performance.now();
    if(on){const id=curId(),t=cur();if(hasTags(t)&&Engine.holds(id))Engine.play().then(r=>this.afterOpen(r,id));else this.load(S.play.pos,true);if(!this.sess||this.sess.id!==id)this.record(id)}
    else Engine.pause();
    renderTransport();Engine.syncSession();Persist.soon();
  },
  toggle(){this.setOn(!S.play.on)},
  seek(s){S.play.pos=clamp(s,0,Math.max(0,cur().dur-.2));this.lastPos=S.play.pos;Engine.seek(S.play.pos);onTick();Persist.soon()},
  playAt(i){
    const q=S.q,old=q.i;this.pushHist(curId());
    i=clamp(i,0,q.list.length-1);
    q.nextN=i>old?Math.max(0,q.nextN-(i-old)):0;q.i=i;
    S.play.pos=0;S.play.on=true;this.last=performance.now();this.record(curId());this.load(0,true);this.changed();
  },
  playList(ids,i=0,label=''){
    ids=ids.filter(id=>T[id]&&visibleTrack(T[id]));if(!ids.length){toast('Nothing to play yet');return}
    this.pushHist(curId());
    S.q.list=ids.slice();S.q.i=clamp(i,0,ids.length-1);S.q.pre=null;S.q.nextN=0;S.play.ctx=label;
    if(S.play.shuffle)this.shuffleUp(true);
    S.play.pos=0;S.play.on=true;this.last=performance.now();this.record(curId());this.load(0,true);this.changed();
  },
  playInsert(id){const q=S.q;q.list.splice(q.i+1,0,id);q.pre=null;q.nextN++;this.playAt(q.i+1)},
  shufflePlay(ids,label){
    ids=ids.filter(id=>T[id]&&visibleTrack(T[id]));if(!ids.length){toast('Nothing to play yet');return}
    S.play.shuffle=true;this.playList(ids,Math.floor(Math.random()*ids.length),label);toast('Shuffle on');
  },
  /* Shuffle mixes only the part of the queue that came from the playlist or album. Tracks you queued by hand stay where you put them. */
  shuffleUp(quiet){
    const b=S.q.i+1+S.q.nextN,up=S.q.list.slice(b);S.q.pre=up.slice();
    for(let i=up.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[up[i],up[j]]=[up[j],up[i]]}
    S.q.list=S.q.list.slice(0,b).concat(up);
  },
  toggleShuffle(){
    S.play.shuffle=!S.play.shuffle;
    if(S.play.shuffle){this.shuffleUp();toast('Shuffle on · upcoming tracks mixed')}
    else{
      if(S.q.pre){const pre=S.q.pre,b=S.q.i+1+S.q.nextN,up=S.q.list.slice(b);up.sort((a,c)=>{const x=pre.indexOf(a),y=pre.indexOf(c);return(x<0?1e9:x)-(y<0?1e9:y)});S.q.list=S.q.list.slice(0,b).concat(up);S.q.pre=null}
      toast('Shuffle off');
    }
    render();Persist.soon();
  },
  cycleRepeat(){S.play.repeat={off:'all',all:'one',one:'off'}[S.play.repeat];toast('Repeat '+{off:'off',all:'all',one:'one track'}[S.play.repeat]);render();Persist.soon()},
  next(auto){
    if(S.q.i<S.q.list.length-1)return this.playAt(S.q.i+1);
    if(S.play.repeat==='all')return this.playAt(0);
    this.pushHist(curId());S.play.on=false;S.play.pos=0;this.lastPos=0;Engine.pause();Engine.seek(0);this.changed();
    if(auto)toast('End of queue');
  },
  prev(){if(S.play.pos>3||S.q.i===0){this.seek(0)}else this.playAt(S.q.i-1)},
  ended(){
    if(S.play.repeat==='one'){S.play.pos=0;this.lastPos=0;this.record(curId());Engine.seek(0);if(Engine.mode==='audio')Engine.play().then(r=>this.afterOpen(r,curId()));onTick()}
    else this.next(true);
  },
  /* ----- queue. The first `nextN` upcoming tracks are the manual block (Play next / Add to queue); they play before the rest of the playlist. ----- */
  addNext(id){
    const q=S.q,i=q.i,ex=q.list.indexOf(id,i+1);
    if(ex>=0){q.list.splice(ex,1);if(ex<=i+q.nextN)q.nextN--}
    q.list.splice(i+1,0,id);q.nextN++;q.pre=null;
    toast((ex>=0?'Moved to play next: ':'Playing next: ')+T[id].n);render();Persist.soon();
  },
  addQueue(id){
    const q=S.q;if(q.list.indexOf(id,q.i+1)>=0){toast('Already in your queue');return}
    q.list.splice(q.i+1+q.nextN,0,id);q.nextN++;q.pre=null;toast('Added to queue');render();Persist.soon();
  },
  addMany(ids){
    const q=S.q,have=new Set(q.list.slice(q.i+1)),add=[];
    ids.forEach(id=>{if(!have.has(id)){have.add(id);add.push(id)}});
    if(add.length)q.list.splice(q.i+1+q.nextN,0,...add);q.nextN+=add.length;q.pre=null;
    const skip=ids.length-add.length;
    toast(add.length?plural(add.length,'track')+' added to queue'+(skip?' · '+skip+' already queued':''):'Everything is already in your queue');
    render();Persist.soon();
  },
  removeUp(abs){if(abs<=S.q.i)return;if(abs<=S.q.i+S.q.nextN)S.q.nextN--;S.q.list.splice(abs,1);S.q.pre=null;render();Persist.soon()},
  move(abs,dir){const to=abs+dir;if(abs<=S.q.i||to<=S.q.i||to>=S.q.list.length)return;const l=S.q.list;[l[abs],l[to]]=[l[to],l[abs]];S.q.pre=null;render();Persist.soon()},
  moveTo(from,to){
    if(from<=S.q.i||to<=S.q.i||from===to)return;
    const q=S.q,inB=x=>x>q.i&&x<=q.i+q.nextN,was=inB(from),l=q.list,[x]=l.splice(from,1);l.splice(to,0,x);
    const now=inB(to);if(was&&!now)q.nextN--;else if(!was&&now)q.nextN++;
    q.pre=null;render();Persist.soon();
  },
  clearUp(){S.q.list=S.q.list.slice(0,S.q.i+1);S.q.pre=null;S.q.nextN=0;toast('Queue cleared');render();Persist.soon()}
};

/* ---------- theme application ---------- */
function applyTheme(){
  const s=S.set,r=document.documentElement,st=r.style;
  r.dataset.mtheme=s.theme==='system'?'auto':s.theme;
  st.setProperty('--accent',s.accent);st.setProperty('--accent-ink',lum(s.accent)>.18?'#04141a':'#fff');
  st.setProperty('--play',s.play);st.setProperty('--play-ink',lum(s.play)>.18?'#101a00':'#fff');
  r.dataset.base=s.base==='navy'?'navy':'black';
  /* glass = translucent surface + backdrop blur + edge/highlight. Off restores solid surfaces. The OS "reduce transparency" request wins over the setting. */
  const rt=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-transparency: reduce)').matches;
  const g=!!s.glass&&!rt;
  const low=(navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2);
  const nobf=!(window.CSS&&CSS.supports&&(CSS.supports('backdrop-filter','blur(1px)')||CSS.supports('-webkit-backdrop-filter','blur(1px)')));
  r.classList.toggle('glass',g);r.classList.toggle('lowfx',!!low);r.classList.toggle('nobf',nobf);r.classList.toggle('rtrans',rt&&!!s.glass);
  st.setProperty('--blur',(g?Math.min(s.blur,low?12:40):0)+'px');
  st.setProperty('--card-a',g?((nobf?Math.max(s.alpha,90):s.alpha)/100).toFixed(2):'1');
  st.setProperty('--edge',g?((s.gedge==null?60:s.gedge)/100).toFixed(2):'0');
  st.setProperty('--r',s.radius+'px');
  const w=WALLPAPERS.find(x=>x.id===s.wp)||WALLPAPERS[0];
  st.setProperty('--wa',w.wa);st.setProperty('--wb',w.wb);
  st.setProperty('--wa-o',s.glow?w.wao:0);st.setProperty('--wb-o',s.glow?w.wbo:0);
  const t=S.q.list.length?cur():null;let tint=hexRgb(s.accent);
  if(t&&!hasTags(t))tint=hexRgb(PAL[AL[t.al].c][1]);
  st.setProperty('--tint',tint.join(','));st.setProperty('--tint-o',s.tint?(s.theme==='light'?.22:.34):0);
  const app=$('#app');if(app)app.classList.toggle('grain',!!s.grain);
  r.classList.toggle('rm',!!s.reduceMotion);r.classList.toggle('compact',s.density==='compact');r.classList.toggle('calm',s.motion==='calm');
  if(typeof Engine!=='undefined'){Engine.applyAudio();Persist.soon()}
}
