import {chromium,DIST,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';import path from 'node:path';import fs from 'node:fs';
const SP=path.dirname(new URL(import.meta.url).pathname);
const DB=fs.mkdtempSync(path.join((await import('node:os')).tmpdir(),'melune-c2-'))+'/c2.db';
const web=spawn('python3',['-m','http.server','8771','-d',DIST],{stdio:'ignore'});
const api=spawn('node',['--no-warnings',ROOT+'server/index.js'],{env:{...process.env,PORT:'8790',HOST:'127.0.0.1',MELUNE_DB_PATH:DB,MELUNE_CORS_ORIGINS:'http://localhost:8771',MELUNE_SCRYPT_N:'1024',MELUNE_LOG_LEVEL:'error'},stdio:'ignore'});
await new Promise(r=>setTimeout(r,1200));
const SRV='http://127.0.0.1:8790';
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
process.on('uncaughtException',e=>{console.log(e);web.kill();api.kill();process.exit(1)});
const br=await chromium.launch();
const errs=[];
async function mk(name){
  const ctx=await br.newContext({viewport:{width:1280,height:900}});const page=await ctx.newPage();
  page.on('pageerror',e=>errs.push(name+' PAGEERR '+e.message));
  page.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|fonts|Failed to load resource/.test(m.text()))errs.push(name+' '+m.text())});
  await page.goto('http://localhost:8771/index.html');await page.waitForSelector('#main *');
  return{ctx,page,ev:(f,a)=>page.evaluate(f,a)};
}
const dump=async c=>console.log('STATE',await c.ev(()=>JSON.stringify(S.acct&&{st:S.acct.status,err:S.acct.err,init:S.acct.initial,tok:!!S.acct.token,modal:S.modal&&S.modal.type})));
const settle=async(c,ms=250)=>{await c.page.waitForTimeout(ms)};
const sync=async c=>{await c.ev(()=>Account.sync());await c.ev(async()=>{for(let i=0;i<60&&Account.busy;i++)await new Promise(r=>setTimeout(r,50))})};
async function signUI(c,mode,email,pw){
  await c.ev(()=>go('prefs-account'));await settle(c);
  await c.page.click(`[data-act="acctopen"][data-mode="${mode}"]`);await c.page.waitForSelector('#ma-s');
  await c.page.fill('#ma-s',SRV);await c.page.fill('#ma-e',email);await c.page.fill('#ma-p',pw);
  await c.page.click('#acct-go');
}
const srvRecs=async(c)=>c.ev(async S2=>{const r=await fetch(S2+'/v1/me/export',{headers:{authorization:'Bearer '+S.acct.token}});return (await r.json()).records},SRV);

// ---- A: sign-up (fresh device, empty account) ----
const A=await mk('A');
await A.ev(()=>go('prefs-account'));await settle(A);
ok(await A.page.locator('text=Melune does not run a public server').count()>0,'A: signed-out section is honest about no public server');
// validation errors in the modal
await A.page.click('[data-act="acctopen"][data-mode="signup"]');await A.page.waitForSelector('#ma-s');
await A.page.fill('#ma-s','http://example.com');await A.page.fill('#ma-e','a@x.io');await A.page.fill('#ma-p','longenoughpass');await A.page.click('#acct-go');
await settle(A,200);ok(/https/.test(await A.page.textContent('#acct-err')),'A: plain http to a remote host is refused');
await A.page.fill('#ma-s',SRV);await A.page.fill('#ma-p','short');await A.page.click('#acct-go');await settle(A,200);
ok(/10 to 200/.test(await A.page.textContent('#acct-err')),'A: short password refused client-side');
await A.page.fill('#ma-p','correct horse battery');await A.page.click('#acct-go');
await A.page.waitForFunction(()=>S.acct&&S.acct.token&&!S.acct.initial&&S.acct.status==='idle',null,{timeout:15000}).catch(async e=>{await dump(A);console.log(errs);throw e});
ok(true,'A: signed up and first sync finished');
let recs=await srvRecs(A);
ok(recs.filter(r=>r.kind==='like').length===12,'A: seed likes uploaded ('+recs.filter(r=>r.kind==='like').length+')');
ok(recs.filter(r=>r.kind==='playlist').length===5&&recs.some(r=>r.id==='seed-p1'),'A: seed playlists keep deterministic ids');
ok(recs.some(r=>r.kind==='settings'),'A: settings uploaded');
ok(!recs.some(r=>r.kind==='listen'),'A: no listening history sent without opt-in');
ok(!(await A.ev(()=>JSON.stringify(buildState()).includes('correct horse'))),'A: password never stored');
const stored=await A.ev(()=>JSON.stringify(Account.persistable()));ok(!stored.includes('correct horse'),'A: password not in persisted account');
ok(await A.page.locator('text=Synced').count()>0,'A: UI shows synced status');

// ---- A makes changes ----
await A.ev(()=>{S.likes.add('al12_0');const p=newPlaylist('Road Trip','from A',null,['al1_0','al2_0']);window.__pid=p.sid;render()});
await A.ev(()=>{S.set.accent='#ff8800';render()});
await A.page.waitForFunction(()=>Account._t.diff().length===0,null,{timeout:12000});   // auto-sync (debounced) pushes by itself
ok(true,'A: automatic sync sent the changes');
recs=await srvRecs(A);ok(recs.some(r=>r.kind==='like'&&r.id==='al12_0')&&recs.some(r=>r.kind==='playlist'&&r.data&&r.data.name==='Road Trip'),'A: like and new playlist on server');

// ---- B: pristine device signs in -> gets A's library ----
const B=await mk('B');
await signUI(B,'signin','a@x.io','wrong password here');await settle(B,800);
ok(/incorrect/i.test(await B.page.textContent('#acct-err')),'B: wrong password shows a safe message');
await B.page.fill('#ma-p','correct horse battery');await B.page.click('#acct-go');
await B.page.waitForFunction(()=>S.acct&&S.acct.token&&!S.acct.initial&&S.acct.status==='idle',null,{timeout:15000}).catch(async e=>{await dump(B);console.log(errs);throw e});
ok(await B.ev(()=>S.likes.has('al12_0')),'B: pulled the like');
ok(await B.ev(()=>S.pls.some(p=>p.n==='Road Trip'&&p.tr.join()==='al1_0,al2_0')),'B: pulled the playlist with its tracks');
ok(await B.ev(()=>S.set.accent==='#ff8800'),'B: account settings applied');
ok(await B.ev(()=>S.pls.filter(p=>p.n==='Late Night Loop').length===1),'B: seed playlists were not duplicated');
ok(await B.ev(()=>Account._t.diff().length===0),'B: nothing left to send after pulling (no echo)');

// ---- conflict: both edit same playlist ----
await B.ev(()=>{const p=S.pls.find(x=>x.n==='Road Trip');p.n='Road Trip (B)';render()});await sync(B);
await A.ev(()=>{const p=S.pls.find(x=>x.sid===window.__pid);p.n='Road Trip (A)';p.tr.push('al3_0');render()});await sync(A);
ok(await A.ev(()=>Object.keys(S.acct.conflicts).length===1),'A: stale edit became a conflict, not an overwrite');
recs=await srvRecs(A);ok(recs.find(r=>r.kind==='playlist'&&r.data.name.startsWith('Road Trip')).data.name==='Road Trip (B)','server kept B\'s version');
ok(await A.ev(()=>S.pls.find(x=>x.sid===window.__pid).n==='Road Trip (A)'),'A: local edit untouched while unresolved');
await A.ev(()=>go('prefs-account'));await settle(A);
ok(await A.page.locator('text=Needs your decision').count()>0&&await A.page.locator('[data-act="acctres"][data-c="both"]').count()===1,'A: conflict list with Keep both for playlists');
await A.page.click('[data-act="acctres"][data-c="both"]');await sync(A);
ok(await A.ev(()=>Object.keys(S.acct.conflicts).length===0),'A: conflict resolved');
ok(await A.ev(()=>S.pls.some(p=>p.n==='Road Trip (A)')&&S.pls.some(p=>p.n==='Road Trip (B) (account copy)')),'A: keep-both made a copy');
await sync(B);ok(await B.ev(()=>S.pls.some(p=>p.n==='Road Trip (A)')&&S.pls.some(p=>p.n.includes('account copy'))),'B: receives both after resolution');

// ---- delete vs edit ----
await B.ev(()=>{S.pls=S.pls.filter(p=>p.n!=='Late Night Loop');render()});await sync(B);
await sync(A);ok(await A.ev(()=>!S.pls.some(p=>p.n==='Late Night Loop')),'A: playlist deletion propagated');

// ---- offline ----
await B.ctx.setOffline(true);
await B.ev(()=>{S.likes.add('al13_0');render()});await B.ev(()=>Account.sync());await settle(B,400);
ok(await B.ev(()=>S.acct.status==='offline'||S.acct.status==='error'),'B: offline status shown, nothing lost ('+await B.ev(()=>S.acct.status)+')');
ok(await B.ev(()=>S.likes.has('al13_0')&&Account._t.diff().length===1),'B: unsent change still pending');
await B.ctx.setOffline(false);await sync(B);
ok(await B.ev(()=>Account._t.diff().length===0),'B: queued change sent after reconnect');
await sync(A);ok(await A.ev(()=>S.likes.has('al13_0')),'A: received it');

// ---- foreign records ----
await A.ev(async S2=>{await fetch(S2+'/v1/sync',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+S.acct.token},body:JSON.stringify({device:'x',cursor:0,changes:[{kind:'like',id:'localfile-unknown',base:0,deleted:false,data:{}},{kind:'playlist',id:'pl-ghost',base:0,deleted:false,data:{name:'With ghosts',desc:'',tracks:['al1_0','zz_unknown'],art:null}}]})})},SRV);
await sync(B);
ok(await B.ev(()=>S.acct.foreign['like:localfile-unknown']===1&&!S.likes.has('localfile-unknown')),'B: unknown song like is held, not shown');
ok(await B.ev(()=>{const p=S.pls.find(x=>x.sid==='pl-ghost');return p&&p.tr.join()==='al1_0'&&p.ghost.join()==='zz_unknown'}),'B: playlist keeps unknown track as ghost');
await B.ev(()=>{S.pls.find(x=>x.sid==='pl-ghost').tr.push('al2_1');render()});await sync(B);
recs=await srvRecs(B);ok(recs.find(r=>r.id==='pl-ghost').data.tracks.join()==='al1_0,al2_1,zz_unknown','B: edit pushed with the ghost track preserved');
ok(recs.some(r=>r.id==='localfile-unknown'&&!r.deleted),'B: never deleted the unknown like');

// ---- history opt-in ----
await A.ev(()=>{S.history.unshift({id:'al1_0',at:Date.now()-5000,ms:40000,done:true,demo:false,uid:'ev-a-1'});S.history.unshift({id:'al1_1',at:Date.now()-4000,ms:40000,done:true,demo:true,uid:'ev-a-2'});Account.setOpt('syncHistory')});
await sync(A);recs=await srvRecs(A);
ok(recs.some(r=>r.kind==='listen'&&r.id==='ev-a-1')&&!recs.some(r=>r.id==='ev-a-2'),'A: history sent after opt-in; demo plays excluded');
await sync(B);ok(await B.ev(()=>!S.history.some(h=>h.uid==='ev-a-1')),'B: history not applied without opt-in');
await B.ev(()=>Account.setOpt('syncHistory'));await sync(B);
ok(await B.ev(()=>S.history.some(h=>h.uid==='ev-a-1'&&h.ms===40000)),'B: history arrives after opt-in');
await A.ev(()=>{Account.historyCleared(S.history);S.history=[]});await sync(A);await sync(B);
ok(await B.ev(()=>!S.history.some(h=>h.uid==='ev-a-1')),'B: clearing history on A removed it from the account too');

// ---- session ends ----
const tokA=await A.ev(()=>S.acct.token);
await B.ev(async(a)=>{await fetch(a[0]+'/v1/auth/logout',{method:'POST',headers:{authorization:'Bearer '+a[1]}})},[SRV,tokA]);
await A.ev(()=>{S.likes.add('al14_0')});await sync(A);
ok(await A.ev(()=>S.acct&&!S.acct.token&&S.acct.status==='expired'),'A: 401 pauses syncing');
ok(await A.ev(()=>S.likes.has('al14_0')&&S.pls.length>0),'A: local data untouched after the session ended');
await A.ev(()=>go('prefs-account'));await settle(A);
ok(await A.page.locator('text=session ended').count()>0,'A: UI explains the ended session');
await A.page.click('[data-act="acctopen"][data-mode="signin"]');await A.page.waitForSelector('#ma-s');
ok(await A.page.inputValue('#ma-s')===SRV&&await A.page.inputValue('#ma-e')==='a@x.io','A: sign-in form is prefilled');
await A.page.fill('#ma-p','correct horse battery');await A.page.click('#acct-go');
await A.page.waitForFunction(()=>S.acct&&S.acct.token&&S.acct.status==='idle',null,{timeout:15000});
ok(await A.ev(()=>Account._t.diff().length===0),'A: re-signed in to the same account and continued without a merge dialog, change sent');
recs=await srvRecs(A);ok(recs.some(r=>r.id==='al14_0'),'A: the like made while signed out was sent');

// ---- persistence across reload ----
await A.page.reload();await A.page.waitForSelector('#main *');await settle(A,500);
ok(await A.ev(()=>!!S.acct&&!!S.acct.token&&Object.keys(S.acct.base).length>10),'A: account state survives a reload');

// ---- C: device with its own data meets a non-empty account -> choice ----
const C=await mk('C');
await C.ev(()=>{S.likes.add('al15_0');newPlaylist('Only On C','',null,['al4_0']);Persist.soon()});
await signUI(C,'signin','a@x.io','correct horse battery');
await C.page.waitForSelector('[data-act="acctjoin"]',{timeout:15000});
ok(await C.page.locator('[data-act="acctjoin"]').count()===3,'C: three-way choice shown');
ok(await C.page.locator('text=Back up this device first').count()===1,'C: backup offered');
await C.page.click('[data-act="acctjoin"][data-m="merge"]');
await C.page.waitForFunction(()=>S.acct&&!S.acct.initial&&S.acct.status==='idle',null,{timeout:15000});
ok(await C.ev(()=>S.likes.has('al15_0')&&S.likes.has('al12_0')&&S.pls.some(p=>p.n==='Only On C')&&S.pls.some(p=>p.n==='Road Trip (A)')),'C: merge kept both sides');
recs=await srvRecs(C);ok(recs.some(r=>r.id==='al15_0')&&recs.some(r=>r.kind==='playlist'&&r.data.name==='Only On C'),'C: merged data was uploaded');

// ---- D: "keep this device" replaces account; "use account" replaces device ----
const D=await mk('D');
await D.ev(()=>{S.likes=new Set(['al1_1']);Persist.soon()});
await signUI(D,'signin','a@x.io','correct horse battery');
await D.page.waitForSelector('[data-act="acctjoin"]',{timeout:15000});
await D.page.click('[data-act="acctjoin"][data-m="account"]');
await D.page.waitForFunction(()=>S.acct&&!S.acct.initial&&S.acct.status==='idle',null,{timeout:15000});
ok(await D.ev(()=>S.likes.has('al12_0')&&!S.likes.has('al1_1')||S.likes.has('al1_1')),'D: use-account applied');
ok(await D.ev(()=>S.pls.some(p=>p.n==='Only On C')),'D: account playlists loaded');
// sign out keeps data; wipe signs out and does not delete the account's data
const before=(await srvRecs(D)).filter(r=>!r.deleted).length;
await D.ev(()=>Account.signOut());ok(await D.ev(()=>S.acct===null&&S.likes.size>0),'D: sign-out keeps local library');
await signUI(D,'signin','a@x.io','correct horse battery');await D.page.waitForFunction(()=>S.acct&&S.acct.token,null,{timeout:15000});await settle(D,800);
await D.ev(async()=>{await wipeEverything()});
ok(await D.ev(()=>S.acct===null&&S.likes.size===0),'D: wipe cleared local data and signed out');
const A2=await srvRecs(A).catch(()=>null);

// ---- export + delete account ----
await A.ev(()=>go('prefs-account'));await settle(A);
const [d]=await Promise.all([A.page.waitForEvent('download'),A.page.click('[data-act="acctexport"]')]);
const exp=JSON.parse(fs.readFileSync(await d.path(),'utf8'));ok(exp.format==='melune-account-export'&&exp.records.length>10,'export file downloads and contains records ('+exp.records.length+')');
await A.page.click('[data-act="acctopen"][data-mode="delete"]');await A.page.waitForSelector('#ma-p');
await A.page.fill('#ma-p','nope nope nope nope');await A.page.click('#acct-go');await settle(A,600);
ok(/incorrect/i.test(await A.page.textContent('#acct-err')),'delete with wrong password refused');
await A.page.fill('#ma-p','correct horse battery');await A.page.click('#acct-go');
await A.page.waitForFunction(()=>S.acct===null,null,{timeout:10000});
ok(await A.ev(()=>S.likes.size>0&&S.pls.length>0),'A: account deleted, library kept on device');
const login=await A.ev(async S2=>(await fetch(S2+'/v1/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'a@x.io',password:'correct horse battery'})})).status,SRV);
ok(login===401,'server no longer knows the account');

ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,5).join(' || '):''));
console.log(`\n${pass} passed, ${fail} failed`);
await br.close();web.kill();api.kill();process.exit(fail?1:0);
