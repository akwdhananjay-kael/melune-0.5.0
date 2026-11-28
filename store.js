/* ===== MELUNE · STORE =====
   Persistence layer. IndexedDB when the browser allows it, otherwise an in-memory fallback that is
   reported honestly in Settings (nothing survives a reload in that case).
   Stores: `kv` holds one versioned state document; `blobs` holds imported audio files and artwork by key.
   Everything is local to this browser profile. Cloud sync belongs to Phase C. */
const STATE_VERSION=2;
const Store=(()=>{
  const mem={kv:new Map(),blobs:new Map()};
  let db=null,persistent=false,reason='';
  const open=()=>new Promise(res=>{
    let done=false;const fin=v=>{if(!done){done=true;res(v)}};
    setTimeout(()=>{reason='Storage did not respond';fin(false)},2500);
    try{
      if(typeof indexedDB==='undefined'){reason='IndexedDB is not available here';return fin(false)}
      const r=indexedDB.open('melune',1);
      r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('blobs'))d.createObjectStore('blobs')};
      r.onsuccess=()=>{db=r.result;db.onversionchange=()=>{try{db.close()}catch(e){}};fin(true)};
      r.onerror=()=>{reason=(r.error&&r.error.message)||'Storage is blocked';fin(false)};
      r.onblocked=()=>{reason='Storage is blocked by another tab';fin(false)};
    }catch(e){reason=e&&e.message||'Storage is blocked';fin(false)}
  });
  const req=(store,mode,fn)=>new Promise((res,rej)=>{
    try{const t=db.transaction(store,mode),s=t.objectStore(store);const r=fn(s);t.oncomplete=()=>res(r&&r.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('aborted'))}catch(e){rej(e)}
  });
  return{
    async init(){persistent=await open();return persistent},
    get persistent(){return persistent},
    get reason(){return reason},
    async getState(){
      try{return persistent?await req('kv','readonly',s=>s.get('state')):mem.kv.get('state')||null}catch(e){return null}
    },
    async putState(doc){
      try{if(persistent)await req('kv','readwrite',s=>s.put(doc,'state'));else mem.kv.set('state',doc);return true}catch(e){return false}
    },
    async getBlob(key){
      try{return persistent?await req('blobs','readonly',s=>s.get(key))||null:mem.blobs.get(key)||null}catch(e){return null}
    },
    async putBlob(key,blob){
      if(!persistent){mem.blobs.set(key,blob);return true}
      await req('blobs','readwrite',s=>s.put(blob,key));return true;   // rejects on quota errors so the caller can report them
    },
    async keys(){try{return persistent?await req('blobs','readonly',s=>s.getAllKeys()):[...mem.blobs.keys()]}catch(e){return null}},
    async delBlob(key){try{if(persistent)await req('blobs','readwrite',s=>s.delete(key));else mem.blobs.delete(key)}catch(e){}},
    async clearAll(){
      mem.kv.clear();mem.blobs.clear();
      if(persistent){try{await req('kv','readwrite',s=>s.clear());await req('blobs','readwrite',s=>s.clear())}catch(e){}}
    },
    async estimate(){
      try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();return{used:e.usage||0,quota:e.quota||0}}}catch(x){}
      return null;
    }
  };
})();

/* Debounced writer. Call Persist.soon() after any change; Persist.flush() on page hide. */
const Persist={
  t:0,ready:false,lastOk:true,
  soon(){if(!this.ready)return;clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),450)},
  async flush(){
    if(!this.ready)return;clearTimeout(this.t);
    try{this.lastOk=await Store.putState(buildState())}catch(e){this.lastOk=false}
    if(typeof Account!=='undefined')try{Account.onPersist()}catch(e){console.warn('Melune: sync check failed',e)}
  }
};
