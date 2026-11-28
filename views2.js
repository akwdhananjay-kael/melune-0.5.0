/* ===== MELUNE · VIEWS (2/2) =====
   Settings (all categories) · Equalizer · Appearance · Profile · About · Statistics · Now Playing · modals */
const rIco=i=>i?`<span class="ico">${ic(i)}</span>`:'';
function rToggle(k,label,desc,icon,dis){const on=!!S.set[k];return `<div class="srow">${rIco(icon)}<span class="tx"><b id="l-${k}">${label}</b>${desc?`<span>${desc}</span>`:''}</span><button class="sw" role="switch" aria-checked="${on}" aria-labelledby="l-${k}" data-act="tog" data-k="${k}"${dis?' disabled':''}></button></div>`}
function rSeg(k,label,opts,desc){return `<div class="srow col"><span class="tx"><b>${label}</b>${desc?`<span>${desc}</span>`:''}</span><div class="seg" role="group" aria-label="${esc(label)}">${opts.map(([v,l])=>`<button aria-pressed="${S.set[k]===v}" data-act="seg" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`}
function rRange(k,label,min,max,step,unit,desc,dis){const v=S.set[k];return `<div class="srow col"${dis?' style="opacity:.5"':''}><span class="row between"><b id="l-${k}">${label}</b><span class="val num" data-val="${k}">${v}${unit}</span></span>${desc?`<span class="t3" style="display:block">${desc}</span>`:''}<input type="range" class="rng" min="${min}" max="${max}" step="${step}" value="${v}" aria-labelledby="l-${k}" data-input="range" data-k="${k}" data-u="${unit}"${dis?' disabled':''} style="--p:${((v-min)/(max-min)*100).toFixed(1)}%"></div>`}
function rLink(icon,title,desc,route,val){return `<button class="srow" data-act="go" data-r="${route}">${rIco(icon)}<span class="tx"><b>${title}</b><span>${desc}</span></span>${val?`<span class="val">${val}</span>`:''}${ic('chr')}</button>`}
function rSwatches(k,label,list){const cur=String(S.set[k]).toLowerCase();return `<div class="srow col"><span class="tx"><b>${label}</b></span><div class="swatches">${list.map(([n,c])=>`<button class="swatch" style="background:${c}" aria-pressed="${cur===c}" aria-label="${n}" data-act="color" data-k="${k}" data-v="${c}"></button>`).join('')}<label class="swatch" style="background:conic-gradient(red,yellow,lime,aqua,blue,magenta,red);overflow:hidden;display:block" title="Custom colour"><span class="sr">Custom colour</span><input type="color" aria-label="Custom colour for ${label}" value="${S.set[k]}" data-input="color" data-k="${k}" style="opacity:0;width:100%;height:100%;cursor:pointer"></label></div></div>`}
const grp=rows=>`<div class="card sg">${rows}</div>`;
const sec=(t,rows,note)=>`<section><h2 class="eyebrow" style="margin:0 6px 8px">${t}</h2>${grp(rows)}${note?`<p class="t3" style="margin:8px 8px 0">${note}</p>`:''}</section>`;
const PART2='Part 2';

/* ---------- SETTINGS HOME ---------- */
const SET_INDEX=[
 ['Profile information','Display name and avatar','user','prefs-account','Account & Profile','name avatar profile photo'],
 ['Account preferences','Greeting and profile options','user','prefs-account','Account & Profile','greeting home statistics'],
 ['Connected accounts','Sign-in and linked services','link','prefs-account','Account & Profile','sign in login connect scrobble sync'],
 ['Connected providers','Device storage, servers','server','prefs-sources','Music Sources','provider local files server'],
 ['Source preferences','Search and order','server','prefs-sources','Music Sources','search order include badge'],
 ['Connection status','Active, off, not connected','server','prefs-sources','Music Sources','status connection'],
 ['Themes','Preset looks','palette','prefs-background','Background & Personalization','theme preset midnight ocean daylight'],
 ['Accent colors','Highlight colour','palette','prefs-background','Background & Personalization','accent colour color highlight'],
 ['Wallpapers','Atmospheric backgrounds','palette','prefs-background','Background & Personalization','wallpaper background aurora ocean dusk'],
 ['Background effects','Grain, glow, album tint','palette','prefs-background','Background & Personalization','grain glow tint effects'],
 ['Streaming quality','Quality on mobile data','speaker','prefs-playback','Playback & Streaming','quality bitrate data streaming'],
 ['Crossfade','Blend between tracks','speaker','prefs-playback','Playback & Streaming','crossfade fade'],
 ['Gapless playback','No silence between tracks','speaker','prefs-playback','Playback & Streaming','gapless'],
 ['Audio output','Speaker, headphones, Bluetooth','speaker','prefs-playback','Playback & Streaming','output bluetooth headphones'],
 ['Privacy controls','Listening history and personalisation','shield','prefs-privacy','Privacy & Security','privacy history pause personalisation'],
 ['Data permissions','Storage and notifications','shield','prefs-privacy','Privacy & Security','permission storage notification'],
 ['Clear listening history','Delete play history','shield','prefs-privacy','Privacy & Security','clear delete history'],
 ['Export or delete my data','Copy a JSON export, reset','shield','prefs-privacy','Privacy & Security','export delete data reset'],
 ['Cache management','Clear cached data','db','prefs-storage','Storage & Data','cache clear'],
 ['Storage usage','What takes space','db','prefs-storage','Storage & Data','storage usage space'],
 ['Backup and restoration','Settings and library backup','db','prefs-storage','Storage & Data','backup restore'],
 ['About Melune','Version, credits, open source','info','about','About Melune','version credits licence open source developer ideators'],
 ['Appearance','Theme, glass, corner radius','palette','prefs-appearance','Appearance','dark light black pure glass glassmorphism blur transparency opacity corner radius preview'],
 ['Equalizer','10-band equalizer','eq','prefs-eq','Audio','eq bass treble band preamp'],
 ['Audio quality & enhancements','Normalisation and more','speaker','prefs-audio','Audio','quality normalise mono silence enhancement'],
 ['Player','Artwork, Melune Pulse, lyrics','disc','prefs-player','Player','player artwork pulse lyrics controls'],
 ['Listening statistics','Sample insights','chart','stats','Profile','stats listening time top artists']
];
function prefsBody(){
  const q=S.setQ.trim().toLowerCase();
  if(q){
    const toks=q.split(/\s+/),hits=SET_INDEX.filter(r=>{const s=(r[0]+' '+r[1]+' '+r[4]+' '+r[5]).toLowerCase();return toks.every(t=>s.includes(t))});
    return hits.length?grp(hits.map(r=>rLink(r[2],hl(r[0],q),esc(r[4])+' · '+esc(r[1]),r[3])).join('')):emptyState('search','No settings found','Nothing matches “'+esc(S.setQ)+'”. Try “theme”, “equalizer” or “cache”.');
  }
  const n=S.set.displayName||'Listener';
  return `<button class="card row" style="padding:14px;width:100%" data-act="go" data-r="profile" aria-label="Open profile">${artEl('av'+S.set.avatar,'round','').replace('class="art','style="width:58px" class="art')}<span class="grow"><span class="t1" style="display:block;font-size:16px">${esc(n)}</span><span class="t2" style="display:block">${S.acct?(S.acct.token?'Melune account · '+esc(S.acct.user.email):'Melune account · signed out'):'Local profile · not signed in'}</span></span>${ic('chr')}</button>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Quick access</h2><div class="qa">
   ${[['palette','Appearance','Theme, glass, corners','prefs-appearance'],['speaker','Audio','Equalizer and quality','prefs-audio'],['disc','Player','Artwork, Pulse, lyrics','prefs-player'],['server','Music Sources','Providers and status','prefs-sources']].map(x=>`<button class="qac" data-act="go" data-r="${x[3]}"><span class="ico">${ic(x[0])}</span><span><b style="display:block">${x[1]}</b><small>${x[2]}</small></span></button>`).join('')}</div></section>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Personal</h2>${grp(rLink('user','Account &amp; Profile','Profile information, account preferences, connected accounts','prefs-account')+rLink('server','Music Sources','Connected providers, source preferences, connection status','prefs-sources')+rLink('palette','Background &amp; Personalization','Themes, accent colors, wallpapers, background effects','prefs-background'))}</section>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">App</h2>${grp(rLink('speaker','Playback &amp; Streaming','Quality, crossfade, gapless playback, audio output','prefs-playback')+rLink('shield','Privacy &amp; Security','Privacy controls, data permissions, history, export and deletion','prefs-privacy')+rLink('db','Storage &amp; Data','Cache management, storage usage, backup and restoration','prefs-storage')+rLink('info','About Melune','Version, credits, open-source information','about'))}</section>`;
}
function vPrefs(){return `<div class="vw"><h1 class="h1" tabindex="-1" data-h1>Settings</h1><div class="sbox">${ic('search')}<input id="setq" type="search" placeholder="Search settings" value="${esc(S.setQ)}" aria-label="Search settings" autocomplete="off" data-input="setq"></div><div id="setc" style="display:flex;flex-direction:column;gap:22px">${prefsBody()}</div></div>`}

/* ---------- ACCOUNT ---------- */
function vPrefsAccount(){
  return `<div class="vw">${subHead('Account & Profile')}
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Profile information</h2><div class="card sg"><div class="srow">${artEl('av'+S.set.avatar,'round','').replace('class="art','style="width:56px" class="art')}<span class="tx"><b>${esc(S.set.displayName||'Listener')}</b><span>Display name shown on Home and Profile</span></span><button class="btn btn-g btn-s" data-act="editname">${ic('edit')} Edit</button></div>
   <div class="srow col"><span class="tx"><b>Avatar</b><span>Choose a generated avatar</span></span><div class="swatches">${AVATARS.map((a,i)=>`<button class="swatch" style="padding:0;overflow:hidden" aria-pressed="${S.set.avatar===i}" aria-label="Avatar ${i+1}" data-act="avatar" data-i="${i}"><span class="art ${A('av'+i)} round" style="width:100%;display:block"></span></button>`).join('')}</div></div></div></section>
  ${sec('Account preferences',rToggle('greeting','Personal greeting','Show a time-of-day greeting with your name on Home.','user')+rToggle('showStats','Statistics on profile','Show listening statistics tiles on your Profile.','chart'))}
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Melune account</h2>${Account.section()}</section>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Other connected accounts</h2><div class="card sg"><div class="srow">${rIco('link')}<span class="tx"><b>Scrobbling service</b><span>Share what you play with a listening-history service.</span></span><button class="btn btn-g btn-s" disabled aria-disabled="true">Not available yet</button></div></div>
   <p class="t3" style="margin:8px 8px 0">No scrobbling service is built in. Music providers are managed under Music Sources.</p></section></div>`;
}

/* ---------- MUSIC SOURCES ---------- */
function vPrefsSources(){
  const n=S.srcs.length;
  return `<div class="vw">${subHead('Music Sources')}
  <p class="sub" style="margin-top:-8px">Choose where Melune looks for music. Local files you import are real and play offline. The built-in demo catalogue is sample data with no audio. No online provider is connected.</p>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Your region</h2><div class="card sg"><div class="srow"><span class="tx"><b>Region</b><span>${S.set.region?esc(S.set.region)+' · used to check whether a provider track is licensed where you are.':'Not set. Tracks that are licensed only in certain countries stay unavailable until you set it. Melune never detects your location.'}</span></span><button class="btn btn-g btn-s" data-act="editregion">${S.set.region?'Change':'Set region'}</button></div></div></section>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Connected providers</h2><div class="card sg">${S.srcs.map((s,i)=>{
    const un=s.status==='unavailable';
    return `<div class="srow col"><div class="row"><span class="ico" style="width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:rgba(var(--wa),.13);color:var(--accent-t)">${ic(s.id==='dev'?'phone':s.id==='cat'?'db':'server')}</span><span class="tx grow"><b style="display:block">${esc(s.n)}</b><span style="display:block;color:var(--fg2);font-size:12.5px">${esc(s.kind)}${s.id==='dev'?' · '+plural(LOCAL.length,'track'):''}</span><span class="t3" style="display:block">${esc(Sources.capLine(s.id))}</span></span>${srcBadge(s)}</div>
    <div class="row wrap" style="gap:8px">
     ${un?`<button class="btn btn-g btn-s" disabled aria-disabled="true">Connect · ${PART2}</button>`:`<button class="sw" role="switch" aria-checked="${s.enabled}" aria-label="Enable ${esc(s.n)}" data-act="srctog" data-id="${s.id}"${s.lock?' disabled':''}></button><span class="t3">${s.lock?'Always on':s.enabled?'Enabled':'Disabled'}</span>`}
     <span class="grow"></span>
     ${s.id==='dev'?`<button class="btn btn-g btn-s" data-act="addfiles"${s.enabled&&!S.imp?'':' disabled'}>${ic('plus')} Add files</button><button class="btn btn-g btn-s" data-act="addfolder"${s.enabled&&!S.imp?'':' disabled'}>${ic('folder')} Add folder</button>`:''}
     <button class="ib sm" data-act="srcmove" data-i="${i}" data-d="-1" aria-label="Move ${esc(s.n)} up"${i===0?' disabled':''}>${ic('up')}</button><button class="ib sm" data-act="srcmove" data-i="${i}" data-d="1" aria-label="Move ${esc(s.n)} down"${i===n-1?' disabled':''}>${ic('down')}</button></div></div>`}).join('')}</div></section>
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Source preferences</h2><div class="card sg">${S.srcs.filter(s=>s.status!=='unavailable').map(s=>`<div class="srow"><span class="tx"><b id="sp-${s.id}">Include ${esc(s.n)} in search</b><span>Results from this source appear in Search.</span></span><button class="sw" role="switch" aria-checked="${s.search&&s.enabled}" aria-labelledby="sp-${s.id}" data-act="srcsearch" data-id="${s.id}"${s.enabled?'':' disabled'}></button></div>`).join('')}${rToggle('srcBadges','Show source badges','Mark local files with a “Local” badge in track lists.')}</div></section></div>`;
}

/* ---------- BACKGROUND & PERSONALIZATION / APPEARANCE ---------- */
function themeRows(){
  return rSeg('theme','Theme',[['dark','Dark'],['light','Light'],['system','Match device']],'Dark is the default Melune look.')+rSeg('base','Dark background',[['black','Pure black'],['navy','Midnight navy']],'Pure black (#000000) is the default. Midnight navy is the earlier blue-black look. Used by the Dark theme and by Match device when your device is dark.');
}
function vPrefsBackground(){
  const cp=THEME_PRESETS;
  return `<div class="vw">${subHead('Background & Personalization')}
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Themes</h2><div class="wps">${cp.map(p=>{const on=S.set.theme===p.theme&&S.set.accent===p.accent&&S.set.wp===p.wp&&(p.theme==='light'||(S.set.base||'black')===(p.base||'black'));const w=WALLPAPERS.find(x=>x.id===p.wp);return `<button class="wp" aria-pressed="${on}" data-act="preset" data-id="${p.id}" style="background:radial-gradient(90% 60% at 80% 0%,rgba(${w.wa},.6),transparent 60%),${p.theme==='light'?'#e6eef2':(p.base==='navy'?'#07101c':'#000')};color:${p.theme==='light'?'#0a1c2a':'#fff'};text-shadow:none"><span style="position:absolute;top:10px;left:10px;width:22px;height:22px;border-radius:50%;background:${p.accent}"></span><span style="position:absolute;top:10px;left:38px;width:22px;height:22px;border-radius:50%;background:${p.play}"></span>${p.n}</button>`}).join('')}</div></section>
  ${sec('Appearance mode',themeRows())}
  ${sec('Accent colors',rSwatches('accent','Accent',ACCENTS))}
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Wallpapers</h2><div class="wps">${WALLPAPERS.map(w=>`<button class="wp" aria-pressed="${S.set.wp===w.id}" data-act="wp" data-id="${w.id}" style="background:radial-gradient(90% 60% at 85% 0%,rgba(${w.wa},${Math.max(.25,w.wao*3.2)}),transparent 62%),radial-gradient(70% 50% at 0% 100%,rgba(${w.wb},${Math.max(0,w.wbo*3)}),transparent 60%),${S.set.base==='navy'?'#06101d':'#000'}">${w.n}</button>`).join('')}</div></section>
  ${sec('Background effects',rToggle('glow','Ambient glow','Soft coloured light from the wallpaper.')+rToggle('tint','Album tint','Let the current track’s colours tint the background.')+rToggle('grain','Film grain','A subtle texture over the background.'))}</div>`;
}
function vPrefsAppearance(){
  const s=S.set,t=cur();
  return `<div class="vw">${subHead('Appearance')}
  <section aria-label="Live preview"><h2 class="eyebrow" style="margin:0 6px 8px">Live preview</h2><div class="stage"><div class="prev">${artEl(tArtKey(t))}<div class="grow"><div class="t1">${esc(t.n)}</div><div class="t2" style="margin-bottom:10px">${esc(tArtist(t))}</div><div class="prog"><i style="width:42%"></i></div><div class="row wrap" style="margin-top:12px;gap:8px"><span class="btn btn-p btn-s" aria-hidden="true">Accent</span><span class="btn btn-g btn-s" aria-hidden="true">Glass</span><span class="ib pl sm" aria-hidden="true">${ic('play')}</span></div></div></div></div><p class="t3 note-rt">This card uses the same glass styles as every card, bar and dialog in the app. Move a slider and everything updates at once.</p></section>
  ${sec('Theme',themeRows())}
  ${sec('Accent color',rSwatches('accent','Accent',ACCENTS))}
  ${sec('Glassmorphism',rToggle('glass','Glassmorphism','Translucent surfaces with a blurred background, a light edge and a soft highlight. Off gives solid surfaces.','palette')+rRange('blur','Background blur',0,40,1,'px','How strongly content behind a surface is blurred.',!S.set.glass)+rRange('alpha','Surface opacity',30,95,1,'%','Lower is more see-through.',!S.set.glass)+rRange('gedge','Edge and highlight',0,100,1,'%','Strength of the light border, top highlight and sheen.',!S.set.glass)+`<div class="srow"><span class="tx"><b>Restore glass defaults</b><span>Resets only the four glass settings above.</span></span><button class="btn btn-g btn-s" data-act="resetglass">Restore</button></div>`,S.set.glass&&document.documentElement.classList.contains('rtrans')?'Your device asks for reduced transparency, so Melune shows solid surfaces. Your glass settings are kept.':(document.documentElement.classList.contains('lowfx')&&S.set.glass?'This device reports limited memory or processors, so blur is capped at 12 px to keep scrolling smooth.':''))}
  ${sec('Shape',rRange('radius','Corner radius',6,28,1,'px','Roundness of cards and artwork.'))}
  ${sec('Background',rSeg('wp','Wallpaper',WALLPAPERS.map(w=>[w.id,w.n]))+rToggle('tint','Album tint','Tint the background with the current track’s colours.')+rToggle('glow','Ambient glow','Coloured light from the wallpaper.')+rToggle('grain','Film grain'))}
  ${sec('Layout',rSeg('density','Interface density',[['comfortable','Comfortable'],['compact','Compact']],'Compact tightens list rows and settings rows so more fits on screen. Touch targets stay at least 32 px.'))}
  ${sec('Motion',rSeg('motion','Decorative animation',[['full','Full'],['calm','Calm']],'Calm stops looping decoration (the credit icons, glow pulses). Screen transitions and feedback stay.')+rToggle('reduceMotion','Reduce motion','Turns off transitions and animated effects. Your device’s reduced-motion setting is always respected.'))}
  <div><button class="btn btn-g" data-act="resetlook">${ic('refresh')} Reset appearance</button></div></div>`;
}

/* ---------- AUDIO / EQ / PLAYER / PLAYBACK ---------- */
function eqPath(bands){
  const W=320,H=90,pts=bands.map((v,i)=>[i/9*W,H/2-v/12*(H/2-6)]);
  let d=`M${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];d+=`C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`}
  return d;
}
function vsl(i){const v=S.set.eqBands[i],pct=(12-v)/24*100;const top=Math.min(50,pct),h=Math.abs(pct-50);return `<div class="eqc"><b class="num" data-eqv="${i}">${v>0?'+':''}${v}</b><div class="vsl" role="slider" tabindex="0" aria-label="${EQ_BANDS[i]} Hz band" aria-orientation="vertical" aria-valuemin="-12" aria-valuemax="12" aria-valuenow="${v}" aria-valuetext="${v} decibels" data-band="${i}"><i class="mid"></i><i class="fill" style="top:${top}%;height:${h}%"></i><i class="kn" style="top:${pct}%"></i></div><small>${EQ_BANDS[i]}</small></div>`}
function vEQ(){
  const s=S.set;
  return `<div class="vw">${subHead('Equalizer')}
  <div class="card pad ${s.eqOn?'':'eq-off'}" id="eqbox"><div class="row between wrap" style="margin-bottom:10px"><div class="row gap8"><button class="sw" role="switch" aria-checked="${s.eqOn}" aria-label="Equalizer on" data-act="tog" data-k="eqOn"></button><b>${s.eqOn?'Equalizer on':'Equalizer off'}</b></div><span class="badge cy" id="eqpreset">${esc(s.eqPreset)}</span></div>
  <svg viewBox="0 0 320 90" role="img" aria-label="Frequency response curve" style="width:100%;height:90px;display:block;margin-bottom:8px"><path d="M0 45H320" stroke="var(--line)"/><path id="eqcurve" d="${eqPath(s.eqBands)}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/></svg>
  <div class="eq" id="eqbands">${EQ_BANDS.map((b,i)=>vsl(i)).join('')}</div><p class="t3" style="text-align:center;margin-top:6px">Frequency in Hz. Drag a band or focus it and use ↑ ↓ keys (±1 dB).</p></div>
  ${sec('Presets',`<div class="srow col"><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Equalizer presets">${Object.keys(EQ_PRESETS).map(p=>`<button class="chip" aria-pressed="${s.eqPreset===p}" data-act="eqpreset" data-p="${p}">${p}</button>`).join('')}</div></div>`+rRange('eqPre','Preamp',-12,12,1,' dB','Overall gain applied before the bands.')+`<div class="srow"><span class="tx"><b>Reset equalizer</b><span>Flat response, 0 dB preamp.</span></span><button class="btn btn-g btn-s" data-act="eqreset">Reset</button></div>`)}
  <p class="t3">The equalizer shapes music played from your imported files. Demo catalogue tracks have no audio, so there is nothing for it to change.</p></div>`;
}
function vPrefsAudio(){
  const s=S.set;
  return `<div class="vw">${subHead('Audio')}
  ${sec('Equalizer',rLink('eq','Equalizer',(s.eqOn?'On':'Off')+' · preset '+esc(s.eqPreset),'prefs-eq'))}
  ${sec('Quality',rSeg('quality','Audio quality',[['low','Low · 96 kbps'],['normal','Normal · 160'],['high','High · 320'],['lossless','Lossless']],'Applies to provider streams, once a provider is connected, and only where that source offers the level. Local files always play exactly as stored.'))}
  ${sec('Enhancements',rToggle('mono','Mono audio','Combine left and right channels into one. Applies to imported files.')+'<div class="srow"><span class="tx"><b>Normalise volume</b><span>Needs loudness analysis of each track.</span></span><span class="badge mu">Not available yet</span></div><div class="srow"><span class="tx"><b>Skip silence</b><span>Not implemented in this version.</span></span><span class="badge mu">Not available yet</span></div>','Equalizer, preamp, mono and volume are live for imported files.')}</div>`;
}
function vPrefsPlayer(){
  const s=S.set;
  return `<div class="vw">${subHead('Player')}
  ${sec('Now Playing',rToggle('artFocus','Artwork-focused mode','Large artwork with a short lyric preview. Turn off to open the player with lyrics showing.','disc')+rSeg('artShape','Artwork shape',[['circle','Circle'],['square','Rounded square']]))}
  ${sec('Melune Pulse',rToggle('pulse','Show Melune Pulse','Animated rings and waveform behind the artwork.','pulse')+rSeg('pulseStyle','Pulse style',[['rings','Rings'],['wave','Waveform'],['both','Both']])+rSwatches('pulseAccent','Pulse accent',ACCENTS),'Pulse reacts to the real audio of imported files. Demo tracks have no audio, so Pulse shows a gentle idle animation for them.')}
  ${sec('Accent',rSwatches('play','Playback accent',[['Lime','#c6f432'],['Turquoise','#2ad4d0'],['Cyan','#7be0ff'],['Amber','#ffc857'],['Coral','#ff8f7a'],['Rose','#ff8fc8']]))}
  ${sec('Lyrics',rToggle('lyricsOn','Show lyric preview','Show previous, current and next line under the title.','lyrics')+rSeg('lyricsMode','Lyrics style',[['synced','Synced'],['plain','Plain']],'Only tracks with lyrics available show them. Melune never creates lyrics.')+rSeg('lyricsSize','Lyrics size',[['s','Small'],['m','Medium'],['l','Large']]))}
  ${sec('Playback controls',rToggle('showShuffle','Show shuffle button')+rToggle('showRepeat','Show repeat button')+rSeg('timeMode','Time display',[['remaining','Time remaining'],['total','Total length']]))}
  <section class="card pad"><h2 class="h3" style="margin-bottom:8px">Keyboard shortcuts</h2><p class="sub">Space play or pause · Shift + ← / → previous or next · L like · / search · Esc close</p></section></div>`;
}
function vPrefsPlayback(){
  const outs=[['speaker','Device speaker','phone'],['headphones','Wired headphones','speaker'],['bt','Bluetooth headset','link']];
  return `<div class="vw">${subHead('Playback & Streaming')}
  ${sec('Transitions','<div class="srow"><span class="tx"><b>Crossfade</b><span>Tracks play one after another with no blending.</span></span><span class="badge mu">Not available yet</span></div><div class="srow"><span class="tx"><b>Gapless playback</b><span>Browsers insert a short gap between files; true gapless needs the native Android engine.</span></span><span class="badge mu">Not available yet</span></div>')}
  ${sec('Audio output',`<div class="srow"><span class="tx"><b>Output device</b><span>Sound goes to the output your browser or system has selected. Melune does not choose devices itself.</span></span></div>`,'Output routing for Android, including Bluetooth, belongs to the native app (Phase D).')}
  </div>`;
}

/* ---------- PRIVACY / STORAGE ---------- */
function vPrefsPrivacy(){
  return `<div class="vw">${subHead('Privacy & Security')}
  ${sec('Privacy controls',rToggle('pauseHistory','Pause listening history','Stop recording what you play.','clock')+rToggle('useHistory','Use history for Made for You','Mixes and Your Rotation use your plays, likes and follows. Off falls back to general popularity. No AI is involved.','mix'))}
  ${sec('Listening history',`<div class="srow"><span class="tx"><b>Clear listening history</b><span>${plural(S.history.length,'play')} recorded on this device.</span></span><button class="btn btn-d btn-s" data-act="clearhist">Clear</button></div>`)}
  ${sec('Data permissions',[['folder','File access','Melune only reads files and folders you choose in the picker. It cannot browse your disk.','Picker only'],['bell','Notifications','Native notification controls need the Android app. Browsers show media controls through the Media Session instead.','Android app']].map(x=>`<div class="srow">${rIco(x[0])}<span class="tx"><b>${x[1]}</b><span>${x[2]}</span></span><span class="badge mu">${x[3]}</span></div>`).join(''),'Nothing is uploaded. Your library and listening history stay in this browser.')}
  ${sec('Your data',`<div class="srow"><span class="tx"><b>Export my data</b><span>Show a JSON copy of your playlists, likes, history and settings. Audio files are not included.</span></span><button class="btn btn-g btn-s" data-act="export">${ic('download')} Export</button></div><div class="srow"><span class="tx"><b>Delete all data</b><span>Remove imported music, playlists, likes, history and settings from this browser.</span></span><button class="btn btn-d btn-s" data-act="wipe">Delete</button></div>`)}</div>`;
}
function vPrefsStorage(){
  const lib=Library.bytes(),est=S.storeEst,st=Store.persistent;
  const bar=(l,v,c,max)=>`<div><div class="row between" style="margin-bottom:6px"><span>${l}</span><span class="num t3">${fmtSize(v)}</span></div><div class="hbar"><i style="width:${Math.min(100,v/Math.max(max,1)*100).toFixed(1)}%;background:${c}"></i></div></div>`;
  const used=est?est.used:lib,quota=est?est.quota:0;
  return `<div class="vw">${subHead('Storage & Data')}
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Storage usage</h2><div class="card pad" style="display:flex;flex-direction:column;gap:14px"><div class="row between"><b class="stat-big num" style="font-size:30px">${fmtSize(lib)}</b><span class="badge ${st?'cy':'mu'}">${st?'Saved in this browser':'Not saved'}</span></div>${bar('Imported music ('+plural(LOCAL.length,'track')+')',lib,'var(--accent)',Math.max(lib,quota||lib))}${est?bar('Everything Melune stores here',used,'var(--play)',quota||used):''}<p class="t3">${st?'Imported music, playlists, likes, history and settings are kept in this browser’s storage and survive a restart.'+(quota?' The browser allows about '+fmtSize(quota)+' for this site; it may clear site data if the device runs low on space.':''):'This browser blocked persistent storage ('+esc(Store.reason||'unknown reason')+'). Everything works, but it is lost when you close the page. Export a backup to keep your playlists.'}</p></div></section>
  ${sec('Imported music',`<div class="srow"><span class="tx"><b>Remove all imported music</b><span>Deletes the ${plural(LOCAL.length,'track')} copied into Melune. Your original files are untouched.</span></span><button class="btn btn-d btn-s" data-act="rmalllocal"${LOCAL.length?'':' disabled'}>Remove</button></div>`)}
  ${sec('Backup and restoration',`<div class="srow"><span class="tx"><b>Create backup</b><span>Copy a JSON backup of settings, playlists, likes, follows and history. Audio files are not included.</span></span><button class="btn btn-g btn-s" data-act="export">${ic('upload')} Backup</button></div><div class="srow"><span class="tx"><b>Restore from backup</b><span>Paste a backup made by Melune.</span></span><button class="btn btn-g btn-s" data-act="restore">${ic('download')} Restore</button></div>`,'Tracks in a backup that are not in this browser’s library are skipped, and you are told how many.')}</div>`;
}

/* ---------- PROFILE ---------- */
function vProfile(){
  const s=S.set,n=s.displayName||'Listener',st=s.showStats?Stats.compute(S.history,'all',statMeta):null;
  const tiles=st?[[st.ms?Stats.hm(st.ms).h+' h '+Stats.hm(st.ms).m+' min':'0 min','Listening time recorded'],[st.plays,'Plays counted'],[S.likes.size,'Liked songs']]:[];
  return `<div class="vw">${subHead('Profile')}
  <section class="card pad row wrap" style="gap:18px">${artEl('av'+s.avatar,'round','<span class="ini">'+esc((n[0]||'L').toUpperCase())+'</span>').replace('class="art','style="width:96px;font-size:30px" class="art')}<div class="grow"><h2 class="h2" style="font-size:24px">${esc(n)}</h2><p class="t2">Local profile · not signed in</p><div class="row wrap gap8" style="margin-top:12px"><button class="btn btn-g btn-s" data-act="editname">${ic('edit')} Edit name</button><button class="btn btn-p btn-s" data-act="go" data-r="prefs">${ic('sliders')} Settings</button></div></div></section>
  ${s.showStats?`<section><div class="sec-h"><h2 class="h2">Listening statistics</h2><button class="link" data-act="go" data-r="stats">See all</button></div><div class="qa" style="grid-template-columns:repeat(3,1fr)">${tiles.map(t=>`<div class="flat pad" style="padding:14px"><div class="h2 num" style="font-size:22px">${t[0]}</div><div class="t3">${t[1]}</div></div>`).join('')}</div></section>`:''}
  <section><div class="sec-h"><h2 class="h2">Music preferences</h2></div><p class="sub" style="margin-bottom:10px">Pick genres you enjoy. They shape Discover Something New, Recommended Genres and your Genre Mix with simple rules.</p><div class="chips" style="flex-wrap:wrap" role="group" aria-label="Favourite genres">${GENRES.map(g=>`<button class="chip" aria-pressed="${s.genres.includes(g.id)}" data-act="pgenre" data-id="${g.id}">${esc(g.n)}</button>`).join('')}</div></section>
  ${sec('Account information',`<div class="srow"><span class="tx"><b>Account type</b><span>${S.acct?'Melune account on '+esc(Account._t.host(S.acct)):'Local profile. No account.'}</span></span></div><div class="srow"><span class="tx"><b>Sign-in</b><span>${S.acct?(S.acct.token?'Signed in as '+esc(S.acct.user.email):'Signed out. Syncing is paused.'):'Not signed in. Accounts are optional.'}</span></span><button class="btn btn-g btn-s" data-act="go" data-r="prefs-account">${S.acct?'Manage':'Set up'}</button></div><div class="srow"><span class="tx"><b>Library storage</b><span>This browser${S.acct&&S.acct.token?' · synced with your account':' only'}</span></span></div>`)}
  ${sec('More',rLink('info','About Melune','Version, credits, open source','about')+rLink('chart','Listening statistics','Insights from your own listening history','stats'))}</div>`;
}

/* ---------- ABOUT ---------- */
function vAbout(){
  return `<div class="vw">${subHead('About Melune')}
  <section class="card pad" style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px"><span class="logo-big" style="display:block">${LOGO}</span><h2 class="h2" style="font-size:26px">Melune</h2><p class="sub" style="max-width:50ch">An independent, open-source music app for Android and the web, built around discovery, playback, personal libraries and an unhurried listening experience. Melune has no AI features.</p></section>
  ${sec('App information',`<div class="srow"><span class="tx"><b>Version</b><span class="num">0.5.0 · Final refinement</span></span></div><div class="srow"><span class="tx"><b>Platforms</b><span>Android and web (prototype runs in the browser)</span></span></div><div class="srow"><span class="tx"><b>Data</b><span>Sample artists, albums and tracks (no audio) plus your own imported files. No streaming service is connected.</span></span></div><div class="srow"><span class="tx"><b>AI</b><span>None. Discovery uses curated collections and simple deterministic rules.</span></span></div>`)}
  <section><h2 class="eyebrow" style="margin:0 6px 8px">Credits</h2><div class="credits">
   <div class="card credit-card"><span class="ci"><span class="floaty" aria-hidden="true">${ic('code')}</span></span><div><b>Dhananjay Wagela</b><span class="role">Developer</span></div></div>
   <div class="card credit-card"><span class="ci">${Mascot.make('riri')}</span><div><b>Riri</b><span class="role">Ideator</span></div></div>
   <div class="card credit-card"><span class="ci">${Mascot.make('suzzi')}</span><div><b>Suzzi</b><span class="role">Ideator</span></div></div></div></section>
  ${sec('Open source',`<div class="srow"><span class="tx"><b>Licence</b><span>Melune is an open-source project. The licence text lives in the project repository; this prototype does not bundle it.</span></span></div><div class="srow"><span class="tx"><b>Typefaces</b><span>Sora and Manrope, loaded from Google Fonts under the SIL Open Font License.</span></span></div>`)}</div>`;
}

/* ---------- STATISTICS (computed from real listening history; see stats.js) ---------- */
const statMeta=id=>{const t=T[id];if(!t)return null;return{name:t.n,artist:tArtist(t),artistKey:hasTags(t)?(t.artist||'Unknown artist').toLowerCase():t.ar,genre:t.genre||''}};
const statNow=()=>Stats.compute(S.history,S.statRange,statMeta);
function vStats(){
  const r=S.statRange,d=statNow();
  const rl=r==='7'?'the last 7 days':r==='30'?'the last 30 days':r==='365'?'the last 12 months':'all recorded listening';
  const cols=['var(--accent)','var(--play)','#ff8fc8','#a595ff','#ffb84d','#7be0a4'];
  const hrsTxt=h=>(h%12||12)+(h<12?' am':' pm');
  const notes=[];
  if(S.set.pauseHistory)notes.push('History is paused, so new plays are not being recorded.');
  if(d.demoSkipped)notes.push(plural(d.demoSkipped,'demo-catalogue play')+' not counted. Demo tracks have no audio.');
  if(d.capped)notes.push('Melune keeps your latest 2,000 listening events, so older listening may be missing.');
  if(S.acct&&S.acct.token&&!S.acct.syncHistory)notes.push('Statistics cover this device only. Turn on “Sync listening history” in Account settings to include your other devices.');
  const head=`${subHead('Listening Statistics')}
  <div class="flat pad row wrap" style="gap:10px"><span class="badge cy">Your listening</span><span class="t2" style="flex:1;min-width:200px">Worked out on this device from what you actually played. Nothing is estimated or made up.${notes.length?' '+esc(notes.join(' ')):''}</span></div>
  <div class="seg" role="group" aria-label="Time range" style="align-self:flex-start">${[['7','7 days'],['30','30 days'],['365','12 months'],['all','All time']].map(x=>`<button aria-pressed="${r===x[0]}" data-act="statrange" data-r="${x[0]}">${x[1]}</button>`).join('')}</div>`;
  if(!d.active)return `<div class="vw">${head}${emptyState('chart','No listening recorded for '+rl,S.set.pauseHistory?'History is paused. Turn it off in Privacy &amp; Security to record plays.':'Play your own music and your statistics will appear here. Songs count after you have listened to about half of them or 30 seconds.')}
  <section><div class="sec-h"><h2 class="h2">Recently played</h2></div>${recentBlock()}</section></div>`;
  const t=Stats.hm(d.ms),max=Math.max(1,...d.buckets.map(b=>b.ms)),hi=d.buckets.length?d.buckets.findIndex(b=>b.ms===max):-1;
  const tmax=Math.max(1,d.tracks[0]?d.tracks[0].plays||1:1),amax=Math.max(1,d.artists[0]?d.artists[0].plays||1:1);
  const gsum=d.genres.reduce((s,x)=>s+x.ms,0)||1;
  const hmax=Math.max(1,...d.hours);
  const unit=r==='365'?'min per month':'min per day';
  const artLink=a=>{const id=hash(a.key).toString(36);return Library.artist(id)?id:null};
  return `<div class="vw">${head}
  <section class="card pad"><div class="eyebrow">Total listening time · ${rl}</div><div class="stat-big num" style="margin:6px 0 2px">${t.h}<span class="t2" style="font:600 18px var(--f-d)"> h </span>${t.m}<span class="t2" style="font:600 18px var(--f-d)"> min</span></div>
   <div class="t2">${plural(d.plays,'play')} · ${plural(d.events,'listening session')}</div>
   ${d.buckets.length?`<div class="bars" role="img" aria-label="Listening ${unit}, ${rl}. Highest: ${Stats.mins(max)} minutes on ${esc(d.buckets[hi].full)}.">${d.buckets.map((b,i)=>`<div class="b${i===hi?' hi':''}" style="height:${Math.max(b.ms?4:1,b.ms/max*100).toFixed(1)}%" title="${esc(b.full)}: ${Stats.mins(b.ms)} min"></div>`).join('')}</div>
   <div class="axis"><span>${esc(d.buckets[0].label)}</span><span>${esc(d.buckets[Math.floor(d.buckets.length/2)].label)}</span><span>${esc(d.buckets[d.buckets.length-1].label)}</span></div>`:''}</section>
  <div class="cols two">
  <section><div class="sec-h"><h2 class="h2">Most played tracks</h2></div><div class="card pad" style="display:flex;flex-direction:column;gap:12px">${d.tracks.map((x,i)=>`<div class="row" style="gap:12px">${artEl(tArtKey(T[x.id])).replace('class="art','style="width:42px" class="art')}<span class="grow"><span class="row between"><span class="t1">${i+1}. ${esc(x.name)}</span><span class="num t3">${plural(x.plays,'play')}</span></span><span class="t2" style="display:block;margin-bottom:5px">${esc(x.artist)}</span><span class="hbar" style="display:block"><i style="width:${(Math.max(x.plays,.2)/tmax*100).toFixed(0)}%"></i></span></span></div>`).join('')||'<p class="t2">No song has been played through yet.</p>'}</div></section>
  <section><div class="sec-h"><h2 class="h2">Favourite artists</h2></div><div class="card pad" style="display:flex;flex-direction:column;gap:12px">${d.artists.map((a,i)=>{const lk=artLink(a),inner=`<span class="grow"><span class="row between"><span class="t1">${esc(a.name)}</span><span class="num t3">${plural(a.plays,'play')} · ${Stats.mins(a.ms)} min</span></span><span class="hbar" style="display:block;margin-top:6px"><i style="width:${(Math.max(a.plays,.2)/amax*100).toFixed(0)}%;background:${cols[i%6]}"></i></span></span>`;return lk?`<button class="row" style="text-align:left;gap:12px" data-act="go" data-r="lar-${lk}">${inner}</button>`:`<div class="row" style="gap:12px">${inner}</div>`}).join('')}</div></section></div>
  <section class="card pad"><div class="sec-h"><h2 class="h2">Favourite genres</h2></div>${d.genres.length?`<div class="stack" role="img" aria-label="Genre share by listening time: ${d.genres.map(g=>esc(g.name)+' '+Math.round(g.ms/gsum*100)+'%').join(', ')}">${d.genres.map((g,i)=>`<i style="width:${(g.ms/gsum*100).toFixed(1)}%;background:${cols[i]}"></i>`).join('')}</div><div class="legend" style="margin-top:12px">${d.genres.map((g,i)=>`<span><i style="background:${cols[i]}"></i>${esc(g.name)} ${Math.round(g.ms/gsum*100)}%</span>`).join('')}</div>`:'<p class="t2">None of the songs you played carry a genre tag, so there is nothing to group yet.</p>'}</section>
  <section class="card pad"><div class="sec-h"><h2 class="h2">When you listen</h2><span class="t3">${d.busyHour>=0?'Busiest hour: '+hrsTxt(d.busyHour):''}</span></div><div class="bars" style="height:110px" role="img" aria-label="Listening by hour of day, by when each play started. Busiest around ${hrsTxt(Math.max(0,d.busyHour))}.">${d.hours.map((v,i)=>`<div class="b${i===d.busyHour?' hi':''}" style="height:${Math.max(v?4:1,v/hmax*100).toFixed(1)}%" title="${hrsTxt(i)}: ${Stats.mins(v)} min"></div>`).join('')}</div><div class="axis"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>11 pm</span></div><p class="t3" style="margin-top:8px">Counted by the hour each play started.</p></section>
  <section><div class="sec-h"><h2 class="h2">Monthly summaries</h2></div><div class="card sg">${d.months.map(m=>{const x=Stats.hm(m.ms);return `<div class="srow"><span class="tx"><b>${esc(m.label)}</b><span>Top artist: ${esc(m.top)}</span></span><span class="num val">${x.h?x.h+' h ':''}${x.m} min</span></div>`}).join('')}</div></section>
  <section><div class="sec-h"><h2 class="h2">Recently played</h2></div>${recentBlock()}</section></div>`;
}
function recentBlock(){
  const recent=[],seen=new Set();S.history.forEach(h=>{if(!seen.has(h.id)&&T[h.id]){seen.add(h.id);recent.push(h.id)}});
  return recent.length?trackList(recent.slice(0,6)):emptyState('clock','Nothing played yet','Play something and it appears here.');
}

/* ---------- NOW PLAYING ---------- */
function lyricsFor(t){const L=LYRICS[t.id];if(!L)return{type:'none'};if(L.type==='synced'&&S.set.lyricsMode==='plain')return{type:'plain',src:L.src,lines:L.lines.map(x=>x[1]).filter(x=>x!=='♪')};return L}
function lyIdx(L,pos){let k=-1;L.lines.forEach((l,i)=>{if(pos>=l[0])k=i});return k}
function lyMini(t){
  if(!S.set.lyricsOn)return '';
  const L=lyricsFor(t);
  if(L.type==='none')return `<div class="ly mini"><p class="nx" style="font-size:14px;opacity:.6">Lyrics aren’t available for this track</p></div>`;
  if(L.type==='plain')return `<div class="ly mini"><p class="nx" style="font-size:14px">Plain lyrics available · open Lyrics to read</p></div>`;
  const k=lyIdx(L,S.play.pos),g=i=>L.lines[i]?esc(L.lines[i][1]):'&nbsp;';
  return `<div class="ly mini sz-${S.set.lyricsSize}" data-lysync data-k="${k}" aria-live="off"><p>${g(k-1)}</p><p class="on">${k<0?'♪':g(k)}</p><p class="nx">${g(k+1)}</p></div>`;
}
function lyFull(t){
  const L=lyricsFor(t),sz='sz-'+S.set.lyricsSize;
  if(L.type==='none')return `<div class="np-panel-empty" style="text-align:center;padding:28px 10px;color:rgba(255,255,255,.75)"><div class="h3" style="color:#fff;margin-bottom:8px">Lyrics unavailable</div><p>This track has no lyrics in the sample catalogue. Melune never makes lyrics up.</p></div>`;
  const k=L.type==='synced'?lyIdx(L,S.play.pos):-1;
  const body=L.type==='synced'?L.lines.map((l,i)=>`<p${i===k?' class="on"':''} data-t="${l[0]}" data-act="lyseek" role="button" tabindex="0">${esc(l[1])}</p>`).join(''):L.lines.map(l=>l?`<p>${esc(l)}</p>`:'<p>&nbsp;</p>').join('');
  return `<div class="ly full ${sz}${L.type==='plain'?' plain':''}" id="lyfull" data-k="${k}">${body}</div><p class="ly-note">${esc(L.src)}</p>`;
}
function npHTML(){
  const t=cur(),lk=isLiked(t.id),s=S.set,key=tArtKey(t),p=S.npPanel,pl=S.play;
  const shape=s.artShape==='circle'?'':' sq';
  const panel=p==='queue'?`<div class="np-qlist" id="npq">${queueBlock()}</div>`:p==='lyrics'?lyFull(t):'';
  return `<div class="np-bg ${A(key)}"></div><div class="np-ov"></div>
  <div class="np-in${p?' has-panel':''}" role="dialog" aria-modal="true" aria-label="Now playing: ${esc(t.n)}">
   <div class="np-top"><button class="ib" data-act="npclose" aria-label="Close player">${ic('chd')}</button><div class="mid"><div class="eyebrow" style="color:rgba(255,255,255,.6)">Playing from</div><div class="t2" style="color:#fff;max-width:56vw">${esc(pl.ctx||'Your queue')}</div></div><button class="ib like${lk?' on':''}" data-act="like" data-id="${t.id}" aria-pressed="${lk}" aria-label="${lk?'Unlike':'Like'} ${esc(t.n)}">${ic(lk?'heartf':'heart')}</button></div>
   <div class="np-stage"><div class="np-art-w">${s.pulse?'<canvas id="pulse" aria-hidden="true"></canvas>':''}<div class="np-art ${A(key)}${shape}"></div></div>
    <div class="np-ti"><h1>${esc(t.n)}</h1>${hasTags(t)?`<span style="color:rgba(255,255,255,.75);font-weight:600">${esc(tArtist(t))}</span>`:`<button data-act="npgo" data-r="ar-${t.ar}">${esc(tArtist(t))}</button><span style="color:rgba(255,255,255,.4)"> · </span><button data-act="npgo" data-r="al-${t.al}">${esc(tAlbum(t))}</button><div class="ly-note" style="margin-top:6px">Demo track · sample data with no audio</div>`}</div>
    ${p?'':lyMini(t)}</div>
   <div class="np-panel"><div class="row between"><div class="seg" role="group" aria-label="Panel" style="background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.18)"><button aria-pressed="${p==='lyrics'}" data-act="nppanel" data-p="lyrics" style="color:#fff">Lyrics</button><button aria-pressed="${p==='queue'}" data-act="nppanel" data-p="queue" style="color:#fff">Queue</button></div></div>${panel}</div>
   <div class="np-ctl"><div class="np-seek"><input class="rng pb" type="range" min="0" max="${t.dur}" step="1" value="${Math.floor(pl.pos)}" aria-label="Seek" data-seek data-input="seek" style="--p:${(pl.pos/t.dur*100).toFixed(1)}%"><div class="times num"><span data-cur>${fmt(pl.pos)}</span><span data-end>${s.timeMode==='remaining'?'-'+fmt(t.dur-pl.pos):fmt(t.dur)}</span></div></div>
    <div class="np-btns">${s.showShuffle?`<button class="ib${pl.shuffle?' on':''}" data-act="shuffle" aria-pressed="${pl.shuffle}" aria-label="Shuffle">${ic('shuffle')}</button>`:'<span style="width:40px"></span>'}<button class="ib" data-act="prev" aria-label="Previous track">${ic('prev')}</button><button class="ib big" data-act="toggle" data-pp aria-label="${pl.on?'Pause':'Play'}">${ic(pl.on?'pause':'play')}</button><button class="ib" data-act="next" aria-label="Next track">${ic('next')}</button>${s.showRepeat?`<button class="ib${pl.repeat!=='off'?' on':''}" data-act="repeat" aria-label="Repeat: ${pl.repeat}">${ic(pl.repeat==='one'?'repeat1':'repeat')}</button>`:'<span style="width:40px"></span>'}</div>
    <div class="np-foot"><button class="chip" aria-pressed="${p==='lyrics'}" data-act="nppanel" data-p="lyrics">${ic('lyrics')} Lyrics</button><button class="chip" aria-pressed="${p==='queue'}" data-act="nppanel" data-p="queue">${ic('queue')} Queue</button><button class="chip" aria-pressed="${s.pulse}" data-act="npulse">${ic('pulse')} Pulse</button></div></div></div>`;
}

/* ---------- TRACK DETAILS (catalogue identity, source, rights) ---------- */
function infoHTML(t){
  if(!t)return '<h2>Track details</h2><p class="sub">This track is no longer available.</p><div class="acts"><button class="btn btn-g" data-close>Close</button></div>';
  const rec=Sources.recOf(t),av=Sources.availability(t),rel=Catalogue.related(rec,Object.values(T).filter(x=>x!==t).map(x=>Sources.recOf(x)));
  const row=(k,v)=>`<div class="srow" style="min-height:0;padding:9px 0;align-items:flex-start"><span class="tx" style="flex:0 0 38%"><span style="font-weight:700;color:var(--fg2)">${k}</span></span><span class="tx grow" style="word-break:break-word">${v}</span></div>`;
  const src=t.local?`Local file on this device${t.fmt?' · '+esc(String(t.fmt).toUpperCase()):''}${t.size?' · '+esc(fmtSize(t.size)):''}`:t.remote?esc(Sources.sourceName(t)):'Sample catalogue (no audio)';
  const state=av.ok?(av.noAudio?'Sample entry. It has no audio and plays on a visible clock.':'Playable'):'Not playable: '+esc(av.reason);
  const q=t.remote&&Reg.get(t.src)?Reg.qualityOptions(t.src,t.rec).join(', '):'';
  const others=rel.slice(0,6).map(r=>`<li class="t2" style="padding:3px 0">${esc(r.title)} · ${esc(Catalogue.TYPE_LABEL[r.recordingType])}</li>`).join('');
  return `<h2>Track details</h2><div class="tr-head">${artEl(tArtKey(t))}<div style="min-width:0"><div class="t1">${esc(t.n)}</div><div class="t2">${esc(tArtist(t))}</div></div></div>
  <div class="hr"></div>
  ${row('Recording',esc(Catalogue.TYPE_LABEL[rec.recordingType])+(rec.version?' · '+esc(rec.version):''))}
  ${row('Source',src)}${row('Availability',state)}${q?row('Quality offered',esc(q)):''}
  ${row('ISRC',rec.isrc?esc(Catalogue.isrcFmt(rec.isrc)):'<span class="t3">Not in the file or provider data</span>')}
  ${rec.iswc?row('ISWC',esc(Catalogue.iswcFmt(rec.iswc))):''}${rec.mbid?row('MusicBrainz id',esc(rec.mbid)):''}
  ${others?`<div class="hr"></div><h3 class="eyebrow" style="margin:12px 0 4px">Other recordings with this title</h3><ul>${others}</ul><p class="t3">These are separate recordings. Melune never merges recordings just because the titles match.</p>`:''}
  <div class="acts"><button class="btn btn-g" data-close>Close</button></div>`;
}

/* ---------- MODALS ---------- */
function modalHTML(m){
  let body='',label='Dialog';
  if(m.type==='track'){
    const t=T[m.id],lk=isLiked(t.id),own=m.pl&&S.pls.some(p=>p.id===m.pl);label='Track actions';
    body=`<div class="tr-head">${artEl(tArtKey(t))}<div style="min-width:0"><div class="t1">${esc(t.n)}</div><div class="t2">${esc(tArtist(t))}${hasTags(t)?(t.album?' · '+esc(t.album):''):' · '+esc(tAlbum(t))}</div></div></div>
    <button class="mi" data-act="mnext" data-id="${t.id}">${ic('queue')} Play next</button><button class="mi" data-act="mqueue" data-id="${t.id}">${ic('plus')} Add to queue</button><button class="mi" data-act="mpick" data-id="${t.id}">${ic('note')} Add to playlist…</button>
    <button class="mi" data-act="like" data-id="${t.id}" data-close>${ic(lk?'heartf':'heart')} ${lk?'Remove from Liked Songs':'Add to Liked Songs'}</button>
    <button class="mi" data-act="minfo" data-id="${t.id}">${ic('info')} Track details</button>
    ${hasTags(t)?'':`<button class="mi" data-act="go" data-r="ar-${t.ar}" data-close>${ic('user')} Go to artist</button><button class="mi" data-act="go" data-r="al-${t.al}" data-close>${ic('disc')} Go to album</button>`}
    ${t.local?`<button class="mi danger" data-act="mrmlocal" data-id="${t.id}">${ic('trash')} Remove from library</button>`:''}${own?`<button class="mi danger" data-act="mplrm" data-id="${t.id}" data-pl="${m.pl}">${ic('trash')} Remove from this playlist</button>`:''}`;
  }else if(m.type==='info'){
    label='Track details';body=infoHTML(T[m.id]);
  }else if(m.type==='pick'){
    label='Add to playlist';
    body=`<h2>Add to playlist</h2><button class="mi" data-act="mnewpl" data-id="${m.id}">${ic('plus')} New playlist…</button><div class="lst">${S.pls.map(p=>{const has=p.tr.includes(m.id);return `<button class="mi" data-act="mpickpl" data-id="${m.id}" data-pl="${p.id}">${artEl(plArtKey(p)).replace('class="art','style="width:40px" class="art')}<span class="grow"><span class="t1" style="display:block">${esc(p.n)}</span><span class="t3">${plural(p.tr.length,'song')}</span></span>${has?`<span class="badge">Added</span>`:''}</button>`}).join('')}</div><div class="acts"><button class="btn btn-g" data-act="mclose">Done</button></div>`;
  }else if(m.type==='plform'){
    label=m.mode==='new'?'New playlist':'Edit playlist';
    body=`<h2>${m.mode==='new'?'New playlist':'Edit playlist'}</h2><div style="display:flex;flex-direction:column;gap:14px"><div class="field"><label for="mf-n">Name</label><input class="inp" id="mf-n" maxlength="60" value="${esc(m.n)}" placeholder="My playlist"></div><div class="field"><label for="mf-d">Description</label><textarea class="inp" id="mf-d" maxlength="200" placeholder="Optional">${esc(m.d)}</textarea></div>
    <div class="field"><label id="mf-al">Artwork</label><div class="artpick" role="group" aria-labelledby="mf-al"><button style="display:grid;place-items:center;background:var(--surface2);border:2px solid ${m.art==null?'var(--accent)':'var(--line)'};font-size:11px;font-weight:700" aria-pressed="${m.art==null}" data-act="mart" data-i="auto" aria-label="Automatic artwork from first track">Auto</button>${ART_PRESETS.map((a,i)=>`<button aria-pressed="${m.art===i}" data-act="mart" data-i="${i}" aria-label="Artwork ${i+1}"><span class="art ${A('pr'+i)}" style="display:block"></span></button>`).join('')}</div></div></div>
    <div class="acts"><button class="btn btn-g" data-act="mclose">Cancel</button><button class="btn btn-p" data-act="plsave">${m.mode==='new'?'Create':'Save'}</button></div>`;
  }else if(m.type==='confirm'){
    label=m.title;body=`<h2>${esc(m.title)}</h2><p class="sub">${esc(m.msg)}</p><div class="acts"><button class="btn btn-g" data-act="mclose">Cancel</button><button class="btn ${m.danger?'btn-d':'btn-p'}" data-act="mconfirm">${esc(m.ok)}</button></div>`;
  }else if(m.type==='form'){
    label=m.title;body=`<h2>${esc(m.title)}</h2><div class="field"><label for="mf-v">${esc(m.label)}</label><input class="inp" id="mf-v" maxlength="${m.max||40}" value="${esc(m.v)}"></div><div class="acts"><button class="btn btn-g" data-act="mclose">Cancel</button><button class="btn btn-p" data-act="mformsave">Save</button></div>`;
  }else if(m.type==='add'){
    label='Add songs';
    body=`<h2>${m.id==='queue'?'Add to queue':'Add songs'}</h2><div class="sbox" style="height:44px;margin-bottom:8px">${ic('search')}<input id="addq" type="search" placeholder="Search songs" aria-label="Search songs to add" autocomplete="off" data-input="addq"></div><div class="lst" id="addlist">${addList(m,'')}</div><div class="acts"><button class="btn btn-p" data-act="mclose">Done</button></div>`;
  }else if(m.type==='shelves'){
    label='Customize Home';
    body=`<h2>Customize Home</h2><p class="sub" style="margin-bottom:8px">Show, hide and reorder shelves. Quick Picks and Continue Listening always stay on top.</p>${S.shelves.map((sh,i)=>`<div class="row" style="padding:4px 0"><span class="grow" style="${sh.on?'':'opacity:.5'}"><b>${SH[sh.id].t}</b></span><button class="ib sm" data-act="shmove" data-i="${i}" data-d="-1" aria-label="Move ${SH[sh.id].t} up"${i===0?' disabled':''}>${ic('up')}</button><button class="ib sm" data-act="shmove" data-i="${i}" data-d="1" aria-label="Move ${SH[sh.id].t} down"${i===S.shelves.length-1?' disabled':''}>${ic('down')}</button><button class="ib sm" data-act="shtog" data-i="${i}" aria-pressed="${sh.on}" aria-label="${sh.on?'Hide':'Show'} ${SH[sh.id].t}">${ic(sh.on?'eye':'eyeoff')}</button></div>`).join('')}<div class="acts"><button class="btn btn-g" data-act="shreset">Reset</button><button class="btn btn-p" data-act="mclose">Done</button></div>`;
  }else if(m.type==='json'){
    label=m.mode==='export'?'Export data':'Restore backup';
    body=m.mode==='export'?`<h2>Your data</h2><p class="sub" style="margin-bottom:10px">Copy this JSON to keep a backup. It contains settings, playlists, likes, saved albums and follows.</p><pre class="json" id="jsonbox" tabindex="0">${esc(m.text)}</pre><div class="acts"><button class="btn btn-g" data-act="mclose">Close</button><button class="btn btn-p" data-act="copyjson">${ic('check')} Copy</button></div>`:`<h2>Restore from backup</h2><p class="sub" style="margin-bottom:10px">Paste a backup made by Melune. This replaces your current settings, playlists, likes, saved albums and follows.</p><textarea class="json" id="jsonin" aria-label="Backup JSON" placeholder="{ &quot;melune&quot;: 1, … }"></textarea><div class="acts"><button class="btn btn-g" data-act="mclose">Cancel</button><button class="btn btn-p" data-act="dorestore">Restore</button></div>`;
  }else if(m.type==='acct'||m.type==='acctjoin'){
    const x=Account.modal(m);label=x.label;body=x.body;
  }else if(m.type==='src'){
    const s=S.srcs.find(x=>x.id===m.id);label='Configure '+s.n;
    body=`<h2>Configure ${esc(s.n)}</h2><div style="display:flex;flex-direction:column;gap:14px"><div class="field"><label for="mf-sn">Display name</label><input class="inp" id="mf-sn" value="${esc(s.n)}" maxlength="40"></div></div><p class="t3" style="margin-top:10px">This only changes the name shown in Melune. Files are added with Add files or Add folder.</p><div class="acts"><button class="btn btn-g" data-act="mclose">Cancel</button><button class="btn btn-p" data-act="srcsave" data-id="${s.id}">Save</button></div>`;
  }
  return `<div class="scrim" data-act="mclose"></div><div class="mp" role="dialog" aria-modal="true" aria-label="${esc(label)}">${body}</div>`;
}
function addList(m,q){
  q=q.trim().toLowerCase();
  const pl=m.id==='queue'?null:S.pls.find(p=>p.id===m.id);
  let pool=TRACKS.filter(t=>true).concat(LOCAL.filter(()=>srcOn('dev')));
  if(q)pool=pool.filter(t=>(t.n+' '+tArtist(t)+' '+tAlbum(t)).toLowerCase().includes(q));else pool=pool.slice().sort((a,b)=>b.plays-a.plays);
  pool=pool.slice(0,40);
  if(!pool.length)return emptyState('search','No songs found','Try a different word.');
  return pool.map(t=>{const has=pl&&pl.tr.includes(t.id);return `<div class="tr"><span class="tr-main">${artEl(tArtKey(t))}<span class="txt"><span class="t1">${esc(t.n)}</span><span class="t2">${esc(tArtist(t))}${t.local?'':' · '+esc(tAlbum(t))}</span></span></span><button class="btn btn-g btn-s" data-act="addone" data-mode="${m.id}" data-id="${t.id}" aria-label="${has?'Add another copy of':'Add'} ${esc(t.n)}">${has?ic('check')+' Added':ic('plus')+' Add'}</button></div>`}).join('');
}
