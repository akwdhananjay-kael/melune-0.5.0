#!/usr/bin/env node
const {load}=require('./config'),{createApp}=require('./app');
const cfg=load();const app=createApp(cfg);
app.server.listen(cfg.port,cfg.host,()=>process.stdout.write(JSON.stringify({t:new Date().toISOString(),level:'info',event:'listening',host:cfg.host,port:cfg.port,db:cfg.dbPath,signup:cfg.allowSignup})+'\n'));
process.on('unhandledRejection',e=>process.stderr.write(JSON.stringify({level:'error',event:'unhandledRejection',message:String(e&&e.message).slice(0,200)})+'\n'));
const stop=()=>app.close().then(()=>process.exit(0));process.on('SIGTERM',stop);process.on('SIGINT',stop);
