/* ===== MELUNE · LISTENING STATISTICS =====
   Everything here is computed from real listening events (S.history) and nothing else. No sample numbers.
   - A "play" is a finished-enough listen: the entry's `done` flag (set after min(30 s, half the track)).
   - Listening time is the milliseconds actually heard, seeks excluded, counting partial listens too.
   - Demo-catalogue entries (no audio) are never counted. They are reported separately so the page can say so.
   - History keeps the latest 2000 events, so long ranges can be incomplete; `capped` tells the page.
   Pure functions: no DOM, no globals. `meta(id)` supplies {name, artist, artistKey, genre} for a track. */
const Stats=(()=>{
  const DAY=864e5;
  const RANGES={'7':7,'30':30,'365':365,all:Infinity};
  const startOfDay=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
  const dayLabel=(t,range)=>{const d=new Date(t);return range==='7'?d.toLocaleDateString('en',{weekday:'short'}):String(d.getDate())};
  const monthStart=(t,back)=>{const d=new Date(t);return new Date(d.getFullYear(),d.getMonth()-back,1).getTime()};

  function compute(history,range,meta,opts){
    opts=opts||{};const now=opts.now||Date.now(),limit=opts.limit||2000;
    const days=RANGES[range]||30,from=days===Infinity?0:startOfDay(now)-(days-1)*DAY;
    const all=(history||[]).filter(h=>h&&Number.isFinite(h.at)&&Number.isFinite(h.ms));
    const real=all.filter(h=>!h.demo),inRange=real.filter(h=>h.at>=from&&h.at<=now+DAY);
    const out={range,from,events:inRange.length,demoSkipped:all.length-real.length,capped:all.length>=limit,
      ms:0,plays:0,tracks:[],artists:[],genres:[],hours:Array(24).fill(0),buckets:[],months:[],busyHour:-1,active:false};
    const tr={},ar={},ge={};
    for(const h of inRange){
      const m=meta(h.id)||{};
      out.ms+=h.ms;if(h.done)out.plays++;
      const t=tr[h.id]||(tr[h.id]={id:h.id,name:m.name||'Unknown',artist:m.artist||'Unknown artist',plays:0,ms:0});t.ms+=h.ms;if(h.done)t.plays++;
      const ak=m.artistKey||m.artist||'Unknown artist',a=ar[ak]||(ar[ak]={key:ak,name:m.artist||'Unknown artist',plays:0,ms:0});a.ms+=h.ms;if(h.done)a.plays++;
      if(m.genre){const g=ge[m.genre]||(ge[m.genre]={name:m.genre,plays:0,ms:0});g.ms+=h.ms;if(h.done)g.plays++}
      out.hours[new Date(h.at).getHours()]+=h.ms;
    }
    const byUse=(a,b)=>b.plays-a.plays||b.ms-a.ms||a.name.localeCompare(b.name);
    out.tracks=Object.values(tr).filter(x=>x.plays>0||x.ms>=10000).sort(byUse).slice(0,5);
    out.artists=Object.values(ar).sort(byUse).slice(0,5);
    out.genres=Object.values(ge).sort((a,b)=>b.ms-a.ms||a.name.localeCompare(b.name)).slice(0,6);
    if(out.hours.some(v=>v>0)){let bi=0;out.hours.forEach((v,i)=>{if(v>out.hours[bi])bi=i});out.busyHour=bi}
    // bars: days for 7/30, calendar months for 12 months, nothing for "all"
    if(range==='7'||range==='30'){
      const n=days,b=[];for(let i=0;i<n;i++)b.push({t:startOfDay(now)-(n-1-i)*DAY,ms:0});
      for(const h of inRange){const i=Math.floor((startOfDay(h.at)-b[0].t)/DAY);if(i>=0&&i<n)b[i].ms+=h.ms}
      out.buckets=b.map(x=>({label:dayLabel(x.t,range),ms:x.ms,full:new Date(x.t).toLocaleDateString('en',{weekday:'short',day:'numeric',month:'short'})}));
    }else if(range==='365'){
      const b=[];for(let i=11;i>=0;i--)b.push({t:monthStart(now,i),ms:0});
      for(const h of inRange){const d=new Date(h.at),k=b.findIndex(x=>{const m=new Date(x.t);return m.getFullYear()===d.getFullYear()&&m.getMonth()===d.getMonth()});if(k>=0)b[k].ms+=h.ms}
      out.buckets=b.map(x=>({label:new Date(x.t).toLocaleDateString('en',{month:'short'}),ms:x.ms,full:new Date(x.t).toLocaleDateString('en',{month:'long',year:'numeric'})}));
    }
    // month summaries: last six calendar months with any listening, newest first, independent of the selected range
    for(let i=0;i<6;i++){
      const s=monthStart(now,i),e=monthStart(now,i-1),ev=real.filter(h=>h.at>=s&&h.at<e);
      if(!ev.length)continue;
      const per={};let ms=0;for(const h of ev){ms+=h.ms;const m=meta(h.id)||{},k=m.artist||'Unknown artist';per[k]=(per[k]||0)+h.ms}
      const top=Object.entries(per).sort((a,b)=>b[1]-a[1])[0];
      out.months.push({label:new Date(s).toLocaleDateString('en',{month:'long',year:'numeric'}),ms,top:top?top[0]:''});
    }
    out.active=out.events>0&&out.ms>0;
    return out;
  }
  const mins=ms=>Math.round(ms/60000);
  function hm(ms){const m=mins(ms);return{h:Math.floor(m/60),m:m%60}}
  return{compute,mins,hm,RANGES};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Stats;
