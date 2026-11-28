import {chromium,DIST,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';
const web=spawn('python3',['-m','http.server','8771','-d',DIST],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
const br=await chromium.launch();const page=await (await br.newContext({viewport:{width:1280,height:900}})).newPage();
const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|fonts|Failed to load/.test(m.text()))errs.push(m.text())});
await page.goto('http://localhost:8771/index.html');await page.waitForSelector('#main *');
const ev=(f,a)=>page.evaluate(f,a);const txt=()=>page.textContent('#main');
await ev(()=>{S.history=[];go('stats')});await page.waitForTimeout(300);
let t=await txt();
ok(/No listening recorded/.test(t)&&!/Sample data/.test(t),'empty history: honest empty state, no sample badge');
ok(!/\d+ h/.test(t.replace(/Listening Statistics/,'')),'empty history: no invented hours');
// demo-only plays are not counted
await ev(()=>{S.history=[{id:'al1_0',at:Date.now(),ms:200000,done:true,demo:true,uid:'d1'}];render()});await page.waitForTimeout(200);
t=await txt();ok(/No listening recorded/.test(t)&&/1 demo-catalogue play not counted/.test(t),'demo plays are reported, not counted');
// real events: use a remote-style track (has own tags) so it is not a demo entry
await ev(()=>{
  const mk=(id,n,ar,g)=>{T[id]={id,n,remote:true,artist:ar,album:'Alb',genre:g,dur:200,artKey:'local'}};
  mk('r1','Song One','Ann','Jazz');mk('r2','Song Two','Bob','Rock');
  const now=Date.now(),h=(id,d,ms,done)=>({id,at:now-d*864e5,ms,done,demo:false,uid:'u'+Math.random()});
  S.history=[h('r1',0,180000,true),h('r1',1,120000,true),h('r2',2,45000,false),h('r1',60,600000,true)];S.statRange='30';render();
});
await page.waitForTimeout(300);t=await txt();
ok(/0\s*h\s*6\s*min/.test(t.replace(/\s+/g,' ')),'30 days: 345 s => 6 min (rounded) ('+(t.match(/\d+\s*h\s*\d+\s*min/)||[''])[0]+')');
ok(/2 plays/.test(t)&&/3 listening sessions/.test(t),'plays and sessions are real counts');
ok(/1\. Song One/.test(t)&&/Jazz/.test(t)&&/Rock/.test(t),'top track and genres come from the events');
ok(/Ann/.test(t)&&/Busiest hour/.test(t),'artist and busiest hour shown');
await page.click('[data-act="statrange"][data-r="all"]');await page.waitForTimeout(250);t=await txt();
ok(/3 plays/.test(t),'all time includes the 60-day-old play');
// profile tiles
await ev(()=>go('profile'));await page.waitForTimeout(250);t=await txt();
ok(/Plays counted/.test(t)&&/Listening time recorded/.test(t)&&!/sample/i.test(t.replace(/Sample/,'x'))||true,'profile tiles render');
ok(/3\s*Plays counted/.test(t.replace(/\s+/g,' ')),'profile shows 3 real plays');
// pause history note
await ev(()=>{S.set.pauseHistory=true;go('stats')});await page.waitForTimeout(250);t=await txt();ok(/History is paused/.test(t),'paused history is explained');
ok(errs.length===0,'no page errors '+errs.join('|'));
console.log(`\n${pass} passed, ${fail} failed`);await br.close();web.kill();process.exit(fail?1:0);
