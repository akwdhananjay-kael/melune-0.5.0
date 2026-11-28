// Finds Playwright: a local install first, then the global one. Browser tests are not part of `npm test`; see README.md here.
import {createRequire} from 'node:module';import {execSync} from 'node:child_process';
const tryReq=base=>{try{return createRequire(base)('playwright')}catch(e){return null}};
let pw=tryReq(import.meta.url);
if(!pw){try{pw=tryReq(execSync('npm root -g',{encoding:'utf8'}).trim()+'/')}catch(e){}}
if(!pw)throw new Error('Playwright is not installed. Run: npm i -g playwright && npx playwright install chromium');
export const chromium=pw.chromium;
export const DIST=new URL('../../dist',import.meta.url).pathname;
export const ROOT=new URL('../../',import.meta.url).pathname;
