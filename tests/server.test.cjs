const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {load}=require('../server/config'),{createApp}=require('../server/app'),{backup}=require('../server/backup');
let clock=1_700_000_000_000;
async function boot(env={}){
  const cfg=load({MELUNE_DB_PATH:':memory:',MELUNE_SCRYPT_N:'1024',PORT:'0',...env});
  const logs=[];const app=createApp(cfg,{now:()=>clock,log:l=>logs.push(l)});
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+app.server.address().port;
  const call=async(method,p,body,token,hdr={})=>{
    const r=await fetch(base+p,{method,headers:{...(body!==undefined?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{}),...hdr},body:body!==undefined?JSON.stringify(body):undefined});
    const txt=await r.text();let j=null;try{j=JSON.parse(txt)}catch(e){}return{status:r.status,json:j,headers:r.headers,text:txt};
  };
  return{app,call,logs,cfg,close:()=>app.close()};
}
const PW='correct horse battery';
async function signup(s,email='a@example.com',extra={}){const r=await s.call('POST','/v1/auth/signup',{email,password:PW,name:'Ann',device:'laptop',...extra});assert.equal(r.status,201,r.text);return r.json.token}
const ch=(kind,id,base,data,deleted=false)=>({kind,id,base,data,deleted});
const sync=(s,t,changes,cursor=0,device='d1')=>s.call('POST','/v1/sync',{device,cursor,changes},t);

test('health and security headers',async()=>{
  const s=await boot();const r=await s.call('GET','/v1/health');
  assert.equal(r.status,200);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.equal(r.headers.get('cache-control'),'no-store');
  assert.ok(r.headers.get('x-request-id'));await s.close();
});
test('signup validates input and rejects duplicates',async()=>{
  const s=await boot();
  assert.equal((await s.call('POST','/v1/auth/signup',{email:'nope',password:PW})).json.error.code,'invalid_email');
  assert.equal((await s.call('POST','/v1/auth/signup',{email:'a@b.co',password:'short'})).json.error.code,'invalid_password');
  assert.equal((await s.call('POST','/v1/auth/signup',{email:'a@b.co',password:PW,name:'x'.repeat(81)})).json.error.code,'invalid_name');
  await signup(s,'dup@example.com');
  const d=await s.call('POST','/v1/auth/signup',{email:'DUP@example.com',password:PW});assert.equal(d.status,409);
  assert.equal((await s.call('POST','/v1/auth/signup',[1,2])).status,400);
  assert.equal((await s.call('POST','/v1/auth/signup','x',undefined,{'content-type':'text/plain'})).status,415);
  await s.close();
});
test('signup can be disabled',async()=>{
  const s=await boot({MELUNE_ALLOW_SIGNUP:'false'});assert.equal((await s.call('POST','/v1/auth/signup',{email:'a@b.co',password:PW})).status,403);await s.close();
});
test('passwords are hashed; tokens are stored only as hashes',async()=>{
  const s=await boot();const t=await signup(s);
  const u=s.app.db.prepare('SELECT * FROM users').get();
  assert.ok(Buffer.from(u.pass_hash).length===32);assert.ok(!Buffer.from(u.pass_hash).toString().includes(PW));
  const sess=s.app.db.prepare('SELECT token_hash FROM sessions').get();assert.notEqual(Buffer.from(sess.token_hash).toString('base64url'),t);
  assert.ok(!JSON.stringify(s.logs).includes(PW)&&!JSON.stringify(s.logs).includes(t),'logs never contain secrets');
  await s.close();
});
test('login: success, uniform failure, rate limit',async()=>{
  const s=await boot({MELUNE_LOGIN_MAX_ATTEMPTS:'3'});await signup(s);
  const ok=await s.call('POST','/v1/auth/login',{email:'A@example.com',password:PW});assert.equal(ok.status,200);assert.ok(ok.json.token);
  const wrong=await s.call('POST','/v1/auth/login',{email:'a@example.com',password:'wrong-password-1'});
  const none=await s.call('POST','/v1/auth/login',{email:'ghost@example.com',password:'wrong-password-1'});
  assert.equal(wrong.status,401);assert.deepEqual(wrong.json.error,none.json.error,'unknown email and wrong password look identical');
  await s.call('POST','/v1/auth/login',{email:'a@example.com',password:'wrong-password-2'});
  const lim=await s.call('POST','/v1/auth/login',{email:'a@example.com',password:'wrong-password-3'});
  const blocked=await s.call('POST','/v1/auth/login',{email:'a@example.com',password:PW});
  assert.equal(blocked.status,429);assert.ok(+blocked.headers.get('retry-after')>0,'correct password is also blocked during lockout');
  clock+=16*60*1000;assert.equal((await s.call('POST','/v1/auth/login',{email:'a@example.com',password:PW})).status,200,'lockout expires');
  await s.close();
});
test('protected routes need a valid, unexpired session',async()=>{
  const s=await boot({MELUNE_SESSION_DAYS:'1'});const t=await signup(s);
  assert.equal((await s.call('GET','/v1/me')).status,401);
  assert.equal((await s.call('GET','/v1/me',undefined,'x'.repeat(30))).status,401);
  assert.equal((await s.call('GET','/v1/me',undefined,t)).status,200);
  clock+=2*864e5;assert.equal((await s.call('GET','/v1/me',undefined,t)).status,401,'expired');
  await s.close();
});
test('logout revokes only that session',async()=>{
  const s=await boot();const t1=await signup(s);const t2=(await s.call('POST','/v1/auth/login',{email:'a@example.com',password:PW,device:'phone'})).json.token;
  assert.equal((await s.call('POST','/v1/auth/logout',undefined,t1)).status,204);
  assert.equal((await s.call('GET','/v1/me',undefined,t1)).status,401);assert.equal((await s.call('GET','/v1/me',undefined,t2)).status,200);await s.close();
});
test('profile update and password change revoke other sessions',async()=>{
  const s=await boot();const t1=await signup(s);const t2=(await s.call('POST','/v1/auth/login',{email:'a@example.com',password:PW})).json.token;
  assert.equal((await s.call('PATCH','/v1/me',{name:'Bea'},t1)).json.user.name,'Bea');
  assert.equal((await s.call('PATCH','/v1/me',{name:5},t1)).status,400);
  assert.equal((await s.call('POST','/v1/me/password',{current:'nope-nope-nope',next:'a brand new passphrase'},t1)).status,403);
  assert.equal((await s.call('POST','/v1/me/password',{current:PW,next:'short'},t1)).status,400);
  assert.equal((await s.call('POST','/v1/me/password',{current:PW,next:'a brand new passphrase'},t1)).status,204);
  assert.equal((await s.call('GET','/v1/me',undefined,t2)).status,401,'other sessions signed out');
  assert.equal((await s.call('POST','/v1/auth/login',{email:'a@example.com',password:'a brand new passphrase'})).status,200);await s.close();
});
test('sync: create, update with correct base, version increments',async()=>{
  const s=await boot();const t=await signup(s);
  let r=await sync(s,t,[ch('playlist','pl1',0,{name:'Mix',tracks:['a','b']}),ch('like','trk1',0,{})]);
  assert.equal(r.status,200);assert.equal(r.json.applied.length,2);assert.deepEqual(r.json.applied.map(a=>a.version),[1,1]);assert.equal(r.json.conflicts.length,0);
  r=await sync(s,t,[ch('playlist','pl1',1,{name:'Mix 2',tracks:['a','b','c']})],r.json.cursor);
  assert.equal(r.json.applied[0].version,2);
  r=await sync(s,t,[],0,'d2');const pl=r.json.pull.find(x=>x.id==='pl1');assert.equal(pl.version,2);assert.deepEqual(pl.data.tracks,['a','b','c']);await s.close();
});
test('sync: stale base is a conflict and nothing is overwritten',async()=>{
  const s=await boot();const t=await signup(s);
  await sync(s,t,[ch('playlist','pl1',0,{name:'A',tracks:[]})]);
  await sync(s,t,[ch('playlist','pl1',1,{name:'B (device 1)',tracks:[]})],0,'d1');
  const r=await sync(s,t,[ch('playlist','pl1',1,{name:'C (device 2)',tracks:[]})],0,'d2');
  assert.equal(r.json.applied.length,0);assert.equal(r.json.conflicts.length,1);assert.equal(r.json.conflicts[0].data.name,'B (device 1)');assert.equal(r.json.conflicts[0].version,2);
  const check=await sync(s,t,[],0);assert.equal(check.json.pull.find(x=>x.id==='pl1').data.name,'B (device 1)');
  // resolving = pushing again on top of the server version
  const res=await sync(s,t,[ch('playlist','pl1',2,{name:'C (device 2)',tracks:[]})]);assert.equal(res.json.applied[0].version,3);await s.close();
});
test('sync: delete vs edit conflict, tombstones propagate',async()=>{
  const s=await boot();const t=await signup(s);
  await sync(s,t,[ch('like','x',0,{})]);
  const del=await sync(s,t,[ch('like','x',1,null,true)]);assert.equal(del.json.applied[0].version,2);
  const pull=await sync(s,t,[],0,'d2');assert.equal(pull.json.pull[0].deleted,true);
  const stale=await sync(s,t,[ch('like','x',1,{})]);assert.equal(stale.json.conflicts[0].deleted,true,'re-adding from a stale base conflicts with the delete');
  const re=await sync(s,t,[ch('like','x',2,{})]);assert.equal(re.json.applied[0].version,3,'re-adding on the tombstone version works');await s.close();
});
test('sync: retries are idempotent',async()=>{
  const s=await boot();const t=await signup(s);const c=[ch('playlist','p',0,{name:'N',tracks:['a']})];
  const a=await sync(s,t,c),b=await sync(s,t,c);
  assert.equal(a.json.applied[0].version,1);assert.equal(b.json.applied[0].version,1);assert.equal(b.json.conflicts.length,0);
  assert.equal(s.app.db.prepare('SELECT COUNT(*) n FROM records').get().n,1);await s.close();
});
test('sync: cursor returns only newer changes, in order, with paging',async()=>{
  const s=await boot();const t=await signup(s);
  const many=[];for(let i=0;i<20;i++)many.push(ch('like','t'+i,0,{}));
  const first=await sync(s,t,many);const cur=first.json.cursor;
  await sync(s,t,[ch('like','late',0,{})],cur,'d2');
  const r=await sync(s,t,[],cur,'d3');assert.deepEqual(r.json.pull.map(x=>x.id),['late']);
  const all=await sync(s,t,[],0,'d4');assert.equal(all.json.pull.length,21);
  assert.deepEqual(all.json.pull.map(x=>x.seq),[...all.json.pull.map(x=>x.seq)].sort((a,b)=>a-b));await s.close();
});
test('sync: validation rejects bad input without partial writes',async()=>{
  const s=await boot();const t=await signup(s);
  const bad=[
    ch('nope','x',0,{}),ch('like','bad id!',0,{}),ch('like','x',-1,{}),ch('playlist','p',0,{name:5,tracks:[]}),ch('playlist','p',0,{name:'n',tracks:[1]}),
    ch('like','x',0,{extra:1}),ch('listen','l',0,{track:'t',at:1,ms:-5,done:true}),ch('settings','s',0,[1]),{kind:'like',id:'x',base:0},ch('playlist','p',0,{name:'n',tracks:Array(5001).fill('a')})
  ];
  for(const c of bad){const r=await sync(s,t,[ch('like','ok',0,{}),c]);assert.equal(r.status,400,JSON.stringify(c));}
  assert.equal(s.app.db.prepare('SELECT COUNT(*) n FROM records').get().n,0,'a batch with one bad change writes nothing');
  assert.equal((await sync(s,t,Array(501).fill(ch('like','x',0,{})))).status,400);
  await s.close();
});
test('sync: users are isolated',async()=>{
  const s=await boot();const a=await signup(s,'a@example.com'),b=await signup(s,'b@example.com');
  await sync(s,a,[ch('playlist','secret',0,{name:'Private',tracks:['t']})]);
  assert.equal((await sync(s,b,[],0)).json.pull.length,0);
  const w=await sync(s,b,[ch('playlist','secret',0,{name:'Mine',tracks:[]})]);assert.equal(w.json.applied[0].version,1,'same id in another account is a separate record');
  assert.equal((await sync(s,a,[],0,'x')).json.pull[0].data.name,'Private');await s.close();
});
test('listen records are append-only',async()=>{
  const s=await boot();const t=await signup(s);const d={track:'t1',at:1000,ms:45000,done:true};
  await sync(s,t,[ch('listen','e1',0,d)]);
  const r=await sync(s,t,[ch('listen','e1',1,{...d,ms:1})]);assert.equal(r.json.conflicts.length,0);
  const p=await sync(s,t,[],0,'x');assert.equal(p.json.pull.find(x=>x.id==='e1').data.ms,45000);await s.close();
});
test('listen records can be deleted but never edited',async()=>{
  const s=await boot();const t=await signup(s);const d={track:'t1',at:1000,ms:45000,done:true};
  await sync(s,t,[ch('listen','e1',0,d)]);
  const del=await sync(s,t,[ch('listen','e1',1,null,true)]);assert.equal(del.json.applied[0].version,2);
  const p=await sync(s,t,[],0,'x');const row=p.json.pull.find(x=>x.id==='e1');assert.equal(row.deleted,true);
  const re=await sync(s,t,[ch('listen','e1',2,d)]);assert.equal(re.json.applied[0].deleted,true,'a stale device is told the event was deleted, and it is not revived');assert.equal((await sync(s,t,[],0,'y')).json.pull.find(x=>x.id==='e1').deleted,true);await s.close();
});
test('an oversized record is rejected with 400, not a server error',async()=>{
  const s=await boot();const t=await signup(s);
  const big=await sync(s,t,[ch('settings','main',0,{blob:'x'.repeat(70000)})]);assert.equal(big.status,400);assert.equal(big.json.error.code,'invalid_changes');
  const ok=await sync(s,t,[ch('settings','main',0,{theme:'dark'})]);assert.equal(ok.status,200);await s.close();
});
test('static files: no path traversal, no symlink escape, malformed paths are 400/404 not 500',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mel-static-')),pub=path.join(dir,'pub'),secret=path.join(dir,'secret.txt');
  fs.mkdirSync(pub);fs.writeFileSync(path.join(pub,'index.html'),'<h1>hi</h1>');fs.writeFileSync(secret,'TOPSECRET');fs.symlinkSync(secret,path.join(pub,'link.txt'));
  const s=await boot({MELUNE_STATIC_DIR:pub});
  const get=async p=>{const r=await fetch(s.call.base||('http://127.0.0.1:'+s.app.server.address().port)+p);return{status:r.status,text:await r.text()}};
  assert.equal((await get('/')).text,'<h1>hi</h1>');
  for(const p of['/../secret.txt','/%2e%2e/secret.txt','/..%2fsecret.txt','/link.txt'])assert.ok(!(await get(p)).text.includes('TOPSECRET'),p);
  assert.equal((await get('/%E0%A4%A')).status,400);assert.equal((await get('/a%00b')).status,400);
  assert.equal((await get('/missing.png')).status,404);await s.close();
});
test('sign-ups are rate limited per address',async()=>{
  const s=await boot({MELUNE_SIGNUP_MAX_PER_HOUR:'3'});
  for(let i=0;i<3;i++)assert.equal((await s.call('POST','/v1/auth/signup',{email:'u'+i+'@x.io',password:PW})).status,201);
  const r=await s.call('POST','/v1/auth/signup',{email:'u9@x.io',password:PW});assert.equal(r.status,429);assert.ok(r.headers.get('retry-after'));await s.close();
});
test('export contains the account data; delete removes everything',async()=>{
  const s=await boot();const t=await signup(s);
  await sync(s,t,[ch('playlist','p',0,{name:'N',tracks:['a']}),ch('like','a',0,{})]);
  const ex=await s.call('GET','/v1/me/export',undefined,t);assert.equal(ex.status,200);
  assert.equal(ex.json.records.length,2);assert.equal(ex.json.user.email,'a@example.com');assert.ok(!ex.text.includes('pass'),'no password material in export');
  assert.equal((await s.call('DELETE','/v1/me',{password:'wrong-wrong-wrong'},t)).status,403);
  assert.equal((await s.call('DELETE','/v1/me',{password:PW},t)).status,204);
  for(const tbl of['users','sessions','records'])assert.equal(s.app.db.prepare('SELECT COUNT(*) n FROM '+tbl).get().n,0,tbl+' emptied');
  assert.equal((await s.call('GET','/v1/me',undefined,t)).status,401);
  assert.equal((await s.call('POST','/v1/auth/login',{email:'a@example.com',password:PW})).status,401);await s.close();
});
test('CORS: only allowed origins; preflight works',async()=>{
  const s=await boot({MELUNE_CORS_ORIGINS:'https://app.example'});
  const ok=await s.call('GET','/v1/health',undefined,null,{origin:'https://app.example'});assert.equal(ok.headers.get('access-control-allow-origin'),'https://app.example');
  const bad=await s.call('GET','/v1/health',undefined,null,{origin:'https://evil.example'});assert.equal(bad.status,403);assert.equal(bad.headers.get('access-control-allow-origin'),null);
  const pre=await s.call('OPTIONS','/v1/sync',undefined,null,{origin:'https://app.example'});assert.equal(pre.status,204);await s.close();
});
test('body size limit and unknown routes',async()=>{
  const s=await boot({MELUNE_MAX_BODY_BYTES:'2048'});
  assert.equal((await s.call('POST','/v1/auth/signup',{email:'a@b.co',password:'x'.repeat(5000)})).status,413);
  assert.equal((await s.call('GET','/v1/nothing')).status,404);assert.equal((await s.call('PUT','/v1/me',{})).status,405);await s.close();
});
test('schema constraints hold even if the API is bypassed',async()=>{
  const s=await boot();await signup(s);const db=s.app.db;
  assert.throws(()=>db.prepare("INSERT INTO records(user_id,kind,id,version,seq,updated_at) VALUES(1,'bogus','x',1,1,1)").run());
  assert.throws(()=>db.prepare("INSERT INTO records(user_id,kind,id,version,seq,updated_at) VALUES(999,'like','x',1,1,1)").run(),'foreign key');
  assert.throws(()=>db.prepare("INSERT INTO users(email,pass_salt,pass_hash,pass_n,created_at) VALUES('A@EXAMPLE.COM',x'00',x'00',1,1)").run(),'case-insensitive unique email');await s.close();
});
test('backup is verified and refuses to overwrite',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'melune-bk-'));const dbf=path.join(dir,'live.db');
  const s=await boot({MELUNE_DB_PATH:dbf});const t=await signup(s);await sync(s,t,[ch('like','a',0,{})]);
  const r=backup(dbf,path.join(dir,'b1.db'));assert.equal(r.integrity,'ok');assert.equal(r.users,1);assert.equal(r.records,1);
  assert.throws(()=>backup(dbf,path.join(dir,'b1.db')),/refusing/);
  fs.writeFileSync(path.join(dir,'junk.db'),'not a database');assert.throws(()=>backup(path.join(dir,'junk.db'),path.join(dir,'b2.db')));
  await s.close();fs.rmSync(dir,{recursive:true,force:true});
});
test('unhandled errors do not leak details',async()=>{
  const s=await boot();const t=await signup(s);s.app.db.exec('DROP TABLE records');
  const r=await sync(s,t,[ch('like','a',0,{})]);assert.equal(r.status,500);assert.equal(r.json.error.code,'internal');assert.ok(!r.text.includes('records'));await s.close();
});
