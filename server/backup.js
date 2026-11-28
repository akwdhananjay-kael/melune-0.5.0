#!/usr/bin/env node
/* Online backup + verification: VACUUM INTO a new file, then PRAGMA integrity_check and a row-count comparison on the copy.
   usage: node server/backup.js <dest.db>   (uses MELUNE_DB_PATH) */
const {DatabaseSync}=require('node:sqlite'),fs=require('node:fs');
function backup(src,dest){
  if(fs.existsSync(dest))throw new Error('Destination exists; refusing to overwrite: '+dest);
  const a=new DatabaseSync(src);a.exec('VACUUM INTO \''+dest.replace(/'/g,"''")+'\'');
  const count=(d)=>({users:d.prepare('SELECT COUNT(*) n FROM users').get().n,records:d.prepare('SELECT COUNT(*) n FROM records').get().n});
  const before=count(a);a.close();
  const b=new DatabaseSync(dest,{readOnly:true});
  const ic=b.prepare('PRAGMA integrity_check').get().integrity_check,after=count(b),ver=b.prepare('PRAGMA user_version').get().user_version;b.close();
  const ok=ic==='ok'&&before.users===after.users&&before.records===after.records;
  if(!ok){fs.rmSync(dest,{force:true});throw new Error('Backup verification failed: integrity='+ic+' counts '+JSON.stringify(before)+' vs '+JSON.stringify(after))}
  return{dest,integrity:ic,schema:ver,...after};
}
if(require.main===module){
  try{const r=backup(process.env.MELUNE_DB_PATH||'./data/melune.db',process.argv[2]);console.log(JSON.stringify({event:'backup_ok',...r}))}catch(e){console.error(JSON.stringify({event:'backup_failed',message:e.message}));process.exit(1)}
}
module.exports={backup};
