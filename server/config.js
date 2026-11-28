/* Server configuration. Everything comes from environment variables; see .env.example. No secrets are stored in code. */
const int=(v,d,min,max)=>{const n=parseInt(v,10);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):d};
function load(env=process.env){
  return{
    port:int(env.PORT,8787,0,65535),
    host:env.HOST||'127.0.0.1',
    dbPath:env.MELUNE_DB_PATH||'./data/melune.db',
    corsOrigins:(env.MELUNE_CORS_ORIGINS||'').split(',').map(s=>s.trim()).filter(Boolean),   // explicit allowlist; '*' only if you set it
    allowSignup:(env.MELUNE_ALLOW_SIGNUP||'true')!=='false',
    sessionDays:int(env.MELUNE_SESSION_DAYS,30,1,365),
    trustProxy:env.MELUNE_TRUST_PROXY==='true',
    maxBody:int(env.MELUNE_MAX_BODY_BYTES,1048576,1024,16777216),
    staticDir:env.MELUNE_STATIC_DIR||'',
    scryptN:int(env.MELUNE_SCRYPT_N,16384,1024,1048576),     // lowered only in tests
    loginMax:int(env.MELUNE_LOGIN_MAX_ATTEMPTS,5,1,100),
    signupMax:int(env.MELUNE_SIGNUP_MAX_PER_HOUR,20,1,10000),
    loginWindowMs:int(env.MELUNE_LOGIN_WINDOW_SECONDS,900,1,86400)*1000,
    logLevel:env.MELUNE_LOG_LEVEL||'info'
  };
}
module.exports={load};
