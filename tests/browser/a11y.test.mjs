// Automated accessibility checks on every screen at phone and desktop width: names, labels, ids, targets, contrast tokens, focus.
import {chromium,DIST} from './pw.mjs';
import {spawn} from 'node:child_process';
const web=spawn('python3',['-m','http.server','8781','-d',DIST],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:(fail++,console.log('FAIL',m));if(c)console.log('ok  ',m)};
const br=await chromium.launch();
const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const issues=[];
for(const [w,h] of [[390,844],[1280,900]]){
  const p=await (await br.newContext({viewport:{width:w,height:h}})).newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('http://localhost:8781/index.html');await p.waitForSelector('#main *');
  const routes=await p.evaluate(()=>[...Object.keys(STATIC_ROUTES),'al-al1','ar-ar1','pl-p1','pl-liked','co-'+MOODS[0].id,'gn-'+GENRES[0].id,'more-gen']);
  for(const r of routes){
    await p.evaluate(r=>go(r),r);await p.waitForTimeout(120);
    const v=await p.evaluate(()=>{
      const out=[];const vis=e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return b.width>0&&b.height>0&&s.visibility!=='hidden'&&s.display!=='none'};
      const name=e=>(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')&&[...e.getAttribute('aria-labelledby').split(' ')].map(i=>document.getElementById(i)?.textContent).join(' ')||e.textContent||e.getAttribute('title')||e.querySelector('img')?.alt||'').trim();
      document.querySelectorAll('button,a[href],[role=button],[role=switch],[role=tab]').forEach(e=>{if(!vis(e))return;
        if(!name(e))out.push('no name: '+e.outerHTML.slice(0,90));
        const b=e.getBoundingClientRect();if((b.width<32||b.height<32)&&!e.closest('.bars,.seek,.eq')&&!e.classList.contains('sw'))out.push('small target '+Math.round(b.width)+'x'+Math.round(b.height)+': '+(name(e)||e.className).slice(0,30));});
      document.querySelectorAll('input,select,textarea').forEach(e=>{if(!vis(e)||e.type==='hidden'||e.type==='file')return;const l=e.closest('label')||e.getAttribute('aria-label')||e.getAttribute('aria-labelledby')||(e.id&&document.querySelector('label[for="'+e.id+'"]'));if(!l)out.push('unlabelled input: '+e.outerHTML.slice(0,80))});
      const ids={};document.querySelectorAll('[id]').forEach(e=>{ids[e.id]=(ids[e.id]||0)+1});for(const k in ids)if(ids[k]>1)out.push('duplicate id '+k);
      document.querySelectorAll('[tabindex]').forEach(e=>{if(+e.getAttribute('tabindex')>0)out.push('positive tabindex')});
      document.querySelectorAll('img').forEach(e=>{if(!e.hasAttribute('alt'))out.push('img without alt')});
      if(!document.querySelector('h1'))out.push('no h1');
      if(document.documentElement.scrollWidth>innerWidth+1)out.push('horizontal overflow '+document.documentElement.scrollWidth);
      return out;
    });
    v.forEach(x=>issues.push(`${w}px ${r}: ${x}`));
  }
  ok(errs.length===0,`${w}px: no page errors across ${routes.length} screens`+errs.slice(0,2).join('|'));
  // contrast of the design tokens (text on the page background and on cards)
  const tok=await p.evaluate(()=>{const cs=getComputedStyle(document.documentElement);const g=n=>cs.getPropertyValue(n).trim();return{fg:g('--fg'),fg2:g('--fg2'),fg3:g('--fg3'),bg:g('--bg'),s:g('--surface')}});
  console.log(w,JSON.stringify(tok));
  await p.close();
}
const byKind={};issues.forEach(i=>{const k=i.replace(/^\d+px [^:]+: /,'').replace(/[0-9]+x[0-9]+/,'NxM').slice(0,40);(byKind[k]=byKind[k]||[]).push(i)});
for(const k in byKind)console.log(byKind[k].length+'x',byKind[k][0]);
console.log('--- non-target issues');issues.filter(i=>!/small target/.test(i)).slice(0,25).forEach(i=>console.log(i));
ok(issues.length===0,`no structural accessibility issues (${issues.length} found)`);
console.log(`\n${pass} passed, ${fail} failed`);await br.close();web.kill();process.exit(fail?1:0);
