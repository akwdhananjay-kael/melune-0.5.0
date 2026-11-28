// Runs every browser test one after another (they use fixed ports). Requires: node build.mjs first, python3, Playwright + Chromium.
import {spawnSync} from 'node:child_process';
const dir=new URL('.',import.meta.url).pathname;let bad=0;
for(const f of ['a1.test.mjs','a2.test.mjs','b1.test.mjs','c2.test.mjs','c3.test.mjs','pwa.test.mjs','a11y.test.mjs','p3.test.mjs','p4.test.mjs','crawl.mjs']){
  console.log('\n=== '+f);const r=spawnSync('node',['--no-warnings',dir+f],{stdio:'inherit',timeout:600000});if(r.status!==0){bad++;console.log('>>> '+f+' FAILED')}
}
console.log(bad?`\n${bad} browser suite(s) failed`:'\nall browser suites passed');process.exit(bad?1:0);
