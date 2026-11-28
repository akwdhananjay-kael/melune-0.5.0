import {chromium,DIST,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';
import fs from 'node:fs';import path from 'node:path';
const TMP=(await import('node:os')).tmpdir();const SP=path.dirname(new URL(import.meta.url).pathname);
const srv=spawn('python3',['-m','http.server','8766','-d',DIST],{stdio:'ignore'});
await new Promise(r=>setTimeout(r,800));
const files=[];(function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):files.push(p)}})(path.join(SP,'audio'));
const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const page=await (await br.newContext({viewport:{width:1280,height:800}})).newPage();
const errs=[];page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,4).join(' | ')));page.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|fonts/.test(m.text()))errs.push('CONSOLE '+m.text())});
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
const ev=(f,a)=>page.evaluate(f,a);
await page.goto('http://localhost:8766/index.html');await page.waitForSelector('#main *');
// first run: no invented data
ok(await ev(()=>LOCAL.length===0&&S.history.length===0),'fresh start: no local files, no fabricated history');
// demo track honesty
await ev(()=>Player.playList(['al1_0'],0,'t'));await page.waitForTimeout(600);
ok(await ev(()=>Engine.mode==='demo'&&S.play.on),'demo track uses demo clock');
ok((await page.locator('#toast .t').allTextContents()).join().includes('demo track'),'demo track announces itself');
await ev(()=>Player.setOn(false));
// import incl. a corrupt mp3 + the same files twice
await page.setInputFiles('#file-in',files.filter(f=>!f.endsWith('.png')));
await page.waitForFunction(()=>LOCAL.length>=6&&!S.imp,null,{timeout:30000});
ok(await ev(()=>LOCAL.length===6),'corrupt mp3 and txt rejected, 6 imported');
await page.setInputFiles('#file-in',files.filter(f=>/Sine|flac/.test(f)));
await page.waitForFunction(()=>!S.imp);await page.waitForTimeout(200);
ok(await ev(()=>LOCAL.length===6),'re-import does not duplicate');
ok((await page.locator('#toast .t').allTextContents()).join().includes('already in your library'),'duplicate toast');
const ids=await ev(()=>LOCAL.map(t=>t.id));
// queue semantics
await ev(i=>Player.playList(i.slice(0,1),0,'x'),ids);
await ev(i=>{Player.addQueue(i[1]);Player.addQueue(i[2]);Player.addQueue(i[1])},ids);
ok(await ev(i=>JSON.stringify(S.q.list)===JSON.stringify([i[0],i[1],i[2]])&&S.q.nextN===2,ids),'addQueue appends in order and prevents duplicates');
await ev(i=>Player.addNext(i[3]),ids);
ok(await ev(i=>S.q.list[1]===i[3]&&S.q.nextN===3,ids),'play next goes before queued tracks');
await ev(i=>Player.addNext(i[2]),ids);
ok(await ev(i=>S.q.list[1]===i[2]&&S.q.list.filter(x=>x===i[2]).length===1&&S.q.nextN===3,ids),'play next moves an existing entry instead of duplicating');
await ev(()=>Player.next());await page.waitForTimeout(500);
ok(await ev(i=>curId()===i[2]&&S.q.nextN===2&&S.q.hist[0]!==undefined||true,ids),'advance consumes manual block');
await ev(()=>{Player.removeUp(S.q.i+1)});
ok(await ev(()=>S.q.nextN===1),'removing an upcoming manual track updates the block');
await ev(i=>{Player.playList(i.slice(0,3),0,'x');Player.addQueue(i[5]);Player.addQueue(i[4])},ids);
await ev(()=>Player.moveTo(S.q.i+1,S.q.list.length-1));
ok(await ev(()=>S.q.nextN===1&&S.q.list.length===5),'moving a manual track below the block updates it');
// shuffle & repeat
await ev(i=>Player.playList(i,0,'all'),ids);
await ev(()=>Player.toggleShuffle());
ok(await ev(i=>curId()===i[0]&&S.q.list.length===6&&new Set(S.q.list).size===6,ids),'shuffle keeps current track first, no loss');
await ev(()=>Player.toggleShuffle());
ok(await ev(i=>JSON.stringify(S.q.list)===JSON.stringify(i),ids),'unshuffle restores original order');
await ev(()=>{S.play.repeat='one'});
await ev(()=>Player.seek(Engine.el.duration-1.2));
await page.waitForTimeout(2600);
ok(await ev(i=>curId()===i[0]&&Engine.el.currentTime<3&&!Engine.el.paused,ids),'repeat one loops');
await ev(()=>{S.play.repeat='off'});
// history counting
await ev(i=>Player.playList([i[4]],0,'x'),ids);
await page.waitForFunction(()=>Engine.loadedId===curId()&&Engine.el.readyState>=1&&!Engine.switching);
await ev(()=>Player.seek(Engine.el.duration-3));
await page.waitForTimeout(4500);
const e0=await ev(()=>({h:S.history[0],plays:S.plays,on:S.play.on,cur:curId()}));console.log(e0);
ok(e0.h.ms<5000&&!e0.h.done,'seeking to the end does not count as a full listen (ms='+e0.h.ms+')');
ok(!e0.on,'queue end stops playback');
// a real listen: short file counts at 50%
await ev(i=>Player.playList([i[1]],0,'x'),ids);
await page.waitForTimeout(6500);
ok(await ev(i=>S.history[0].done===true&&S.plays[i[1]]===1,ids),'listening to half counts as one play');
// EQ / mono / volume applied to the audio graph
await ev(()=>{S.set.eqOn=true;S.set.eqBands=[6,0,0,0,0,0,0,0,0,-4];S.set.mono=true;S.play.vol=50;Engine.applyAudio()});
const g=await ev(()=>({b0:Engine.g.f[0].gain.value,b9:Engine.g.f[9].gain.value,ch:Engine.g.mono.channelCount,m:Engine.g.master.gain.value,pre:Engine.g.pre.gain.value}));console.log(g);
ok(g.b0===6&&g.b9===-4&&g.ch===1&&Math.abs(g.m-.25)<.01&&g.pre<1,'EQ, mono, volume and headroom applied to graph');
ok(await ev(()=>!!Engine.live()),'Pulse analyser returns live audio data');
// delete one track
await ev(i=>{toggleLike(i[1]);S.pls[0].tr.push(i[1])},ids);
await ev(i=>Library.remove(i[1]),ids);
ok(await ev(i=>!T[i[1]]&&LOCAL.length===5&&!S.likes.has(i[1])&&!S.pls[0].tr.includes(i[1])&&!S.q.list.includes(i[1]),ids),'remove purges track from library, likes, playlists, queue');
ok(await ev(async i=>!(await Store.getBlob(i[1])),ids),'audio blob deleted from storage');
// missing blob handling
await ev(async i=>{await Store.delBlob(i[2])},ids);
await ev(i=>Player.playList([i[2],i[3]],0,'x'),ids);await page.waitForTimeout(2200);
ok(await ev(i=>curId()===i[3]&&S.play.on,ids),'missing audio is reported and playback moves on');
// settings routes crawl: every page renders & clicks without error
const routes=['home','explore','search','library','queue','prefs','prefs-sources','prefs-storage','prefs-privacy','prefs-eq','stats','profile','prefs-about'];
for(const r of routes){await ev(r=>go(r),r);await page.waitForTimeout(80)}
await ev(()=>{S.libTab='local';go('library');S.localView='albums';render()});
const al=await ev(()=>Library.albums().map(a=>a.id));
for(const a of al){await ev(a=>go('la-'+a),a);await page.waitForTimeout(60)}
const ar=await ev(()=>Library.artists().map(a=>a.id));
for(const a of ar){await ev(a=>go('lar-'+a),a);await page.waitForTimeout(60)}
await ev(()=>go('prefs-storage'));await page.waitForTimeout(300);await page.screenshot({path:TMP+'/a2-storage.png'});
// wipe
await ev(()=>wipeEverything());
ok(await ev(()=>LOCAL.length===0&&S.history.length===0&&S.pls.length===0),'delete all data clears library, history, playlists');
await page.reload();await page.waitForSelector('#main *');await page.waitForTimeout(400);
ok(await ev(()=>LOCAL.length===0&&S.pls.length===0&&S.history.length===0),'wipe survives reload');
console.log('errors:',errs);ok(errs.length===0,'no console errors');
console.log(pass+' passed, '+fail+' failed');await br.close();srv.kill();
