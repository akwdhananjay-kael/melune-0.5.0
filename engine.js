/* ===== MELUNE · ENGINE =====
   Audio output for the web app.
   - Local tracks play through one HTMLAudioElement routed into a Web Audio graph:
       element -> mono stage -> preamp -> 10-band EQ -> master volume -> speakers (+ analyser for Melune Pulse)
   - Demo catalogue tracks have no audio. They use a visible clock (Engine.mode === 'demo') and are labelled "Demo" in the UI.
   - Provider streams: resolve() asks the provider registry (shared/providers.js) for a short-lived stream URL. Progressive audio plays natively;
     HLS plays natively where the browser supports it (Safari) or through hls.js when the page has loaded it; DASH needs dash.js. Without one of
     those the track fails with an honest message rather than pretending. Remote audio must be served with CORS headers because the Web Audio
     graph (EQ, volume, Pulse) reads the stream. Dropped connections and expired authorisations are recovered by re-resolving and resuming.
   The Player facade in core.js owns playback state; this file owns the audio device and reports events back to it. */
const EQ_FREQS=[31,62,125,250,500,1000,2000,4000,8000,16000];
const Engine={
  el:null,ctx:null,g:null,analyser:null,seq:0,pendingSeek:null,url:null,srcKind:null,expiresAt:0,hls:null,recovering:false,waitOnline:false,stallT:0,loadedId:null,mode:'none',switching:false,graphFailed:false,
  buf:{f:null,t:null},

  init(){
    if(this.el)return;
    const a=new Audio();a.preload='auto';a.setAttribute('aria-hidden','true');
    a.addEventListener('timeupdate',()=>{if(!this.switching)Player.onMediaTime()});
    a.addEventListener('ended',()=>{if(!this.switching)Player.ended()});
    a.addEventListener('error',()=>{if(this.switching||!this.loadedId)return;if(this.srcKind==='url')this.recover('error');else Player.onMediaError(this.loadedId,a.error)});
    a.addEventListener('playing',()=>{clearTimeout(this.stallT);Player.onMediaState('playing')});
    a.addEventListener('waiting',()=>{
      Player.onMediaState('waiting');
      if(this.srcKind==='url'){clearTimeout(this.stallT);this.stallT=setTimeout(()=>{if(S.play.on&&!this.switching&&this.el.readyState<3)this.recover('stalled')},12000)}   // buffering that never ends: re-authorise and reload
    });
    addEventListener('online',()=>{if(this.waitOnline){this.waitOnline=false;this.recover('online')}});
    a.addEventListener('pause',()=>{if(!this.switching&&!a.ended&&S.play.on&&this.mode==='audio'){S.play.on=false;Player.last=performance.now();renderTransport();Engine.syncSession();Persist.soon()}});
    a.addEventListener('durationchange',()=>Player.onDuration(a.duration));
    this.el=a;this.bindSession();
  },

  /* ----- audio graph ----- */
  ensureGraph(){
    if(this.g||this.graphFailed)return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext,ctx=new AC();
      const src=ctx.createMediaElementSource(this.el),mono=ctx.createGain(),pre=ctx.createGain(),master=ctx.createGain();
      const f=EQ_FREQS.map((hz,i)=>{const n=ctx.createBiquadFilter();n.type=i===0?'lowshelf':i===9?'highshelf':'peaking';n.frequency.value=hz;if(n.type==='peaking')n.Q.value=1.2;n.gain.value=0;return n});
      src.connect(mono);mono.connect(pre);let prev=pre;f.forEach(n=>{prev.connect(n);prev=n});prev.connect(master);master.connect(ctx.destination);
      const an=ctx.createAnalyser();an.fftSize=512;an.smoothingTimeConstant=.78;master.connect(an);
      this.ctx=ctx;this.g={src,mono,pre,f,master};this.analyser=an;
      this.buf={f:new Uint8Array(an.frequencyBinCount),t:new Uint8Array(an.fftSize)};
    }catch(e){this.graphFailed=true;this.g=null;this.ctx=null}
  },
  /* Reads Settings (EQ, preamp, mono) and the volume and applies them to the live graph. Safe to call at any time. */
  applyAudio(){
    const s=S.set,vol=clamp(S.play.vol,0,100)/100,g=this.g;
    if(g){
      const boost=s.eqOn?Math.max(0,...s.eqBands):0;   // headroom: lower the preamp by the largest boost so boosted bands do not clip
      g.pre.gain.value=Math.pow(10,((s.eqOn?s.eqPre:0)-boost)/20);
      g.f.forEach((n,i)=>{n.gain.value=s.eqOn?s.eqBands[i]:0});
      g.mono.channelCount=s.mono?1:2;g.mono.channelCountMode=s.mono?'explicit':'max';
      g.master.gain.value=vol*vol;
      if(this.el)this.el.volume=1;
    }else if(this.el)this.el.volume=vol;
  },
  /* Real audio data for Melune Pulse. Null when nothing is audibly playing, so the visualizer never pretends. */
  live(){
    if(!this.analyser||this.mode!=='audio'||!S.play.on||this.el.paused)return null;
    this.analyser.getByteFrequencyData(this.buf.f);this.analyser.getByteTimeDomainData(this.buf.t);
    const f=this.buf.f,avg=(a,b)=>{let s=0;for(let i=a;i<b;i++)s+=f[i];return s/(b-a)/255};
    return{bass:avg(0,6),mid:avg(6,40),high:avg(40,120),wave:this.buf.t};
  },

  /* ----- loading and transport ----- */
  release(){if(this.url){try{URL.revokeObjectURL(this.url)}catch(e){}this.url=null}},
  /* Source resolution. Today: a Blob in local storage. Provider adapters will return short-lived stream URLs here. */
  async resolve(t){
    if(t.local){const b=await Store.getBlob(t.id);return b?{kind:'blob',blob:b}:{kind:'missing'}}
    if(t.rec&&t.src&&typeof Reg!=='undefined'){
      try{const r=await Reg.resolvePlayback(t.rec,{quality:({low:'standard',normal:'standard',high:'high',lossless:'lossless'})[S.set.quality]||'standard',territory:S.set.region||undefined});return Object.assign({kind:'url'},r)}
      catch(e){return{kind:'provider',code:e.code||'provider',message:e.message,retryable:!!e.retryable}}
    }
    return{kind:'demo'};
  },
  async open(t,startPos=0,autoplay=true){
    this.init();const my=++this.seq;this.switching=true;this.loadedId=null;this.pendingSeek=null;
    try{this.el.pause()}catch(e){}
    const src=await this.resolve(t);
    if(my!==this.seq)return{stale:true};
    if(src.kind==='demo'){this.mode='demo';this.el.removeAttribute('src');const old=this.url;this.url=null;if(old)try{URL.revokeObjectURL(old)}catch(e){}this.switching=false;return{ok:true,demo:true}}
    this.mode='audio';
    if(this.hls){try{this.hls.destroy()}catch(e){}this.hls=null}
    if(src.kind==='missing'){this.switching=false;return{ok:false,reason:'missing'}}
    if(src.kind==='provider'){this.switching=false;this.srcKind=null;return{ok:false,reason:'provider',code:src.code,message:src.message,retryable:src.retryable}}
    const el=this.el,old=this.url;
    if(src.kind==='url'){
      this.srcKind='url';this.expiresAt=src.expiresAt;this.url=null;el.crossOrigin='anonymous';this.loadedId=t.id;
      if(old)try{URL.revokeObjectURL(old)}catch(e){}
      if(src.format==='hls'&&!el.canPlayType('application/vnd.apple.mpegurl')){
        if(window.Hls&&window.Hls.isSupported()){this.hls=new window.Hls();this.hls.loadSource(src.url);this.hls.attachMedia(el)}
        else{this.switching=false;this.loadedId=null;return{ok:false,reason:'format',message:'This browser can’t play HLS streams without a player library.'}}
      }else if(src.format==='dash'){
        this.switching=false;this.loadedId=null;return{ok:false,reason:'format',message:'DASH streams need a DASH player library, which this page has not loaded.'};
      }else el.src=src.url;
    }else{
      this.srcKind='blob';this.expiresAt=0;el.removeAttribute('crossorigin');
      this.url=URL.createObjectURL(src.blob);el.src=this.url;this.loadedId=t.id;
      if(old)try{URL.revokeObjectURL(old)}catch(e){}
    }
    const ready=await new Promise(res=>{
      const done=v=>{el.removeEventListener('loadedmetadata',ok);el.removeEventListener('error',bad);clearTimeout(to);res(v)};
      const ok=()=>done(true),bad=()=>done(false),to=setTimeout(()=>done(false),12000);
      el.addEventListener('loadedmetadata',ok);el.addEventListener('error',bad);
      if(el.readyState>=1)done(true);else if(el.error)done(false);
    });
    if(my!==this.seq)return{stale:true};
    if(!ready){this.switching=false;return this.srcKind==='url'?{ok:false,reason:'stream',message:'The stream could not be loaded. Check your connection.',retryable:true}:{ok:false,reason:'decode'}}
    if(this.pendingSeek!=null){startPos=this.pendingSeek;this.pendingSeek=null}
    if(startPos>0&&isFinite(el.duration))try{el.currentTime=Math.min(startPos,Math.max(0,el.duration-.25))}catch(e){}
    this.applyAudio();
    if(!autoplay){this.switching=false;return{ok:true}}
    return this.play(my);
  },
  async play(token){
    if(this.mode!=='audio')return{ok:true,demo:true};
    this.init();this.ensureGraph();this.applyAudio();
    try{if(this.ctx&&this.ctx.state==='suspended')await this.ctx.resume()}catch(e){}
    try{await this.el.play();this.switching=false;return{ok:true}}
    catch(e){
      if(token!=null&&token!==this.seq)return{stale:true};
      this.switching=false;
      return{ok:false,reason:e&&e.name==='NotAllowedError'?'blocked':e&&e.name==='AbortError'?'aborted':'decode'};
    }
  },
  pause(){if(this.mode==='audio'&&this.el)try{this.el.pause()}catch(e){}},
  /* a seek that arrives while the file is still loading is applied as soon as it is ready */
  seek(s){
    if(!this.el||this.mode==='demo')return;
    if(this.switching||this.el.readyState<1||!isFinite(this.el.duration)){if(this.switching)this.pendingSeek=s;return}
    if(this.srcKind==='url'&&this.expiresAt&&Date.now()>this.expiresAt-3000){this.recover('expired',s);return}   // the authorisation lapsed: get a new one before asking the server for another range
    try{this.el.currentTime=clamp(s,0,this.el.duration)}catch(e){}
  },
  /* Re-authorise and reload a provider stream at the current position. Up to 3 tries with backoff; waits for the network if it is down. */
  async recover(why,at){
    if(this.recovering||this.srcKind!=='url'||!this.loadedId)return;
    const id=this.loadedId,t=T[id];if(!t)return;
    this.recovering=true;Player.onMediaState('waiting');
    const pos=at!=null?at:(this.el.currentTime||S.play.pos||0),play=S.play.on;
    let done=false,last=null;
    for(let n=0;n<3&&!done;n++){
      if(!navigator.onLine){this.waitOnline=true;this.recovering=false;Player.onMediaState('waiting');return}
      if(n)await new Promise(r=>setTimeout(r,[0,1500,4000][n]));
      if(curId()!==id){this.recovering=false;return}
      const r=await this.open(t,pos,play);
      if(r.stale){this.recovering=false;return}
      if(r.ok)done=true;
      else{last=r;if(r.reason==='provider'&&r.retryable===false)break;if(r.reason==='format')break}
    }
    this.recovering=false;
    if(done){Player.onMediaState('recovered');return}
    Player.afterOpen(last||{ok:false,reason:'provider',message:'The stream could not be recovered.'},id);
  },
  /* true when the element holds the current track, so Play can resume instead of reloading */
  holds(id){return this.mode==='audio'&&this.loadedId===id&&this.el&&this.el.readyState>=1&&!this.el.error},
  stop(){this.seq++;this.switching=false;this.recovering=false;this.waitOnline=false;clearTimeout(this.stallT);if(this.hls){try{this.hls.destroy()}catch(e){}this.hls=null}if(this.el){try{this.el.pause()}catch(e){}}},

  /* ----- Media Session: lock-screen / media-key / browser media controls where the browser provides them ----- */
  bindSession(){
    if(!('mediaSession' in navigator))return;
    const h=(a,fn)=>{try{navigator.mediaSession.setActionHandler(a,fn)}catch(e){}};
    h('play',()=>Player.setOn(true));h('pause',()=>Player.setOn(false));
    h('previoustrack',()=>Player.prev());h('nexttrack',()=>Player.next());
    h('seekto',d=>{if(d&&d.seekTime!=null)Player.seek(d.seekTime)});
    h('seekbackward',d=>Player.seek(S.play.pos-((d&&d.seekOffset)||10)));
    h('seekforward',d=>Player.seek(S.play.pos+((d&&d.seekOffset)||10)));
    h('stop',()=>Player.setOn(false));
  },
  syncSession(){
    if(!('mediaSession' in navigator)||!S.q.list.length)return;
    const t=cur();if(!t)return;
    try{
      if(this.mode==='demo'){navigator.mediaSession.metadata=null;navigator.mediaSession.playbackState='none';return}   // demo tracks have no audio, so no system media controls
      navigator.mediaSession.metadata=new MediaMetadata({title:t.n,artist:tArtist(t),album:t.local?(t.album||''):tAlbum(t),artwork:t.artUrl?[{src:t.artUrl,sizes:'512x512',type:t.artMime||'image/jpeg'}]:[]});
      navigator.mediaSession.playbackState=S.play.on?'playing':'paused';
    }catch(e){}
  },
  syncPosition(){
    if(!('mediaSession' in navigator)||this.mode!=='audio'||!this.el||!isFinite(this.el.duration))return;
    try{navigator.mediaSession.setPositionState({duration:this.el.duration,position:Math.min(this.el.currentTime,this.el.duration),playbackRate:1})}catch(e){}
  }
};
