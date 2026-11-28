/* ===== MELUNE · SHARED · RIGHTS =====
   One pure function decides whether a recording may be streamed or taken offline, for a given territory and time.
   The browser uses it to grey out unavailable tracks; the backend (Phase E) uses the SAME function to refuse playback
   authorisations. A client check is a courtesy. The server check is the one that counts.

   Rights record (supplied by a provider or by a licence you configured; Melune never invents one):
     { provider, recording:bool, composition:'cleared'|'not_required'|'unknown'|'missing',
       stream:bool, offline:bool, territories:{allow:[ISO2]|null, deny:[ISO2]}, from:ISO|null, to:ISO|null,
       own:bool (the listener's own files), demo:bool (sample data with no audio) }
   A self-hosted server has no rights to any music by default: a track with no rights record is NOT playable. */
const Rights=(()=>{
  const MSG={
    unknown:'No rights information for this track',
    no_recording:'The recording is not licensed for this source',
    no_composition:'The composition (publishing) rights are not cleared',
    not_yet:'Not available yet',
    expired:'The licence for this track has expired',
    region:'Not available in your region',
    region_unknown:'Your region could not be determined, so availability cannot be confirmed',
    no_stream:'This source does not allow streaming this track',
    no_offline:'This source does not allow offline use of this track'
  };
  const up=s=>String(s||'').trim().toUpperCase();
  const time=v=>{if(v==null||v==='')return null;const t=typeof v==='number'?v:Date.parse(v);return Number.isFinite(t)?t:NaN};
  /* want: 'stream' | 'offline'.  ctx: { now, territory } */
  function check(r,ctx={},want='stream'){
    const no=(state,extra)=>Object.assign({ok:false,state,reason:MSG[state]},extra||{});
    if(!r||typeof r!=='object')return no('unknown');
    if(r.own)return{ok:true,state:'available',reason:'',own:true};          // the listener's own files: no licence claims are made
    if(r.demo)return{ok:true,state:'demo',reason:'Sample entry with no audio',noAudio:true};
    if(r.recording!==true)return no('no_recording');
    if(r.composition==='missing'||r.composition==null)return no('no_composition');
    const now=ctx.now==null?Date.now():time(ctx.now),from=time(r.from),to=time(r.to);
    if(Number.isNaN(from)||Number.isNaN(to)||Number.isNaN(now))return no('unknown');   // a malformed licence never counts as valid
    if(from!=null&&now<from)return no('not_yet',{availableFrom:r.from});
    if(to!=null&&now>to)return no('expired',{expiredAt:r.to});
    const t=r.territories;
    if(t){
      const deny=(t.deny||[]).map(up),allow=t.allow?t.allow.map(up):null,here=up(ctx.territory);
      if(allow||deny.length){
        if(!here)return no('region_unknown');
        if(deny.includes(here)||(allow&&!allow.includes(here)))return no('region');
      }
    }
    if(want==='offline'){if(r.offline!==true)return no('no_offline')}
    else if(r.stream!==true)return no('no_stream');
    return{ok:true,state:'available',reason:'',expiresAt:to};
  }
  const local=()=>({provider:'local',own:true,recording:true,composition:'not_required',stream:true,offline:true});
  const demo=()=>({provider:'demo',demo:true,recording:false,composition:'missing',stream:false,offline:false});
  return{check,local,demo,MSG};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Rights;
