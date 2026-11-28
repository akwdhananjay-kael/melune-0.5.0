/* Versioned record sync.
   Each record is (kind, id) with an integer version. A client pushes a change with the version it last saw (`base`).
   - base == server version  -> accepted, version+1
   - otherwise               -> CONFLICT, nothing is overwritten; the server copy is returned for the client to resolve
   - same content again      -> accepted without a bump (so retries after a dropped connection are safe)
   Deletes are tombstones so that other devices learn about them. `listen` records are append-only and immutable (they can be deleted, never edited). */
const KINDS=['playlist','like','saved','follow','settings','listen'];
const ID=/^[A-Za-z0-9_.:\-]{1,120}$/;
const isStr=(v,max)=>typeof v==='string'&&v.length<=max;
const isInt=v=>Number.isInteger(v)&&v>=0&&v<=9e15;
function validData(kind,d){
  switch(kind){
    case 'like':case 'saved':case 'follow':return d==null||(typeof d==='object'&&!Array.isArray(d)&&Object.keys(d).length===0);
    case 'playlist':return !!d&&typeof d==='object'&&isStr(d.name,120)&&(d.desc==null||isStr(d.desc,500))&&Array.isArray(d.tracks)&&d.tracks.length<=5000&&d.tracks.every(x=>isStr(x,120))&&(d.art==null||isStr(d.art,60));
    case 'settings':return !!d&&typeof d==='object'&&!Array.isArray(d)&&JSON.stringify(d).length<=60000;
    case 'listen':return !!d&&isStr(d.track,120)&&isInt(d.at)&&isInt(d.ms)&&typeof d.done==='boolean';
  }
  return false;
}
function validChange(c){
  if(!c||typeof c!=='object')return 'not an object';
  if(!KINDS.includes(c.kind))return 'unknown kind';
  if(typeof c.id!=='string'||!ID.test(c.id))return 'bad id';
  if(!isInt(c.base))return 'bad base version';
  if(typeof c.deleted!=='boolean')return 'bad deleted flag';
  if(!c.deleted&&!validData(c.kind,c.data))return 'bad data for '+c.kind;
  if(!c.deleted&&c.data!=null&&JSON.stringify(c.data).length>60000)return 'record too large';
  return null;
}
const canon=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,key)=>(o[key]=x[key],o),{}):x);
const rowOut=r=>({kind:r.kind,id:r.id,version:r.version,deleted:!!r.deleted,data:JSON.parse(r.data),seq:r.seq});

function createSync(db,tx,now=Date.now){
  const get=db.prepare('SELECT * FROM records WHERE user_id=? AND kind=? AND id=?');
  const ins=db.prepare('INSERT INTO records(user_id,kind,id,version,deleted,data,seq,updated_at,device) VALUES(?,?,?,?,?,?,?,?,?)');
  const upd=db.prepare('UPDATE records SET version=?,deleted=?,data=?,seq=?,updated_at=?,device=? WHERE user_id=? AND kind=? AND id=?');
  const bump=db.prepare('UPDATE users SET seq=seq+1 WHERE id=? RETURNING seq');
  const since=db.prepare('SELECT * FROM records WHERE user_id=? AND seq>? ORDER BY seq LIMIT ?');
  const head=db.prepare('SELECT seq FROM users WHERE id=?');
  function push(userId,device,c){
    const ex=get.get(userId,c.kind,c.id),data=c.deleted?'null':canon(c.data==null?{}:c.data),t=now();
    if(!ex){
      if(c.deleted){const seq=bump.get(userId).seq;ins.run(userId,c.kind,c.id,1,1,'null',seq,t,device);return{ok:{kind:c.kind,id:c.id,version:1,seq}}}
      const seq=bump.get(userId).seq;ins.run(userId,c.kind,c.id,1,0,data,seq,t,device);return{ok:{kind:c.kind,id:c.id,version:1,seq}};
    }
    const same=!!ex.deleted===c.deleted&&(c.deleted||ex.data===data);
    if(c.kind==='listen'&&!c.deleted){return{ok:{kind:c.kind,id:c.id,version:ex.version,seq:ex.seq,...(ex.deleted?{deleted:true}:{})}}}   // `deleted` tells a stale device the event was removed    // append-only: never changes
    if(same&&ex.version>=c.base)return{ok:{kind:c.kind,id:c.id,version:ex.version,seq:ex.seq}};   // retry of something already applied
    if(c.base!==ex.version)return{conflict:rowOut(ex)};
    const seq=bump.get(userId).seq;
    upd.run(ex.version+1,c.deleted?1:0,c.deleted?'null':data,seq,t,device,userId,c.kind,c.id);
    return{ok:{kind:c.kind,id:c.id,version:ex.version+1,seq}};
  }
  /* body: { device, cursor, changes:[...] }.  Returns applied, conflicts, and everything newer than `cursor` from other writers. */
  function run(userId,body){
    const device=isStr(body.device,80)?body.device:'';
    const cursor=isInt(body.cursor)?body.cursor:0;
    const changes=Array.isArray(body.changes)?body.changes:[];
    if(changes.length>500)return{error:'too_many_changes'};
    const bad=[];changes.forEach((c,i)=>{const e=validChange(c);if(e)bad.push({index:i,error:e})});
    if(bad.length)return{error:'invalid_changes',details:bad.slice(0,20)};
    const applied=[],conflicts=[];
    tx(()=>{for(const c of changes){const r=push(userId,device,c);if(r.ok)applied.push(r.ok);else conflicts.push(r.conflict)}});
    const mine=new Set(applied.map(a=>a.kind+'\u0000'+a.id));
    const rows=since.all(userId,cursor,501);
    const more=rows.length>500;if(more)rows.length=500;
    const pull=rows.map(rowOut).filter(r=>!mine.has(r.kind+'\u0000'+r.id)||r.seq>(applied.find(a=>a.kind===r.kind&&a.id===r.id)||{seq:0}).seq);
    const next=more?rows[rows.length-1].seq:head.get(userId).seq;
    return{applied,conflicts,pull,cursor:next,more};
  }
  return{run,KINDS,validChange};
}
module.exports={createSync,validChange,validData,KINDS};
