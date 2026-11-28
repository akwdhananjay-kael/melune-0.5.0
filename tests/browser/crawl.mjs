import {chromium,DIST,ROOT} from './pw.mjs';
import {spawn} from 'node:child_process';
import fs from 'node:fs';import path from 'node:path';
const TMP=(await import('node:os')).tmpdir();const SP=path.dirname(new URL(import.meta.url).pathname);
const srv=spawn('python3',['-m','http.server','8768','-d',DIST],{stdio:'ignore'});await new Promise(r=>setTimeout(r,700));
const files=[];(function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):files.push(p)}})(path.join(SP,'audio'));
const br=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const SKIP=new Set(['addfiles','addfolder','wipe','rmalllocal','mrmlocal','export','restore','copyjson']);
let total=0;const allErr=[];
for(const [w,h] of [[390,844],[1280,800]]){
  const ctx=await br.newContext({viewport:{width:w,height:h}});const page=await ctx.newPage();
  const errs=[];page.on('pageerror',e=>errs.push('PAGEERR '+e.message+' '+(e.stack||'').split('\n').slice(0,3).join('|')));page.on('console',m=>{if(m.type()==='error'&&!/ERR_TUNNEL|fonts/.test(m.text()))errs.push('CONSOLE '+m.text())});
  await page.goto('http://localhost:8768/index.html');await page.waitForSelector('#main *');
  await page.setInputFiles('#file-in',files.filter(f=>/mp3|flac|ogg|m4a|wav|opus/.test(f)&&!/broken/.test(f)));
  await page.waitForFunction(()=>LOCAL.length>=6&&!S.imp,null,{timeout:30000});
  const routes=['home','explore','search','library','queue','prefs','prefs-sources','prefs-storage','prefs-privacy','prefs-eq','prefs-background','prefs-appearance','prefs-profile','stats','profile','prefs-about'];
  const tabs=['playlists','liked','albums','artists','recent','history','local'];
  const targets=routes.map(r=>({r}));tabs.forEach(t=>targets.push({r:'library',tab:t}));
  for(const tg of targets){
    await page.evaluate(({r,tab})=>{if(S.np)closeNP();if(S.modal)closeModal(true);if(tab)S.libTab=tab;go(r);render()},tg);await page.waitForTimeout(60);
    const n=await page.evaluate(SKIPJ=>[...document.querySelectorAll('#main [data-act]')].filter(e=>e.offsetParent&&!e.disabled).map(e=>e.dataset.act).filter(a=>!SKIPJ.includes(a)).length,[...SKIP]);
    const max=Math.min(n,25);
    for(let i=0;i<max;i++){
      const ok=await page.evaluate(({i,SKIPJ,tg})=>{
        if(S.np)closeNP();if(S.modal)closeModal(true);
        if(S.route!==tg.r){go(tg.r)}if(tg.tab&&S.libTab!==tg.tab){S.libTab=tg.tab;render()}
        const l=[...document.querySelectorAll('#main [data-act]')].filter(e=>e.offsetParent&&!e.disabled&&!SKIPJ.includes(e.dataset.act));
        const e=l[i];if(!e)return false;e.click();return true},{i,SKIPJ:[...SKIP],tg});
      if(ok)total++;await page.waitForTimeout(25);
    }
  }
  // transport buttons in bar and NP
  for(const sel of ['[data-act="toggle"]','[data-act="next"]','[data-act="prev"]','[data-act="shuffle"]','[data-act="repeat"]']){
    for(let k=0;k<3;k++){await page.evaluate(sel=>{const e=document.querySelector(sel);if(e)e.click()},sel);await page.waitForTimeout(150);total++}
  }
  await page.evaluate(()=>openNP());await page.waitForTimeout(300);
  for(const p of ['lyrics','queue']){await page.evaluate(p=>{const e=document.querySelector('#np [data-act="nppanel"][data-p="'+p+'"]');if(e)e.click()},p);await page.waitForTimeout(150)}
  await page.screenshot({path:TMP+'/crawl-np-'+w+'.png'});
  const ov=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  console.log(w+'px','clicks so far',total,'overflow',ov,'errors',errs.length);errs.slice(0,6).forEach(e=>console.log('  ',e));allErr.push(...errs);
  await ctx.close();
}
console.log('TOTAL clicks',total,'errors',allErr.length);await br.close();srv.kill();
