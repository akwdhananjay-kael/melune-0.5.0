const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../shared/providers.js');
const {ProviderError}=P;
const rec=(id,over={})=>Object.assign({kind:'recording',id,title:'T '+id,source:{provider:'a',ref:id},rights:{recording:true,composition:'cleared',stream:true,offline:false,territories:null,from:null,to:null}},over);
const mk=(id,o={})=>Object.assign({id,name:id.toUpperCase(),kind:'remote',capabilities:{trackSearch:true,playback:true,quality:['standard','high']},
  async search(q){return{tracks:[rec(id+'1',{source:{provider:id,ref:'1'}})]}},
  async resolvePlayback(r,{quality}){return{url:'https://cdn.example/x.mp3?t=1',format:'progressive',quality,expiresAt:Date.now()+60000}}},o);
test('registration validates adapters',()=>{
  const R=P.createRegistry();
  assert.throws(()=>R.register({id:'Bad Id'}));
  assert.throws(()=>R.register({id:'x',capabilities:{trackSearch:true}}),/search/);
  assert.throws(()=>R.register({id:'x',capabilities:{playback:true}}),/playback/);
  R.register(mk('a'));assert.throws(()=>R.register(mk('a')),/already/);
  assert.equal(R.list().length,1);R.unregister('a');assert.equal(R.list().length,0);
});
test('capabilities: no playback means no advertised quality; unknown qualities dropped',()=>{
  assert.deepEqual(P.capabilities({playback:false,quality:['lossless']}).quality,[]);
  assert.deepEqual(P.capabilities({playback:true,quality:['lossless','ultra','standard']}).quality,['standard','lossless']);
  assert.equal(P.capabilities({trackSearch:'yes'}).trackSearch,false);
});
test('a failing provider does not affect others and is reported',async()=>{
  const R=P.createRegistry({timeoutMs:200});
  R.register(mk('good'));R.register(mk('boom',{async search(){throw new Error('kaput')}}));
  R.register(mk('slow',{search:()=>new Promise(()=>{})}));
  R.register(mk('garbage',{async search(){return 42}}));
  const r=await R.search('x');
  assert.equal(r.results.tracks.length,1);assert.equal(r.results.tracks[0].source.provider,'good');
  const codes=Object.fromEntries(r.errors.map(e=>[e.provider,e.code]));
  assert.deepEqual(codes,{boom:'provider',slow:'timeout',garbage:'bad_response'});
});
test('providers cannot impersonate each other and malformed results are dropped',async()=>{
  const R=P.createRegistry();
  R.register(mk('liar',{async search(){return{tracks:[rec('1',{source:{provider:'spotify',ref:'9'}}),{title:'no kind'},null]}}}));
  const r=await R.search('x');
  assert.equal(r.results.tracks.length,1);assert.equal(r.results.tracks[0].source.provider,'liar');assert.equal(r.errors[0].partial,true);
});
test('providers without the capability are skipped',async()=>{
  const R=P.createRegistry();R.register(mk('p',{capabilities:{artistSearch:true}}));R.get('p').search=async()=>({artists:[{id:'a1',name:'N'}]});
  const t=await R.search('x',{types:['tracks']});assert.equal(t.skipped.length,1);
  const a=await R.search('x',{types:['artists']});assert.equal(a.results.artists[0].provider,'p');
});
test('circuit breaker pauses a failing provider then recovers',async()=>{
  let t=1000,calls=0;const R=P.createRegistry({failThreshold:2,cooldownMs:5000,now:()=>t});
  R.register(mk('f',{async search(){calls++;if(calls<=2)throw new ProviderError('network','down');return{tracks:[]}}}));
  await R.search('x');await R.search('x');assert.equal(calls,2);
  const paused=await R.search('x');assert.equal(calls,2);assert.equal(paused.errors[0].code,'unavailable');assert.equal(paused.errors[0].retryable,true);
  t+=6000;const ok=await R.search('x');assert.equal(calls,3);assert.equal(ok.errors.length,0);assert.equal(R.health('f').state,'ready');
});
test('expired token is refreshed once, then succeeds',async()=>{
  let tok='old',refreshed=0;const R=P.createRegistry();
  R.register(mk('o',{async search(){if(tok==='old')throw new ProviderError('auth_expired','expired');return{tracks:[rec('1')]}},async refreshAuth(){refreshed++;tok='new'}}));
  const r=await R.search('x');assert.equal(refreshed,1);assert.equal(r.results.tracks.length,1);assert.equal(r.errors.length,0);
});
test('failed refresh marks the provider as needing sign-in',async()=>{
  const R=P.createRegistry();
  R.register(mk('o',{async search(){throw new ProviderError('auth_expired','expired')},async refreshAuth(){throw new ProviderError('auth_expired','refresh denied')}}));
  const r=await R.search('x');assert.equal(r.errors[0].code,'auth_expired');assert.equal(R.health('o').state,'needs_auth');
});
test('playback: rights are checked before the provider is asked',async()=>{
  let asked=0;const R=P.createRegistry();R.register(mk('a',{async resolvePlayback(){asked++;return{}}}));
  await assert.rejects(R.resolvePlayback(rec('1',{rights:null})),e=>e.code==='unavailable');
  await assert.rejects(R.resolvePlayback(rec('1',{rights:{recording:true,composition:'cleared',stream:true,territories:{allow:['US']}}}),{territory:'PK'}),e=>e.code==='region');
  await assert.rejects(R.resolvePlayback(rec('1',{rights:{recording:true,composition:'cleared',stream:false}})),e=>e.code==='unavailable');
  assert.equal(asked,0);
});
test('playback: validates URL, format, expiry and quality',async()=>{
  const R=P.createRegistry();const good={url:'https://cdn/x.mp3',format:'progressive',quality:'standard',expiresAt:Date.now()+9e4};
  const cases=[[{url:'http://cdn/x'},'https'],[{format:'rtmp'},'format'],[{expiresAt:0},'expired'],[{expiresAt:undefined},'expired'],[{quality:'lossless'},'declare'],[null,'Unreadable']];
  for(const[bad,msg]of cases){
    R.unregister('a');R.register(mk('a',{async resolvePlayback(){return bad===null?null:Object.assign({},good,bad)}}));
    await assert.rejects(R.resolvePlayback(rec('1')),e=>e.code==='bad_response'&&e.message.includes(msg),msg);
  }
  R.unregister('a');R.register(mk('a',{async resolvePlayback(){return good}}));
  const r=await R.resolvePlayback(rec('1'));assert.equal(r.url,good.url);assert.equal(r.downgraded,false);
  R.unregister('a');R.register(mk('a',{async resolvePlayback(){return Object.assign({},good,{url:'http://localhost:8080/s'})}}));
  assert.equal((await R.resolvePlayback(rec('1'))).format,'progressive');   // loopback http is allowed for self-hosting and tests
});
test('quality: never returns or advertises an unsupported level',async()=>{
  const R=P.createRegistry();let asked=null;
  R.register(mk('a',{async resolvePlayback(r,{quality}){asked=quality;return{url:'https://c/x',format:'hls',quality,expiresAt:Date.now()+9e4}}}));
  const r=await R.resolvePlayback(rec('1'),{quality:'lossless'});
  assert.equal(asked,'high');assert.equal(r.quality,'high');assert.equal(r.downgraded,true);
  assert.deepEqual(R.qualityOptions('a'),['standard','high']);
  assert.deepEqual(R.qualityOptions('a',{availableQualities:['standard','lossless']}),['standard']);
  await assert.rejects(R.resolvePlayback(rec('1',{availableQualities:['lossless']})),e=>e.code==='unavailable');
});
test('search-only provider cannot be asked to play',async()=>{
  const R=P.createRegistry();R.register(mk('a',{capabilities:{trackSearch:true,playback:false,quality:['high']}}));
  assert.deepEqual(R.get('a').capabilities.quality,[]);
  await assert.rejects(R.resolvePlayback(rec('1')),e=>e.code==='not_supported');
});
test('unknown or removed provider',async()=>{
  const R=P.createRegistry();
  await assert.rejects(R.resolvePlayback(rec('1',{source:{provider:'gone',ref:'1'}})),e=>e.code==='unavailable');
  assert.equal((await R.status('gone')).state,'not_configured');
});
