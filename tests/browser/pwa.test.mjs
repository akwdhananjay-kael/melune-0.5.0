import {chromium,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';
const db=fs.mkdtempSync(os.tmpdir()+'/mpwa-')+'/m.db';
const api=spawn('node',['--no-warnings',ROOT+'server/index.js'],{env:{...process.env,PORT:'8795',MELUNE_DB_PATH:db,MELUNE_STATIC_DIR:ROOT+'dist',MELUNE_LOG_LEVEL:'error'},stdio:'ignore'});
await new Promise(r=>setTimeout(r,1200));
const br=await chromium.launch();const ctx=await br.newContext();const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8795/');await p.waitForSelector('#main *');
await p.waitForFunction(()=>navigator.serviceWorker.ready.then(()=>true),null,{timeout:10000});
const man=await p.evaluate(async()=>{const r=await fetch('manifest.webmanifest');return{t:r.headers.get('content-type'),j:await r.json()}});
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
ok(man.t.includes('manifest+json')&&man.j.icons.length===4&&man.j.icons.some(i=>i.purpose==='maskable')&&man.j.theme_color==='#000000','manifest served with four icons (any and maskable) and black theme colour');
// served by Melune server: sign-up modal prefills the address
await p.evaluate(()=>go('prefs-account'));await p.click('[data-act="acctopen"][data-mode="signup"]');await p.waitForTimeout(800);
ok((await p.inputValue('#ma-s'))==='http://localhost:8795','sign-up form offers the address of the Melune server that served the page');
await p.keyboard.press('Escape');
// offline reload from the installed shell
await p.reload();await p.waitForSelector('#main *');await ctx.setOffline(true);await p.reload();await p.waitForSelector('#main *',{timeout:8000});
ok(await p.evaluate(()=>!!document.querySelector('#main *')),'installed shell reloads offline');
ok(await p.evaluate(async()=>{try{await fetch('/v1/health');return false}catch(e){return true}}),'API calls are never answered from the cache');
ok(errs.length===0,'no page errors');
console.log(`\n${pass} passed, ${fail} failed`);
await br.close();api.kill();process.exit(fail?1:0);
