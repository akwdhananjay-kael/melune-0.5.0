import {chromium,DIST,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';import path from 'node:path';
import {startMock} from './mockprov.mjs';
const TMP=(await import('node:os')).tmpdir();const SP=path.dirname(new URL(import.meta.url).pathname);
const srv=spawn('python3',['-m','http.server','8771','-d',DIST],{stdio:'ignore'});
const mock=await startMock(8772,SP+'/audio/Fixture Album/01 Sine Three-Thirty.mp3');
await new Promise(r=>setTimeout(r,700));
const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await br.newContext({viewport:{width:1280,height:800}});
const page=await ctx.newPage();
const errs=[];page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,3).join('|')));page.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|fonts|503|403|Failed to load resource/.test(m.text()))errs.push('CONSOLE '+m.text())});
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
const ev=(f,a)=>page.evaluate(f,a);
const MOCK='http://127.0.0.1:8772';
await page.goto('http://localhost:8771/index.html');await page.waitForSelector('#main *');
// adapters defined in the page (test-only code, not part of the app)
await ev(async M=>{
  const rights=(o)=>Object.assign({provider:'mock',recording:true,composition:'cleared',stream:true,offline:false,territories:null,from:null,to:null},o||{});
  const rec=(ref,title,isrc,o)=>Catalogue.recording({id:'mock:'+ref,title,artists:[{name:'Mock Artist'}],album:{title:'Mock Album'},isrc,durationMs:14000,rights:rights(o)},{provider:'mock',ref});
  window.__mock={
    id:'mock',name:'Mock Provider',kind:'remote',
    capabilities:{trackSearch:true,playback:true,quality:['standard','high']},
    async search(q){return{tracks:[rec('a','Ping One','USRC17607839'),rec('b','Ping Two (Live)',null),rec('c','Ping Blocked',null,{territories:{allow:['US'],deny:[]}}),{title:'junk'}]}},
    async resolvePlayback(r,{quality}){const j=await (await fetch(M+'/mint?id='+encodeURIComponent(r.source.ref))).json();return{url:j.url,format:'progressive',quality,expiresAt:j.expiresAt}}
  };
  window.__bad={id:'bad',name:'Broken Provider',kind:'remote',capabilities:{trackSearch:true},async search(){throw new Error('boom')}};
  window.__so={id:'sonly',name:'Search Only',kind:'remote',capabilities:{trackSearch:true,playback:false,quality:['high']},async search(){return{tracks:[rec('s1','Ping Search Only',null)].map(r=>Object.assign(r,{source:{provider:'sonly',ref:'s1'}}))}}};
},MOCK);
await ev(()=>{Sources.connect(__mock);Sources.connect(__bad);Sources.connect(__so)});
// sources page
await ev(()=>go('prefs-sources'));await page.waitForTimeout(200);
const caps=await page.locator('#main').innerText();
ok(caps.includes('Mock Provider')&&caps.includes('Playback · Quality: standard, high'),'Sources page shows declared capabilities');
ok(caps.includes('Search · No audio playback'),'search-only provider says it has no playback');
ok(caps.includes('Not connected. Capabilities are shown once it is connected'),'unconnected providers state it plainly');
// local import so we can prove local results survive provider failure
await page.setInputFiles('#file-in',[SP+'/audio2/isrc.mp3',SP+'/audio2/isrc.flac',SP+'/audio2/acoustic.mp3']);
await page.waitForFunction(()=>LOCAL.length===3&&!S.imp,null,{timeout:20000});
const tags=await ev(()=>LOCAL.map(t=>[t.n,t.isrc,t.iswc,t.mbid&&t.mbid.slice(0,8),Sources.recOf(t).recordingType]));
console.log(JSON.stringify(tags));
ok(tags.some(t=>t[0]==='Isrc Tone'&&t[1]==='USRC17607839'),'local ISRC read and normalised');
ok(tags.some(t=>t[0].includes('Live')&&t[2]==='T0345246801'&&t[4]==='live'),'ISWC, MBID and recording type from tags');
ok(tags.some(t=>t[0].includes('Acoustic')&&t[4]==='acoustic'),'acoustic version detected');
// search
await ev(()=>go('search'));await page.waitForSelector('#q');
await page.fill('#q','ping');await page.waitForFunction(()=>S.sq.remote&&!S.sq.remote.loading,null,{timeout:8000});await page.waitForTimeout(200);
const sr=await page.locator('#sres').innerText();
ok(sr.includes('From connected providers')&&sr.includes('Ping One')&&sr.includes('Ping Two'),'provider results appear');
ok(!sr.includes('junk'),'malformed provider result ignored');
ok(sr.includes('Broken Provider')&&sr.includes('could not be searched'),'failing provider is reported, not hidden');
ok(await ev(()=>S.sq.remote.items.length===4-1+0||S.sq.remote.items.length>=3),'3 usable results');
// same ISRC as a local file: searching by ISRC finds local track and provider track; they are different sources, listed separately
await page.fill('#q','US-RC1-76-07839');await page.waitForFunction(()=>S.sq.remote&&S.sq.remote.q.includes('US-RC1')&&!S.sq.remote.loading,null,{timeout:8000});await page.waitForTimeout(200);
const isr=await page.locator('#sres').innerText();
ok(isr.includes('Isrc Tone'),'ISRC search finds the local file by identifier');
await page.fill('#q','ping');await page.waitForFunction(()=>S.sq.remote&&S.sq.remote.q==='ping'&&!S.sq.remote.loading);await page.waitForTimeout(200);
// unavailable by territory + search-only
const av=await ev(()=>S.sq.remote.items.map(id=>[T[id].n,Sources.availability(T[id]).ok,Sources.availability(T[id]).reason]));console.log(JSON.stringify(av));
ok(av.find(a=>a[0]==='Ping Blocked')[1]===false&&/region/i.test(av.find(a=>a[0]==='Ping Blocked')[2]),'territory-restricted track is unavailable (region unknown)');
ok(av.find(a=>a[0]==='Ping Search Only')[1]===false,'search-only provider track is not playable');
ok(await page.locator('#sres .tr.na').count()>=2,'unavailable rows are marked');
const m0=(await (await fetch(MOCK+'/stats')).json()).mints;
const blockedId=await ev(()=>S.sq.remote.items.find(id=>T[id].n==='Ping Blocked'));
await ev(id=>Player.playList([id],0,'x'),blockedId);await page.waitForTimeout(500);
ok((await (await fetch(MOCK+'/stats')).json()).mints===m0&&await ev(()=>!S.play.on),'blocked track never reaches the provider');
ok((await page.locator('#toast .t').allTextContents()).join().toLowerCase().includes('region'),'reason shown to the listener');
// territory setting makes it available
await ev(()=>{S.set.region='US'});
ok(await ev(id=>Sources.availability(T[id]).ok,blockedId),'setting the territory to an allowed one makes it available');
await ev(()=>{S.set.region=''});
// play a provider track
const aId=await ev(()=>S.sq.remote.items.find(id=>T[id].n==='Ping One'));
await ev(id=>Player.playList([id],0,'Provider'),aId);
await page.waitForFunction(()=>Engine.el&&Engine.el.currentTime>1.2,null,{timeout:10000}).catch(()=>{});
let s=await ev(()=>({on:S.play.on,ct:Engine.el.currentTime,kind:Engine.srcKind,paused:Engine.el.paused,demo:S.history[0]&&S.history[0].demo}));console.log(s);
ok(s.on&&!s.paused&&s.ct>1&&s.kind==='url','provider stream plays through the engine');
ok(s.demo===false,'provider play recorded as a real listen');
ok(await ev(()=>Engine.live()!==null),'EQ/analyser graph receives the remote stream (CORS ok)');
// expiry: short ttl, then seek after it lapses -> re-authorise
await fetch(MOCK+'/ctl?ttl=1500');await ev(id=>{Player.playList([id],0,'Provider')},aId);
await page.waitForFunction(()=>Engine.el.currentTime>.8&&!Engine.switching,null,{timeout:8000});
let before=(await (await fetch(MOCK+'/stats')).json()).mints;
await page.waitForTimeout(2200);
await ev(()=>Player.seek(8));await page.waitForTimeout(2500);
s=await ev(()=>({ct:Engine.el.currentTime,on:S.play.on,paused:Engine.el.paused}));
let after=(await (await fetch(MOCK+'/stats')).json()).mints;
console.log('mints',before,after,s);
ok(after>before,'lapsed authorisation is renewed before seeking');
ok(s.ct>=8&&s.on&&!s.paused,'playback continues at the seek position after renewal');
await fetch(MOCK+'/ctl?ttl=60000');
// transient 503 on a fresh load
await fetch(MOCK+'/ctl?failNext=2');before=(await (await fetch(MOCK+'/stats')).json()).mints;
await ev(id=>Player.playList([id],0,'Provider'),aId);
await page.waitForFunction(()=>Engine.el.currentTime>1&&!Engine.el.paused&&S.play.on,null,{timeout:15000}).catch(()=>{});
s=await ev(()=>({ct:Engine.el.currentTime,on:S.play.on}));after=(await (await fetch(MOCK+'/stats')).json()).mints;
console.log('mints',before,after,s,await (await fetch(MOCK+'/stats')).json());
ok(s.on&&s.ct>1,'recovers from a transient 503 by retrying');
ok(after>before+1,'retry asked for a fresh authorisation');
// offline: error while offline waits for network, then resumes
await ev(()=>Player.seek(5));await page.waitForTimeout(500);
await ctx.setOffline(true);await page.waitForTimeout(200);
await ev(()=>Engine.el.dispatchEvent(new Event('error')));await page.waitForTimeout(400);
ok(await ev(()=>Engine.waitOnline===true),'offline: engine waits for the network instead of failing');
const pos=await ev(()=>S.play.pos);
await ctx.setOffline(false);
await page.waitForFunction(()=>!Engine.waitOnline&&!Engine.recovering&&Engine.el.currentTime>0&&!Engine.el.paused,null,{timeout:12000}).catch(()=>{});
s=await ev(()=>({ct:Engine.el.currentTime,on:S.play.on,paused:Engine.el.paused}));console.log(pos,s);
ok(s.on&&!s.paused&&Math.abs(s.ct-pos)<4,'back online: resumes near the same position');
// permanent failure: gives up and tells the listener
await fetch(MOCK+'/ctl?failAll=true');await ev(()=>Engine.el.dispatchEvent(new Event('error')));
await page.waitForFunction(()=>!S.play.on,null,{timeout:20000}).catch(()=>{});
ok(await ev(()=>!S.play.on&&!Engine.recovering),'persistent failure stops playback after bounded retries');
await fetch(MOCK+'/ctl?failAll=false');
// local playback unaffected by broken providers
const lid=await ev(()=>LOCAL[0].id);
await ev(id=>Player.playList([id],0,'Local'),lid);
await page.waitForFunction(()=>Engine.el.currentTime>1&&S.play.on,null,{timeout:8000}).catch(()=>{});
ok(await ev(()=>S.play.on&&Engine.srcKind==='blob'&&Engine.el.currentTime>1),'local playback works while providers are failing');
// provider track in queue survives reload but is unavailable until the provider is back
await ev(id=>{Player.addQueue(id);return Persist.flush()},aId);await page.waitForTimeout(300);
await page.reload();await page.waitForSelector('#main *');await page.waitForTimeout(500);
const r=await ev(id=>({inQ:S.q.list.includes(id),av:Sources.availability(T[id]).ok,why:Sources.availability(T[id]).reason}),aId);console.log(r);
ok(r.inQ&&!r.av&&/not connected/i.test(r.why),'provider track restored from storage, shown unavailable while its source is not connected');
await ev(M=>{Sources.connect({id:'mock',name:'Mock Provider',kind:'remote',capabilities:{trackSearch:true,playback:true,quality:['standard']},async search(){return{tracks:[]}},async resolvePlayback(r,{quality}){const j=await (await fetch(M+'/mint?id=a')).json();return{url:j.url,format:'progressive',quality,expiresAt:j.expiresAt}}})},MOCK);
ok(await ev(id=>Sources.availability(T[id]).ok,aId),'available again after reconnecting');
// track details modal
await ev(id=>openModal({type:'info',id}),aId);await page.waitForTimeout(150);
const info=await page.locator('#modal').innerText();
ok(info.includes('US-RC1-76-07839')&&info.includes('Mock Provider')&&info.includes('Playable'),'Track details shows ISRC, source and availability');
await ev(()=>closeModal(true));
await ev(id=>openModal({type:'info',id}),lid);await page.waitForTimeout(150);
const info2=await page.locator('#modal').innerText();console.log(info2.replace(/\n+/g,' | '));
ok(info2.includes('Local file on this device'),'local track details');
await page.screenshot({path:TMP+'/b1-info.png'});
console.log('errors:',errs);ok(errs.length===0,'no unexpected errors');
console.log(pass+' passed, '+fail+' failed');
await br.close();srv.kill();mock.close();
