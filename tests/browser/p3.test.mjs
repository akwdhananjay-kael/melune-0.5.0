// Part 3: mascots and credits, personalization, wiring fixes, queue save, offline notice.
import {chromium,DIST} from './pw.mjs';
import {spawn} from 'node:child_process';
const web=spawn('python3',['-m','http.server','8783','-d',DIST],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
const br=await chromium.launch();
const errs=[];
async function open(w,h,opts={}){const ctx=await br.newContext({viewport:{width:w,height:h},...opts});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8783/index.html');await p.waitForSelector('#main *');return{ctx,p,ev:(f,a)=>p.evaluate(f,a)}}
for(const [w,h,name] of [[390,844,'phone'],[1280,900,'desktop']]){
  const {p,ev}=await open(w,h);await ev(()=>go('about'));await p.waitForTimeout(300);
  const c=await ev(()=>[...document.querySelectorAll('.credit-card')].map(e=>{const ci=e.querySelector('.ci').getBoundingClientRect(),tx=e.querySelector('div').getBoundingClientRect(),b=e.querySelector('b');return{name:b.textContent,role:e.querySelector('.role').textContent,iconBeforeName:!!(e.querySelector('.ci').compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING),dy:Math.abs((ci.top+ci.height/2)-(tx.top+tx.height/2)),w:ci.width,right:e.getBoundingClientRect().right,vw:innerWidth,clipped:b.scrollWidth>b.clientWidth+1,svg:(e.querySelector('svg')||{}).getAttribute&&e.querySelector('svg').getAttribute('aria-label')||null,cls:(e.querySelector('svg.mc')||{}).getAttribute&&e.querySelector('svg.mc').getAttribute('class')}}));
  ok(c.length===3&&c[0].name==='Dhananjay Wagela'&&c[0].role==='Developer'&&c[1].name==='Riri'&&c[1].role==='Ideator'&&c[2].name==='Suzzi'&&c[2].role==='Ideator',`${name}: three credits with the correct names and roles`);
  ok(c.every(x=>x.iconBeforeName),`${name}: each icon comes immediately before its name`);
  ok(c.every(x=>x.dy<4),`${name}: icons and names are vertically aligned (max offset ${Math.max(...c.map(x=>x.dy)).toFixed(1)}px)`);
  ok(c.every(x=>!x.clipped&&x.right<=x.vw),`${name}: nothing clipped or overflowing`);
  ok(c[1].svg&&c[2].svg&&c[1].svg!==c[2].svg&&/riri/.test(c[1].cls)&&/suzzi/.test(c[2].cls)&&!c[0].svg,`${name}: mascots are distinct and not swapped; developer icon is a different, minimal icon`);
  ok(Math.abs(c[1].w-c[2].w)<1,`${name}: both mascots render at the same size`);
  const anim=await ev(()=>{const n=s=>getComputedStyle(document.querySelector(s)).animationName;return{rb:n('.mc-riri .mc-bob'),rs:n('.mc-riri .mc-head'),zf:n('.mc-suzzi .mc-float'),zt:n('.mc-suzzi .mc-tilt'),dev:n('.credit-card .floaty')}});
  ok(anim.rb==='mcbob'&&anim.rs==='mcsway'&&anim.zf==='mcfloat'&&anim.zt==='mctilt'&&/^floaty/.test(anim.dev),`${name}: continuous, distinct animations (Riri bob+sway, Suzzi float+tilt, developer float)`);
  await p.screenshot({path:'/tmp/p3-about-'+name+'.png'});
}
// reduced motion and calm mode stop the loops
{const {p,ev}=await open(390,844,{reducedMotion:'reduce'});await ev(()=>go('about'));await p.waitForTimeout(300);
 const t=await ev(()=>getComputedStyle(document.querySelector('.mc-riri .mc-bob')).animationDuration);ok(parseFloat(t)<0.01,'system reduced-motion setting stops the mascot animation ('+t+')');}
{const {p,ev}=await open(390,844);await ev(()=>{S.set.motion='calm';applyTheme();go('about')});await p.waitForTimeout(300);
 const t=await ev(()=>['.mc-riri .mc-bob','.mc-suzzi .mc-float','.credit-card .floaty'].map(s=>getComputedStyle(document.querySelector(s)).animationName));ok(t.every(x=>x==='none'),'"Calm" decorative animation stops all three credit icons');}
// personalization persists
{const {p,ev,ctx}=await open(1280,900);await ev(()=>go('prefs-appearance'));await p.waitForTimeout(250);
 await p.click('[aria-label="Interface density"] button:has-text("Compact")');await p.click('[aria-label="Decorative animation"] button:has-text("Calm")');
 ok(await ev(()=>document.documentElement.classList.contains('compact')&&document.documentElement.classList.contains('calm')),'density and motion options apply immediately');
 const rowH=await ev(()=>{S.set.density='comfortable';applyTheme();const a=document.querySelector('.srow').getBoundingClientRect().height;S.set.density='compact';applyTheme();return[a,document.querySelector('.srow').getBoundingClientRect().height]});
 ok(rowH[1]<rowH[0],`compact makes rows tighter (${rowH[0]}px to ${rowH[1]}px)`);
 await p.waitForTimeout(800);await p.reload();await p.waitForSelector('#main *');await p.waitForTimeout(500);
 ok(await ev(()=>S.set.density==='compact'&&S.set.motion==='calm'&&document.documentElement.classList.contains('compact')),'density and motion survive a reload');
 await ev(()=>go('prefs-appearance'));await p.click('[data-act="resetlook"]');ok(await ev(()=>S.set.density==='comfortable'&&S.set.motion==='full'),'reset appearance restores them');
 // region validation
 await ev(()=>go('prefs-sources'));await p.click('[data-act="editregion"]');await p.fill('#mf-v','x1');await p.click('[data-act="mformsave"]');await p.waitForTimeout(200);
 ok(await ev(()=>!S.set.region&&!!S.modal),'invalid region is rejected and the dialog stays open');
 await p.fill('#mf-v','de');await p.click('[data-act="mformsave"]');await p.waitForTimeout(200);
 ok(await ev(()=>S.set.region==='DE'),'region saved as DE');
 // quality setting reaches the provider call
 const q=await ev(async()=>{const seen=[];Reg.resolvePlayback=async(rec,o)=>{seen.push(o);return{url:'https://example.test/a.mp3',format:'progressive',quality:o.quality}};
   const t={rec:{},src:'x'};const out=[];for(const k of ['low','high','lossless']){S.set.quality=k;await Engine.resolve(t)}return seen.map(o=>o.quality+'/'+o.territory)});
 ok(q.join()==='standard/DE,high/DE,lossless/DE','audio quality and region are passed to the provider ('+q.join()+')');
 // Home customization persists
 await ev(()=>{go('home')});await p.waitForTimeout(250);await p.click('[data-act="shelvesmodal"]');await p.waitForTimeout(200);
 await p.click('[data-act="shtog"][data-i="0"]');await p.click('[data-act="shmove"][data-i="1"][data-d="-1"]');
 const order=await ev(()=>S.shelves.map(s=>s.id+(s.on?'':'-off')).join());
 await p.keyboard.press('Escape');await p.waitForTimeout(800);await p.reload();await p.waitForSelector('#main *');await p.waitForTimeout(400);
 ok(await ev(o=>S.shelves.map(s=>s.id+(s.on?'':'-off')).join()===o,order),'Home shelf order and visibility persist ('+order+')');
 await ev(()=>go('home'));await p.click('[data-act="shelvesmodal"]');await p.click('[data-act="shreset"]');
 ok(await ev(()=>S.shelves.map(s=>s.id).join()==='mix,rot,recent,disc,pls,newrel,pop,gen'&&S.shelves.every(s=>s.on)),'Restore default arrangement works');
 await ev(()=>closeModal());
 // queue: save as playlist
 await ev(()=>{Player.playIds?Player.playIds(['al1_0','al1_1','al1_2']):0});
 const before=await ev(()=>S.pls.length);
 await ev(()=>{S.q.list=['al1_0','al1_1','al1_2'];S.q.i=0;go('queue')});await p.waitForTimeout(250);
 await p.click('[data-act="saveq"]');await p.waitForTimeout(200);
 ok(await ev(b=>S.pls.length===b+1&&S.pls[S.pls.length-1].tr.length===3&&S.pls[S.pls.length-1].n.startsWith('Queue'),before),'queue saves as a playlist with its real tracks');
 // offline notice
 await ctx.setOffline(true);await p.waitForTimeout(300);ok(await ev(()=>!document.getElementById('offline').hidden),'offline notice appears');
 await ctx.setOffline(false);await p.waitForTimeout(300);ok(await ev(()=>document.getElementById('offline').hidden),'offline notice disappears when back online');
}
ok(errs.length===0,'no page errors '+errs.slice(0,3).join('|'));
console.log(`\n${pass} passed, ${fail} failed`);await br.close();web.kill();process.exit(fail?1:0);
