/* Passwords: scrypt with a per-user random salt. Sessions: 256-bit random bearer tokens; only their SHA-256 is stored. */
const crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest();
const EMAIL=/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;
function validEmail(e){return typeof e==='string'&&e.length<=254&&EMAIL.test(e)}
function validPassword(p){return typeof p==='string'&&p.length>=10&&p.length<=200}
function hashPassword(pw,N){const salt=crypto.randomBytes(16);return{salt,hash:crypto.scryptSync(pw,salt,32,{N,r:8,p:1,maxmem:256*1024*1024}),n:N}}
function checkPassword(pw,row){
  const h=crypto.scryptSync(pw,row.pass_salt,32,{N:row.pass_n,r:8,p:1,maxmem:256*1024*1024});
  return crypto.timingSafeEqual(h,Buffer.from(row.pass_hash));
}
const newToken=()=>crypto.randomBytes(32).toString('base64url');
const tokenHash=t=>sha(String(t));
/* Sliding-window limiter for sign-in attempts, keyed by IP and by account, so neither guessing one account nor spraying many is cheap. */
function limiter(max,windowMs,now=Date.now){
  const m=new Map();
  const prune=(k,t)=>{const a=(m.get(k)||[]).filter(x=>t-x<windowMs);m.set(k,a);return a};
  return{
    blocked(k){const t=now();const a=prune(k,t);return a.length>=max?Math.max(1,windowMs-(t-a[0])):0},
    hit(k){const t=now();prune(k,t).push(t)},
    clear(k){m.delete(k)},
    sweep(){const t=now();for(const k of m.keys())if(!prune(k,t).length)m.delete(k)}
  };
}
module.exports={validEmail,validPassword,hashPassword,checkPassword,newToken,tokenHash,limiter};
