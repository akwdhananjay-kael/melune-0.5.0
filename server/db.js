/* SQLite storage (node:sqlite). Schema is versioned with PRAGMA user_version; migrations only move forward. */
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
const MIGRATIONS=[
`CREATE TABLE users(
   id INTEGER PRIMARY KEY,
   email TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK(length(email) BETWEEN 3 AND 254),
   name TEXT NOT NULL DEFAULT '' CHECK(length(name)<=80),
   pass_salt BLOB NOT NULL, pass_hash BLOB NOT NULL, pass_n INTEGER NOT NULL,
   created_at INTEGER NOT NULL,
   seq INTEGER NOT NULL DEFAULT 0
 );
 CREATE TABLE sessions(
   id INTEGER PRIMARY KEY,
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   token_hash BLOB NOT NULL UNIQUE,
   device TEXT NOT NULL DEFAULT '' CHECK(length(device)<=80),
   created_at INTEGER NOT NULL, last_used INTEGER NOT NULL, expires_at INTEGER NOT NULL
 );
 CREATE INDEX sessions_user ON sessions(user_id);
 CREATE TABLE records(
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   kind TEXT NOT NULL CHECK(kind IN ('playlist','like','saved','follow','settings','listen')),
   id TEXT NOT NULL CHECK(length(id) BETWEEN 1 AND 120),
   version INTEGER NOT NULL CHECK(version>=1),
   deleted INTEGER NOT NULL DEFAULT 0 CHECK(deleted IN (0,1)),
   data TEXT NOT NULL DEFAULT 'null' CHECK(length(data)<=65536),
   seq INTEGER NOT NULL,
   updated_at INTEGER NOT NULL, device TEXT NOT NULL DEFAULT '',
   PRIMARY KEY(user_id,kind,id)
 );
 CREATE INDEX records_seq ON records(user_id,seq);`
];
function open(file){
  if(file!==':memory:')fs.mkdirSync(path.dirname(path.resolve(file)),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec('PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000;');
  let v=db.prepare('PRAGMA user_version').get().user_version;
  for(;v<MIGRATIONS.length;v++){db.exec('BEGIN');try{db.exec(MIGRATIONS[v]);db.exec('PRAGMA user_version='+(v+1));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
  return db;
}
const tx=(db,fn)=>{db.exec('BEGIN IMMEDIATE');try{const r=fn();db.exec('COMMIT');return r}catch(e){try{db.exec('ROLLBACK')}catch(_){}throw e}};
module.exports={open,tx,SCHEMA_VERSION:MIGRATIONS.length};
