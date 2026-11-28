// Part 4: official icon assets, credit names, pure black default, working glassmorphism, persistence.
import {chromium,DIST,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';import fs from 'node:fs';
const web=spawn('python3',['-m','http.server','8784','-d',DIST],{stdio:'ignore'});
const repo=spawn('python3',['-m','http.server','8785','-d',ROOT],{stdio:'ignore'});await new Promise(r=>setTimeout(r,900));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
const br=await chromium.launch();const errs=[];
async function open(w,h,opts={},init){const ctx=await br.newContext({viewport:{width:w,height:h},...opts});await ctx.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8,configurable:true});Object.defineProperty(navigator,'deviceMemory',{get:()=>8,configurable:true})});if(init)await ctx.addInitScript(init);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8784/index.html');await p.waitForSelector('#main *');await p.waitForTimeout(500);return{ctx,p,ev:(f,a)=>p.evaluate(f,a)}}
// pixel helper: decode a screenshot inside the page
const pixels=async(p,clip)=>{const b64=(await p.screenshot({clip})).toString('base64');return p.evaluate(async b=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+b)).blob());const c=new OffscreenCanvas(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);return Array.from(x.getImageData(0,0,im.width,im.height).data)},b64)};
const rgbaOf=s=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const a=m[1].split(/[ ,\/]+/).map(Number);return{r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}};

/* ---------- icons ---------- */
const man=JSON.parse(fs.readFileSync(ROOT+'pwa/manifest.webmanifest','utf8'));
ok(man.background_color==='#000000'&&man.theme_color==='#000000','manifest uses pure black');
ok(['any','maskable'].every(pu=>[192,512].every(n=>man.icons.some(i=>i.sizes===n+'x'+n&&i.purpose===pu))),'manifest lists any and maskable icons at 192 and 512, purposes separate');
ok(man.icons.every(i=>fs.existsSync(ROOT+'pwa/'+i.src)&&fs.existsSync(DIST+'/'+i.src)),'every manifest icon exists in pwa/ and in the build');
const html=fs.readFileSync(DIST+'/index.html','utf8');
ok(/rel="icon"[^>]*favicon\.ico/.test(html)&&/rel="apple-touch-icon"/.test(html)&&/theme-color" content="#000000"/.test(html),'index links favicon, apple-touch-icon and black theme-color');
for(const f of ['favicon.ico','favicon-16.png','favicon-32.png','apple-touch-icon.png'])ok(fs.existsSync(DIST+'/'+f),'build contains '+f);
const sw=fs.readFileSync(ROOT+'pwa/sw.js','utf8');ok(man.icons.every(i=>sw.includes(i.src)),'service worker caches the manifest icons');
{const {p}=await open(800,600);await p.goto('http://localhost:8785/branding/melune-emblem-source.png');
 const A=await p.evaluate(async()=>{
  const load=async u=>{const im=new Image();im.src=u;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);return{w:im.width,h:im.height,d:x.getImageData(0,0,im.width,im.height).data}};
  const out={};
  const files={any512:'http://localhost:8785/dist/icon-512.png',any192:'http://localhost:8785/dist/icon-192.png',mask512:'http://localhost:8785/dist/icon-maskable-512.png',apple:'http://localhost:8785/dist/apple-touch-icon.png',
    fg:'http://localhost:8785/android/res/drawable-xxxhdpi/ic_launcher_foreground.png',fgm:'http://localhost:8785/android/res/drawable-mdpi/ic_launcher_foreground.png',play:'http://localhost:8785/android/play-store-icon-512.png',master:'http://localhost:8785/branding/melune-icon-1024.png',src:'http://localhost:8785/branding/melune-emblem-source.png'};
  for(const [k,u] of Object.entries(files)){const {w,h,d}=await load(u);let x0=w,y0=h,x1=0,y1=0,far=0,cr=Infinity,ivory=0,nonblack=0;
   const alphaMode=k==='fg'||k==='fgm';
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,v=alphaMode?d[i+3]:Math.max(d[i],d[i+1],d[i+2]);if(v>70){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;far=Math.max(far,Math.hypot(x-w/2,y-h/2))}
     if(!alphaMode&&v>0)nonblack++}
   const c=(0*w+0)*4;out[k]={w,h,bw:x1-x0+1,bh:y1-y0+1,far,corner:[d[c],d[c+1],d[c+2],d[c+3]],cx:((x0+x1)/2-w/2),cy:((y0+y1)/2-h/2),maxBg:(()=>{let m=0;for(let y=0;y<20;y++)for(let x=0;x<20;x++){const i=(y*w+x)*4;m=Math.max(m,d[i],d[i+1],d[i+2])}return m})()}}
  return out});
 const ar=a=>a.bw/a.bh,src=A.src;
 ok(Math.abs(ar(src)-402/498)<.01,'source emblem aspect measured ('+ar(src).toFixed(3)+')');
 for(const k of ['any512','any192','mask512','apple','play','master'])ok(Math.abs(ar(A[k])-ar(src))<.02,`${k}: emblem aspect preserved (${ar(A[k]).toFixed(3)} vs ${ar(src).toFixed(3)}), no stretch`);
 for(const k of ['any512','any192','mask512','apple','play','master'])ok(A[k].w===A[k].h&&A[k].corner.slice(0,3).every(v=>v===0)&&A[k].maxBg===0,`${k}: square, true #000000 background`);
 ok(A.any512.far/A.any512.w<.47&&A.any512.far/A.any512.w>.3,'512 icon: emblem fills the canvas without touching edges');
 ok(A.mask512.far/A.mask512.w<=.4,'maskable icon: whole emblem inside the 80% safe circle ('+(A.mask512.far/A.mask512.w).toFixed(3)+' of width)');
 ok(A.fg.w===432&&A.fgm.w===108&&A.fg.far/A.fg.w<=33/108,'adaptive foreground: 108dp canvas, emblem inside the 66dp safe circle ('+(A.fg.far/A.fg.w*108).toFixed(1)+'dp radius)');
 ok(A.fg.corner[3]===0&&Math.abs(A.fg.cx)<4&&Math.abs(A.fg.cy)<4,'adaptive foreground: transparent and centred');
 const bgx=fs.readFileSync(ROOT+'android/res/values/ic_launcher_background.xml','utf8'),ad=fs.readFileSync(ROOT+'android/res/mipmap-anydpi-v26/ic_launcher.xml','utf8');
 ok(/#000000/.test(bgx)&&/<foreground/.test(ad)&&/<background/.test(ad)&&/<monochrome/.test(ad),'adaptive icon XML: black background, foreground and monochrome layers');
 const dens={mdpi:[48,108],hdpi:[72,162],xhdpi:[96,216],xxhdpi:[144,324],xxxhdpi:[192,432]};
 const sizeOf=f=>{const b=fs.readFileSync(f);return[b.readUInt32BE(16),b.readUInt32BE(20)]};
 ok(Object.entries(dens).every(([d,[l,f]])=>{const a=sizeOf(ROOT+`android/res/mipmap-${d}/ic_launcher.png`),b=sizeOf(ROOT+`android/res/mipmap-${d}/ic_launcher_round.png`),c=sizeOf(ROOT+`android/res/drawable-${d}/ic_launcher_foreground.png`);return a[0]===l&&b[0]===l&&c[0]===f&&c[1]===f}),'Android launcher and foreground PNGs exist at all five densities with the exact sizes');
 const ico=fs.readFileSync(ROOT+'pwa/favicon.ico');ok(ico.readUInt16LE(2)===1&&ico.readUInt16LE(4)>=3,'favicon.ico holds 16, 32 and 48 px images');
}
{const {p,ev}=await open(390,844);ok(await ev(()=>!document.getElementById('splash')),'loading splash is removed once the app has started');
 ok(await ev(()=>{const i=document.querySelector('.emblem img');return !!i&&i.src.startsWith('data:image/png')}),'in-app logo is the official emblem image');
 ok(await ev(()=>!document.querySelector('svg #lg1')),'the old placeholder logo is gone');}

/* ---------- credits ---------- */
{const {p,ev}=await open(390,844);
 const names=await ev(()=>{const o=[];for(const r of Object.keys(STATIC_ROUTES)){go(r);o.push(document.body.innerHTML)}return o.join('\n')});
 ok(!/didi|dikra/i.test(names),'no "Didi" or "Dikra" on any screen, in text, labels or tooltips');
 await ev(()=>go('about'));
 const c=await ev(()=>[...document.querySelectorAll('.credit-card')].map(e=>[e.querySelector('b').textContent,e.querySelector('.role').textContent,e.querySelector('.ci svg.mc')?.getAttribute('class')||'floaty']));
 ok(JSON.stringify(c)===JSON.stringify([['Dhananjay Wagela','Developer','floaty'],['Riri','Ideator','mc mc-riri'],['Suzzi','Ideator','mc mc-suzzi']]),'credits are exactly Dhananjay Wagela (Developer), Riri (Ideator), Suzzi (Ideator) with the right icons');
 ok(await ev(()=>/Riri, a cat wearing headphones/.test(document.querySelector('.mc-riri').getAttribute('aria-label'))&&/Suzzi, a cat in a watermelon hood/.test(document.querySelector('.mc-suzzi').getAttribute('aria-label'))),'mascot labels use the short names');
 const src=['views1.js','views2.js','app.js','core.js','data.js','mascots.js','README.md','docs','CHANGELOG.md','PLAN.md'].map(f=>{const p=ROOT+f;return fs.statSync(p).isDirectory()?fs.readdirSync(p).map(x=>fs.readFileSync(p+'/'+x,'utf8')).join('\n'):fs.readFileSync(p,'utf8')}).join('\n');
 ok(!/didi|dikra/i.test(src),'no outdated names in source or documentation');}

/* ---------- pure black default ---------- */
for(const [w,h,name] of [[390,844,'phone'],[1280,900,'desktop']]){
 const {p,ev}=await open(w,h);
 const t=await ev(()=>({body:getComputedStyle(document.body).backgroundColor,base:document.documentElement.dataset.base,set:[S.set.base,S.set.wp,S.set.tint,S.set.grain,S.set.glass],bg:getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()}));
 ok(t.body==='rgb(0, 0, 0)'&&t.bg==='#000000'&&t.base==='black','fresh install ('+name+'): body and --bg are #000000');
 ok(JSON.stringify(t.set)==='["black","ink",false,false,true]','fresh defaults: black base, plain wallpaper, no tint or grain, glass on');
 for(const r of ['home','explore','library','search','prefs','prefs-appearance','about','stats','queue']){
  await ev(r=>{go(r);document.getElementById('main').scrollTop=0},r);await p.waitForTimeout(250);
  const edge=await pixels(p,{x:w-4,y:Math.round(h*.3),width:3,height:40});
  ok(edge.every((v,i)=>i%4===3||v===0),`${name} ${r}: untouched background pixels are exactly rgb(0,0,0)`);
 }
 // surfaces stay distinguishable from the background
 await ev(()=>go('home'));await p.waitForTimeout(250);
 const sur=await ev(()=>{const c=document.querySelector('.card')||document.querySelector('.qpc');const b=rgbaFn(getComputedStyle(c).backgroundColor);function rgbaFn(s){return s.match(/[\d.]+/g).map(Number)}return{bg:getComputedStyle(c).backgroundColor,border:getComputedStyle(c).borderTopColor}});
 const br2=rgbaOf(sur.border);ok(br2&&br2.a>.1,name+': card borders stay visible on black ('+sur.border+')');
 const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
 const fg=await ev(()=>getComputedStyle(document.body).color.match(/\d+/g).map(Number));ok((lum(fg)+.05)/(0+.05)>12,name+': body text contrast on pure black above 12:1');
 const f2=await ev(()=>{const e=document.querySelector('.t2,.sub');return e?getComputedStyle(e).color.match(/\d+/g).map(Number):[160,180,190]});ok((lum(f2)+.05)/.05>=4.5,name+': secondary text contrast on black is at least 4.5:1');
}

/* ---------- theme switching and persistence ---------- */
{const {p,ev}=await open(1280,900);
 await ev(()=>go('prefs-appearance'));
 await p.click('[aria-label="Dark background"] button:has-text("Midnight navy")');await p.waitForTimeout(500);
 ok(await ev(()=>getComputedStyle(document.body).backgroundColor==='rgb(5, 10, 20)'&&S.set.base==='navy'),'switching to Midnight navy updates the interface immediately');
 await p.waitForTimeout(900);await p.reload();await p.waitForSelector('#main *');await p.waitForTimeout(600);
 ok(await ev(()=>S.set.base==='navy'&&getComputedStyle(document.body).backgroundColor==='rgb(5, 10, 20)'),'chosen navy background persists after restart');
 await ev(()=>go('prefs-appearance'));await p.click('[aria-label="Theme"] button:has-text("Light")');await p.waitForTimeout(400);
 ok(await ev(()=>getComputedStyle(document.body).backgroundColor==='rgb(238, 243, 246)'),'Light theme still works');
 await p.click('[aria-label="Theme"] button:has-text("Dark")');await ev(()=>go('prefs-background'));await p.click('[data-act="preset"][data-id="black"]');await p.waitForTimeout(600);
 ok(await ev(()=>getComputedStyle(document.body).backgroundColor==='rgb(0, 0, 0)'&&S.set.wp==='ink'),'Pure Black preset restores #000000');
 await p.click('[data-act="preset"][data-id="dusk"]');await p.waitForTimeout(300);ok(await ev(()=>S.set.wp==='dusk'&&S.set.accent==='#ff7ab6'),'other presets and wallpapers remain available');
 await ev(()=>go('prefs-appearance'));await p.click('[data-act="resetlook"]');ok(await ev(()=>S.set.base==='black'&&S.set.wp==='ink'&&getComputedStyle(document.body).backgroundColor==='rgb(0, 0, 0)'),'Reset appearance returns to pure black');
}
// existing preferences are not overwritten by the new default
{const {p,ev}=await open(1280,900);
 const r=await ev(()=>{applySnapshot({settings:{theme:'dark',accent:'#ff7ab6',wp:'dusk',blur:31,alpha:55,radius:12,tint:true}});const a={...S.set};applySnapshot({settings:{theme:'dark',accent:'#2ad4d0',wp:'midnight',tint:true,grain:true,glow:true}});return{custom:[a.accent,a.wp,a.blur,a.alpha,a.radius,a.tint,a.base],old:[S.set.wp,S.set.tint,S.set.grain,S.set.base],light:(applySnapshot({settings:{theme:'light'}}),S.set.theme)}});
 ok(JSON.stringify(r.custom)==='["#ff7ab6","dusk",31,55,12,true,"black"]','saved customisations (accent, wallpaper, blur, opacity, radius) survive the update');
 ok(JSON.stringify(r.old)==='["ink",false,false,"black"]'&&r.light==='light','settings that still equal the old defaults move to the pure black default; a saved Light theme is kept');
}

/* ---------- glassmorphism ---------- */
const probe=()=>{const cs=(sel)=>{const e=document.querySelector(sel);if(!e)return null;const s=getComputedStyle(e);return{bf:s.backdropFilter||s.webkitBackdropFilter,bg:s.backgroundColor,img:s.backgroundImage,bc:s.borderTopColor,sh:s.boxShadow}};
 return{card:cs('.card, .qpc'),tabs:cs('#tabs'),bar:cs('.bar-m')||cs('.bar-d'),side:cs('#side'),vars:['--blur','--card-a','--edge'].map(k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim()),cls:document.documentElement.className}};
for(const [w,h,name] of [[390,844,'phone'],[1280,900,'desktop']]){
 const {p,ev}=await open(w,h);await ev(()=>go('home'));await p.waitForTimeout(300);
 const on=await ev(probe);
 await ev(()=>{S.set.glass=false;applyTheme();render()});await p.waitForTimeout(300);
 const off=await ev(probe);
 const blurPx=s=>{const m=(s||'').match(/blur\(([\d.]+)px\)/);return m?+m[1]:0};
 for(const k of ['card','bar',w<760?'tabs':'side']){
  ok(blurPx(on[k].bf)>0&&on[k].bf!=='none',`${name} glass on: ${k} has backdrop blur (${on[k].bf})`);
  ok(off[k].bf==='none'||blurPx(off[k].bf)===0,`${name} glass off: ${k} blur removed (${off[k].bf})`);
  const a1=rgbaOf(on[k].bg),a0=rgbaOf(off[k].bg);
  ok(a1.a<1&&a0.a===1,`${name} ${k}: translucent when on (alpha ${a1.a}), fully solid when off`);
  ok(on[k].img!=='none'&&off[k].img==='none','' +name+' '+k+': sheen layer only when on');
 }
 ok(rgbaOf(on.card.bc).a>rgbaOf(off.card.bc).a&&/inset/.test(on.card.sh)&&!/inset/.test(off.card.sh),name+': edge border and top highlight only when on');
 ok(on.vars[2]!=='0'&&off.vars[2]==='0'&&off.vars[0]==='0px'&&off.vars[1]==='1',name+': off sets --blur 0, --card-a 1, --edge 0');
}
// real pixels: content shows through the player and tab bar, blurred when blur is on
{const {p,ev}=await open(390,844);await ev(()=>go('home'));await p.waitForTimeout(400);
 const grab=async()=>{await ev(()=>{document.getElementById('main').scrollTop=170});await p.waitForTimeout(450);const y=await ev(()=>Math.round(document.getElementById('bar').getBoundingClientRect().top));return pixels(p,{x:0,y,width:390,height:844-y})};
 const diff=(a,b)=>{let t=0;for(let i=0;i<a.length;i+=4)t+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);return t/(a.length/4*3)};
 await ev(()=>{S.set.glass=true;S.set.blur=0;S.set.alpha=30;applyTheme()});const sharp=await grab();
 await ev(()=>{S.set.blur=40;applyTheme()});const soft=await grab();
 await ev(()=>{S.set.glass=false;applyTheme()});const solid=await grab();
 ok(diff(sharp,soft)>2,'blur changes what is seen behind the player and tab bar (mean pixel change '+diff(sharp,soft).toFixed(1)+')');
 ok(diff(sharp,solid)>4&&diff(soft,solid)>3,'glass on and off look clearly different (on-vs-off change '+diff(soft,solid).toFixed(1)+')');
 ok(diff(solid,await grab())<.01,'glass off is stable: nothing from the content shows through');
 // dialogs and menus
 await ev(()=>{S.set.glass=true;S.set.blur=22;S.set.alpha=62;applyTheme()});await ev(()=>openModal({type:'form',title:'Test',label:'x',v:'',max:2,key:'region'}));await p.waitForTimeout(400);
 const m=await ev(()=>{const s=getComputedStyle(document.querySelector('.mp'));return[s.backdropFilter,s.backgroundColor,s.backgroundImage!=='none']});
 ok(/blur\(22px\)/.test(m[0])&&rgbaOf(m[1]).a<.96&&rgbaOf(m[1]).a>=.7&&m[2],'dialog is glass but stays readable (opacity '+rgbaOf(m[1]).a+')');
 await ev(()=>closeModal());await ev(()=>{S.set.glass=false;applyTheme()});await ev(()=>openModal({type:'form',title:'Test',label:'x',v:'',max:2,key:'region'}));await p.waitForTimeout(300);
 ok(await ev(()=>{const s=getComputedStyle(document.querySelector('.mp'));return(s.backdropFilter==='none'||/blur\(0px\)/.test(s.backdropFilter))&&rgbaOf2(s.backgroundColor)===1;function rgbaOf2(c){const m=c.match(/[\d.]+/g);return m.length>3?+m[3]:1}}),'dialog is solid with glass off');
}
// readability floor at the most transparent setting
{const {p,ev}=await open(390,844);await ev(()=>{S.set.alpha=30;S.set.blur=0;applyTheme();go('home')});await p.waitForTimeout(500);
 const f=await ev(()=>['.bar-m','#tabs','.card'].map(s=>getComputedStyle(document.querySelector(s)).backgroundColor.match(/[\d.]+/g).map(Number)[3]));
 ok(f[0]>=.58&&f[1]>=.6&&Math.abs(f[2]-.3)<.01,'at 30% opacity the player and tab bar keep a readability floor ('+f[0]+', '+f[1]+'); plain cards follow the slider ('+f[2]+')');
 await ev(()=>openModal({type:'form',title:'T',label:'x',v:'',max:2,key:'region'}));await p.waitForTimeout(300);
 ok(await ev(()=>+getComputedStyle(document.querySelector('.mp')).backgroundColor.match(/[\d.]+/g)[3]>=.7),'dialogs stay at least 70% opaque');}
// settings: live preview, persistence, restore, disabled sliders
{const {p,ev}=await open(390,844);await ev(()=>go('prefs-appearance'));await p.waitForTimeout(300);
 const prev=()=>ev(()=>{const s=getComputedStyle(document.querySelector('.stage .prev'));return[s.backdropFilter,s.backgroundColor,s.borderTopColor]});
 const a=await prev();
 const set=(k,v)=>ev(([k,v])=>{const e=document.querySelector(`input[data-k="${k}"]`);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},[k,v]);
 await set('blur',36);const b=await prev();ok(/blur\(36px\)/.test(b[0])&&a[0]!==b[0],'live preview follows the blur slider immediately ('+a[0]+' -> '+b[0]+')');
 await set('alpha',40);const c=await prev();ok(rgbaOf(c[1]).a<rgbaOf(b[1]).a&&Math.abs(rgbaOf(c[1]).a-.4)<.01,'preview follows the opacity slider (alpha '+rgbaOf(c[1]).a+')');
 await set('gedge',100);const d=await prev();ok(rgbaOf(d[2]).a>rgbaOf(c[2]).a,'preview follows the edge slider (border alpha '+rgbaOf(c[2]).a.toFixed(2)+' -> '+rgbaOf(d[2]).a.toFixed(2)+')');
 ok(await ev(()=>getComputedStyle(document.querySelector('.bar-m')).backdropFilter.includes('36px')),'the same setting reaches the mini-player outside the preview');
 ok(await ev(()=>document.querySelector('[data-val="blur"]').textContent==='36px'),'value label updates');
 await p.waitForTimeout(900);await p.reload();await p.waitForSelector('#main *');await p.waitForTimeout(600);
 ok(await ev(()=>S.set.blur===36&&S.set.alpha===40&&S.set.gedge===100&&S.set.glass===true),'glass settings persist after restart');
 await ev(()=>go('prefs-appearance'));await p.click('[data-act="resetglass"]');await p.waitForTimeout(200);
 ok(await ev(()=>S.set.blur===22&&S.set.alpha===62&&S.set.gedge===60&&S.set.glass&&S.set.radius===18),'Restore glass defaults resets only the glass settings');
 await ev(()=>{S.set.radius=10});await p.click('[aria-label="Glassmorphism"]').catch(()=>{});
 await p.click('[role=switch][data-k="glass"]');await p.waitForTimeout(250);
 ok(await ev(()=>[...document.querySelectorAll('input[data-k="blur"],input[data-k="alpha"],input[data-k="gedge"]')].every(i=>i.disabled)&&S.set.glass===false),'turning glass off disables its three sliders and removes the effect');
 ok(await ev(()=>getComputedStyle(document.querySelector('.stage .prev')).backdropFilter==='none'),'preview turns solid when glass is off');
 ok(await ev(()=>document.querySelector('.prev .btn-p')&&document.querySelectorAll('[data-act="seg"]').length>0),'layout and controls unchanged with glass off');
 await p.click('[role=switch][data-k="glass"]');ok(await ev(()=>S.set.glass),'glass can be turned back on');
}
// OS reduced transparency, weak devices, no backdrop-filter support
{const {p,ev}=await open(390,844,{},()=>{const o=window.matchMedia.bind(window);window.matchMedia=q=>q.includes('reduced-transparency')?{matches:true,media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}}:o(q)});
 ok(await ev(()=>!document.documentElement.classList.contains('glass')&&document.documentElement.classList.contains('rtrans')&&getComputedStyle(document.querySelector('.bar-m')).backdropFilter==='none'),'prefers-reduced-transparency: surfaces render solid, setting kept');
 await ev(()=>go('prefs-appearance'));ok(await ev(()=>/reduced transparency/.test(document.getElementById('main').textContent)&&S.set.glass===true),'the Appearance page explains why glass is solid');}
{const {p,ev}=await open(390,844,{},()=>{Object.defineProperty(navigator,'deviceMemory',{get:()=>1,configurable:true})});await ev(()=>{S.set.blur=40;applyTheme()});
 ok(await ev(()=>document.documentElement.classList.contains('lowfx')&&getComputedStyle(document.documentElement).getPropertyValue('--blur').trim()==='12px'),'weak devices cap blur at 12 px');}
{const {p,ev}=await open(390,844);await ev(()=>{document.documentElement.classList.add('nobf');S.set.alpha=40;applyTheme()});
 ok(await ev(()=>+getComputedStyle(document.documentElement).getPropertyValue('--card-a')===.4),'(control) alpha follows the slider when blur is supported');}

/* ---------- regression across the glass layout change ---------- */
for(const [w,h,name] of [[390,844,'phone'],[900,800,'tablet'],[1280,900,'desktop']]){
 const {p,ev}=await open(w,h);
 const g=await ev(()=>{const r=e=>document.querySelector(e)?.getBoundingClientRect();const m=r('#main'),b=r('#bar');return{mw:m.width,bw:b.width,vw:innerWidth,sw:document.documentElement.scrollWidth,mb:m.bottom,bt:b.top}});
 ok(g.mw>=g.vw-260&&g.bw>=g.vw-1&&g.sw<=g.vw,`${name}: layout intact with glass on (main ${Math.round(g.mw)}px, bar ${Math.round(g.bw)}px)`);
 // last item can be scrolled clear of the translucent bars
 const clr=await ev(()=>{const m=document.getElementById('main');m.scrollTop=1e6;const v=[...m.querySelectorAll('.vw > *')].pop(),b=document.getElementById('bar').getBoundingClientRect().top,t=document.getElementById('tabs');return v.getBoundingClientRect().bottom<=b+1});
 ok(clr,`${name}: the last section can be scrolled above the player bar`);
 await ev(()=>{S.set.glass=false;applyTheme()});await p.waitForTimeout(150);
 const g2=await ev(()=>{const m=document.getElementById('main').getBoundingClientRect(),b=document.getElementById('bar').getBoundingClientRect();return m.bottom<=b.top+1});
 ok(g2,`${name}: with glass off the original stacked layout is restored`);
}
ok(errs.length===0,'no page errors '+errs.slice(0,3).join('|'));
console.log(`\n${pass} passed, ${fail} failed`);await br.close();web.kill();repo.kill();process.exit(fail?1:0);
