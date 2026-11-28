/* HTTP API. No framework: a small router, strict input validation, structured logs, security headers. */
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {open,tx}=require('./db'),A=require('./auth'),{createSync}=require('./sync');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.ico':'image/x-icon','.txt':'text/plain'};
class HttpError extends Error{constructor(status,code,msg,extra){super(msg||code);this.status=status;this.code=code;this.extra=extra}}

function createApp(cfg,opt={}){
  const now=opt.now||Date.now;
  const db=open(cfg.dbPath),sync=createSync(db,(f)=>tx(db,f),now);
  const out=opt.log||(l=>process.stdout.write(JSON.stringify(l)+'\n'));
  const LV={error:0,warn:1,info:2,debug:3},lvl=LV[cfg.logLevel]??2;
  const log=(level,o)=>{if(LV[level]<=lvl)out({t:new Date(now()).toISOString(),level,...o})};
  const Q={
    userByEmail:db.prepare('SELECT * FROM users WHERE email=?'),
    userById:db.prepare('SELECT * FROM users WHERE id=?'),
    addUser:db.prepare('INSERT INTO users(email,name,pass_salt,pass_hash,pass_n,created_at) VALUES(?,?,?,?,?,?) RETURNING id'),
    addSession:db.prepare('INSERT INTO sessions(user_id,token_hash,device,created_at,last_used,expires_at) VALUES(?,?,?,?,?,?)'),
    session:db.prepare('SELECT s.id sid,s.expires_at,u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?'),
    touch:db.prepare('UPDATE sessions SET last_used=?,expires_at=? WHERE id=?'),
    delSession:db.prepare('DELETE FROM sessions WHERE token_hash=?'),
    delOthers:db.prepare('DELETE FROM sessions WHERE user_id=? AND id<>?'),
    delUser:db.prepare('DELETE FROM users WHERE id=?'),
    purge:db.prepare('DELETE FROM sessions WHERE expires_at<?'),
    setName:db.prepare('UPDATE users SET name=? WHERE id=?'),
    setPass:db.prepare('UPDATE users SET pass_salt=?,pass_hash=?,pass_n=? WHERE id=?'),
    allRecords:db.prepare('SELECT kind,id,version,deleted,data,updated_at FROM records WHERE user_id=? ORDER BY kind,id'),
    sessions:db.prepare('SELECT device,created_at,last_used FROM sessions WHERE user_id=? ORDER BY last_used DESC'),
    count:db.prepare('SELECT kind,COUNT(*) n FROM records WHERE user_id=? AND deleted=0 GROUP BY kind')
  };
  const ipLim=A.limiter(cfg.loginMax*4,cfg.loginWindowMs,now),acctLim=A.limiter(cfg.loginMax,cfg.loginWindowMs,now);
  const signupLim=A.limiter(cfg.signupMax,3600000,now);
  const dummy=A.hashPassword('dummy-password-for-timing',cfg.scryptN);   // equalises timing for unknown accounts
  const pub=u=>({id:u.id,email:u.email,name:u.name,createdAt:u.created_at});

  function startSession(user,device){
    const token=A.newToken(),t=now();
    Q.addSession.run(user.id,A.tokenHash(token),String(device||'').slice(0,80),t,t,t+cfg.sessionDays*864e5);
    return token;
  }
  function authed(req){
    const h=req.headers.authorization||'';const m=/^Bearer ([A-Za-z0-9_-]{20,100})$/.exec(h);
    if(!m)throw new HttpError(401,'unauthorized','Sign in required');
    const th=A.tokenHash(m[1]),row=Q.session.get(th),t=now();
    if(!row||row.expires_at<t){if(row)Q.delSession.run(th);throw new HttpError(401,'unauthorized','Session expired. Sign in again.')}
    Q.touch.run(t,t+cfg.sessionDays*864e5,row.sid);
    return{user:row,sid:row.sid,th};
  }
  const ipOf=req=>cfg.trustProxy?String(req.headers['x-forwarded-for']||'').split(',')[0].trim()||req.socket.remoteAddress:req.socket.remoteAddress;
  const str=(v,max)=>typeof v==='string'&&v.length<=max;

  const routes={
    'GET /v1/health':()=>({status:200,body:{ok:true,version:1,signup:cfg.allowSignup}}),
    'POST /v1/auth/signup':(req,b)=>{
      if(!cfg.allowSignup)throw new HttpError(403,'signup_disabled','Sign-ups are disabled on this server');
      const sw=signupLim.blocked('i:'+ipOf(req));if(sw)throw new HttpError(429,'rate_limited','Too many sign-ups from this address. Try again later.',{retryAfter:Math.ceil(sw/1000)});
      if(!A.validEmail(b.email))throw new HttpError(400,'invalid_email','Enter a valid email address');
      if(!A.validPassword(b.password))throw new HttpError(400,'invalid_password','Use a password of 10 to 200 characters');
      if(b.name!=null&&!str(b.name,80))throw new HttpError(400,'invalid_name','Name is too long');
      if(Q.userByEmail.get(b.email))throw new HttpError(409,'email_taken','An account with this email already exists');
      signupLim.hit('i:'+ipOf(req));
      const h=A.hashPassword(b.password,cfg.scryptN);
      const u=Q.addUser.get(b.email.trim(),(b.name||'').trim(),h.salt,h.hash,h.n,now());
      const user=Q.userById.get(u.id),token=startSession(user,b.device);
      log('info',{event:'signup',user:user.id});
      return{status:201,body:{token,user:pub(user)}};
    },
    'POST /v1/auth/login':(req,b)=>{
      const ip=ipOf(req),ek='e:'+String(b.email||'').toLowerCase().slice(0,254);
      const wait=Math.max(ipLim.blocked('i:'+ip),acctLim.blocked(ek));
      if(wait)throw new HttpError(429,'rate_limited','Too many attempts. Try again later.',{retryAfter:Math.ceil(wait/1000)});
      if(!A.validEmail(b.email)||typeof b.password!=='string'||b.password.length>200)throw new HttpError(400,'invalid_credentials','Email or password is incorrect');
      const u=Q.userByEmail.get(b.email);
      let ok=false;
      if(u)ok=A.checkPassword(b.password,u);
      else A.checkPassword(b.password,{pass_salt:dummy.salt,pass_hash:dummy.hash,pass_n:dummy.n});
      if(!ok){ipLim.hit('i:'+ip);acctLim.hit(ek);log('warn',{event:'login_failed',user:u?u.id:null});throw new HttpError(401,'invalid_credentials','Email or password is incorrect')}
      acctLim.clear(ek);
      return{status:200,body:{token:startSession(u,b.device),user:pub(u)}};
    },
    'POST /v1/auth/logout':req=>{const a=authed(req);Q.delSession.run(a.th);return{status:204}},
    'GET /v1/me':req=>{const a=authed(req),c={};Q.count.all(a.user.id).forEach(r=>c[r.kind]=r.n);return{status:200,body:{user:pub(a.user),counts:c,cursor:a.user.seq,sessions:Q.sessions.all(a.user.id).length}}},
    'PATCH /v1/me':(req,b)=>{const a=authed(req);if(!str(b.name,80))throw new HttpError(400,'invalid_name','Name must be text up to 80 characters');Q.setName.run(b.name.trim(),a.user.id);return{status:200,body:{user:pub(Q.userById.get(a.user.id))}}},
    'POST /v1/me/password':(req,b)=>{
      const a=authed(req);
      if(typeof b.current!=='string'||!A.checkPassword(b.current,a.user))throw new HttpError(403,'wrong_password','Current password is incorrect');
      if(!A.validPassword(b.next))throw new HttpError(400,'invalid_password','Use a password of 10 to 200 characters');
      const h=A.hashPassword(b.next,cfg.scryptN);Q.setPass.run(h.salt,h.hash,h.n,a.user.id);Q.delOthers.run(a.user.id,a.sid);
      return{status:204};
    },
    'DELETE /v1/me':(req,b)=>{
      const a=authed(req);
      if(typeof b.password!=='string'||!A.checkPassword(b.password,a.user))throw new HttpError(403,'wrong_password','Password is incorrect');
      Q.delUser.run(a.user.id);log('info',{event:'account_deleted',user:a.user.id});   // cascades to sessions and records
      return{status:204};
    },
    'GET /v1/me/export':req=>{
      const a=authed(req);
      const records=Q.allRecords.all(a.user.id).map(r=>({kind:r.kind,id:r.id,version:r.version,deleted:!!r.deleted,data:JSON.parse(r.data),updatedAt:r.updated_at}));
      return{status:200,headers:{'content-disposition':'attachment; filename="melune-account-export.json"'},body:{format:'melune-account-export',version:1,exportedAt:new Date(now()).toISOString(),user:pub(a.user),records}};
    },
    'POST /v1/sync':(req,b)=>{
      const a=authed(req),r=sync.run(a.user.id,b);
      if(r.error)throw new HttpError(400,r.error,r.error.replace(/_/g,' '),r.details?{details:r.details}:undefined);
      return{status:200,body:r};
    }
  };

  async function readBody(req){
    if(req.method==='GET'||(!Number(req.headers['content-length'])&&!req.headers['transfer-encoding']))return{};   // no body: nothing to parse
    if(!/^application\/json\b/i.test(req.headers['content-type']||''))throw new HttpError(415,'unsupported_media_type','Send JSON');
    const chunks=[];let n=0;
    for await(const c of req){n+=c.length;if(n>cfg.maxBody)throw new HttpError(413,'too_large','Request is too large');chunks.push(c)}
    if(!n)return{};
    try{const v=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!v||typeof v!=='object'||Array.isArray(v))throw 0;return v}catch(e){throw new HttpError(400,'invalid_json','Body must be a JSON object')}
  }
  function cors(req,res){
    const o=req.headers.origin;if(!o)return true;
    const ok=cfg.corsOrigins.includes('*')||cfg.corsOrigins.includes(o);
    if(ok){res.setHeader('Access-Control-Allow-Origin',cfg.corsOrigins.includes('*')?'*':o);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','authorization,content-type');res.setHeader('Access-Control-Allow-Methods','GET,POST,PATCH,DELETE,OPTIONS');res.setHeader('Access-Control-Max-Age','600')}
    return ok;
  }
  function serveStatic(req,res,url){
    if(!cfg.staticDir||req.method!=='GET')return false;
    let p;try{p=decodeURIComponent(url.pathname)}catch(e){throw new HttpError(400,'bad_request','Malformed address')}
    if(p.includes('\0'))throw new HttpError(400,'bad_request','Malformed address');
    if(p.endsWith('/'))p+='index.html';
    let f;
    try{
      const root=fs.realpathSync(path.resolve(cfg.staticDir));f=fs.realpathSync(path.resolve(root,'.'+p));   // realpath: a symlink may not lead out of the folder
      if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())return false;
    }catch(e){return false}
    res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});fs.createReadStream(f).pipe(res);return true;
  }

  const server=http.createServer(async(req,res)=>{
    const rid=crypto.randomBytes(6).toString('hex'),t0=now();
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
    res.setHeader('X-Request-Id',rid);
    let status=500,url;
    try{
      url=new URL(req.url,'http://x');
      if(!url.pathname.startsWith('/v1/')){
        res.removeHeader('Content-Security-Policy');
        if(serveStatic(req,res,url)){status=200;return}
        throw new HttpError(404,'not_found','Not found');
      }
      if(!cors(req,res)){throw new HttpError(403,'origin_not_allowed','This origin is not allowed')}
      if(req.method==='OPTIONS'){status=204;res.writeHead(204);return res.end()}
      const h=routes[req.method+' '+url.pathname];
      if(!h)throw new HttpError(url.pathname==='/v1/'?404:routes['GET '+url.pathname]||Object.keys(routes).some(k=>k.endsWith(' '+url.pathname))?405:404,'not_found','Not found');
      const body=await readBody(req),r=await h(req,body);
      status=r.status;
      const hd={...(r.headers||{})};
      if(r.body!==undefined){hd['content-type']='application/json; charset=utf-8';res.writeHead(status,hd);res.end(JSON.stringify(r.body))}else{res.writeHead(status,hd);res.end()}
    }catch(e){
      const he=e instanceof HttpError?e:null;status=he?he.status:500;
      if(!he)log('error',{event:'unhandled',rid,message:String(e&&e.message).slice(0,200)});
      if(!res.headersSent){
        const hd={'content-type':'application/json; charset=utf-8'};if(he&&he.extra&&he.extra.retryAfter)hd['retry-after']=String(he.extra.retryAfter);
        res.writeHead(status,hd);res.end(JSON.stringify({error:{code:he?he.code:'internal',message:he?he.message:'Something went wrong',...(he&&he.extra||{})}}));
      }
    }finally{
      log('info',{event:'request',rid,method:req.method,path:url?url.pathname:'?',status,ms:now()-t0});
    }
  });
  server.requestTimeout=30000;server.headersTimeout=15000;server.maxHeadersCount=60;
  const sweep=setInterval(()=>{Q.purge.run(now());ipLim.sweep();acctLim.sweep()},600000);sweep.unref();
  return{server,db,close:()=>new Promise(r=>{clearInterval(sweep);server.close(()=>{db.close();r()})})};
}
module.exports={createApp,HttpError};
