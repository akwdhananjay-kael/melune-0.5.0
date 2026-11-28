/* ===== MELUNE · SHARED · CATALOGUE =====
   Normalisation and identity rules for the unified catalogue. Pure functions, no DOM, usable from the browser and Node.

   Entities (kept separate on purpose):
     Work       a composition.  Identified by ISWC when known.            (rights: publishing)
     Recording  one specific performance/mix.  Identified by ISRC.        (rights: master)
     Release    an album/single/edition.  Identified by provider ids / MBID.
     Artist     identified by provider ids / MBID.
     Source     where audio can come from (a Blob, a provider stream) and under which Rights. A recording can have many.
   Two recordings are NEVER merged because their titles match. They are the same recording only when their ISRCs match
   or they are the same (provider, ref) pair. Everything else is at most "related" (another version of the same title). */
const Catalogue=(()=>{
  const TYPES=['original','live','remix','remaster','acoustic','alternate'];
  const TYPE_LABEL={original:'Original recording',live:'Live recording',remix:'Remix',remaster:'Remaster',acoustic:'Acoustic version',alternate:'Alternate version'};
  const strip=s=>String(s==null?'':s).normalize('NFKD').replace(/[̀-ͯ]/g,'');
  const norm=s=>strip(s).toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();

  /* ----- identifiers ----- */
  function isrc(s){
    const v=String(s==null?'':s).replace(/[\s-]/g,'').toUpperCase().replace(/^ISRC:?/,'');
    return /^[A-Z]{2}[A-Z0-9]{3}\d{2}\d{5}$/.test(v)?v:null;
  }
  const isrcFmt=v=>v?v.slice(0,2)+'-'+v.slice(2,5)+'-'+v.slice(5,7)+'-'+v.slice(7):'';
  /* ISWC: T + 9 digits + check digit. Check = (10 - (1 + sum(d_i * i)) mod 10) mod 10, i = 1..9 */
  function iswc(s){
    const v=String(s==null?'':s).replace(/[\s.\-]/g,'').toUpperCase().replace(/^ISWC:?/,'');
    if(!/^T\d{10}$/.test(v))return null;
    let sum=1;for(let i=1;i<=9;i++)sum+=i*(+v[i]);
    return (10-sum%10)%10===+v[10]?v:null;
  }
  const iswcFmt=v=>v?v[0]+'-'+v.slice(1,4)+'.'+v.slice(4,7)+'.'+v.slice(7,10)+'-'+v[10]:'';
  const mbid=s=>{const v=String(s==null?'':s).trim().toLowerCase();return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)?v:null};
  /* a search box value that is itself an identifier searches by that identifier */
  function idQuery(q){
    const s=String(q||'').trim();if(!s)return null;
    const m=mbid(s);if(m)return{kind:'mbid',value:m};
    const w=iswc(s);if(w&&/^(iswc|t)/i.test(s))return{kind:'iswc',value:w};
    const i=isrc(s);if(i&&(/^isrc/i.test(s)||/^[A-Za-z]{2}-?[A-Za-z0-9]{3}-?\d{2}-?\d{5}$/.test(s)))return{kind:'isrc',value:i};
    return null;
  }

  /* ----- titles and recording types -----
     Only text in brackets or after " - " is read as version information, so "Live and Let Die" stays an original. */
  const RULES=[
    ['live',/\b(live|in concert|unplugged live|recorded live)\b/i],
    ['remix',/\b(remix|remixed|rework|re-?edit|vip mix|dub mix|club mix)\b/i],
    ['remaster',/\bremaster(ed)?\b/i],
    ['acoustic',/\b(acoustic|unplugged|stripped)\b/i],
    ['alternate',/\b(demo|alt\.?|alternate|alternative|version|take \d+|mix|edit|radio edit|extended|instrumental|mono|stereo|single version|album version|deluxe|reprise|session)\b/i]
  ];
  function groups(title){
    const out=[],t=String(title||'');let m;
    const re=/\(([^)]*)\)|\[([^\]]*)\]/g;
    while((m=re.exec(t)))out.push(m[1]||m[2]||'');
    const d=t.match(/\s[-–—]\s([^-–—]+)$/);if(d)out.push(d[1]);
    return out;
  }
  function classify(title,hint){
    if(hint&&TYPES.includes(hint))return hint;
    const g=groups(title).join(' | ');
    if(g)for(const[t,re]of RULES)if(re.test(g))return t;
    return 'original';
  }
  /* "Auld Lang Syne (Harbor Version)" -> { base:'Auld Lang Syne', version:'Harbor Version', type:'alternate' } */
  function parseTitle(title,hint){
    const raw=String(title||'').trim();
    const type=classify(raw,hint);
    let base=raw,ver='';
    const m=raw.match(/^(.*?)\s*(?:\(([^)]*)\)|\[([^\]]*)\]|\s[-–—]\s([^-–—]+))\s*$/);
    if(m&&type!=='original'){base=m[1].trim()||raw;ver=(m[2]||m[3]||m[4]||'').trim()}
    return{base,version:ver,type,label:TYPE_LABEL[type]};
  }

  /* ----- unified records ----- */
  /* raw: { id, title, artists:[{id?,name,mbid?}], album:{id?,title,year?,mbid?}, isrc, iswc, genres, durationMs, recordingType, trackNo, discNo, explicit }
     source: { provider, ref } */
  function recording(raw,source){
    raw=raw||{};const pt=parseTitle(raw.title,raw.recordingType);
    const artists=(raw.artists||[]).filter(a=>a&&a.name).map(a=>({id:a.id||null,name:String(a.name),mbid:mbid(a.mbid)}));
    const src={provider:String(source&&source.provider||'unknown'),ref:String(source&&source.ref!=null?source.ref:raw.id||'')};
    return{
      kind:'recording',
      id:raw.id||src.provider+':'+src.ref,
      title:String(raw.title||'').trim(),baseTitle:pt.base,version:pt.version,recordingType:pt.type,
      isrc:isrc(raw.isrc),iswc:iswc(raw.iswc),mbid:mbid(raw.mbid),
      artists,primaryArtist:artists[0]?artists[0].name:'',
      album:raw.album?{id:raw.album.id||null,title:String(raw.album.title||''),year:raw.album.year||null,mbid:mbid(raw.album.mbid)}:null,
      genres:(raw.genres||[]).map(String),durationMs:Math.max(0,Math.round(+raw.durationMs||0)),
      trackNo:raw.trackNo||null,discNo:raw.discNo||null,explicit:!!raw.explicit,
      source:src,rights:raw.rights||null
    };
  }
  /* identity of a recording across sources */
  function recordingKey(r){return r.isrc?'isrc:'+r.isrc:'src:'+r.source.provider+':'+r.source.ref}
  function sameRecording(a,b){
    if(!a||!b)return false;
    if(a.isrc&&b.isrc)return a.isrc===b.isrc;
    return a.source&&b.source&&a.source.provider===b.source.provider&&a.source.ref===b.source.ref&&a.source.ref!=='';
  }
  /* other recordings with the same base title and artist. Related, never merged. */
  function related(r,list){
    const bt=norm(r.baseTitle||r.title),ar=norm(r.primaryArtist);
    return list.filter(o=>o!==r&&!sameRecording(r,o)&&norm(o.baseTitle||o.title)===bt&&norm(o.primaryArtist)===ar);
  }
  /* merging results from several providers: identical ISRC (or same provider+ref) collapses to one recording with several sources;
     same title with different/no ISRC stays separate. */
  function mergeResults(list){
    const out=[],by=new Map();
    list.forEach(r=>{
      const k=recordingKey(r),have=by.get(k);
      if(have){have.sources.push(r.source);return}
      const c=Object.assign({},r,{sources:[r.source]});by.set(k,c);out.push(c);
    });
    return out;
  }
  return{TYPES,TYPE_LABEL,norm,isrc,isrcFmt,iswc,iswcFmt,mbid,idQuery,classify,parseTitle,recording,recordingKey,sameRecording,related,mergeResults};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Catalogue;
