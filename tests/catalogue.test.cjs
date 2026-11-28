const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../shared/catalogue.js'),R=require('../shared/rights.js');
test('ISRC normalising and validation',()=>{
  assert.equal(C.isrc('US-RC1-76-07839'),'USRC17607839');assert.equal(C.isrc('usrc17607839'),'USRC17607839');assert.equal(C.isrc('ISRC USRC17607839'),'USRC17607839');
  assert.equal(C.isrc('USRC1760783'),null);assert.equal(C.isrc('1SRC17607839'),null);assert.equal(C.isrc(''),null);assert.equal(C.isrc(null),null);
  assert.equal(C.isrcFmt('USRC17607839'),'US-RC1-76-07839');
});
test('ISWC checksum',()=>{
  assert.equal(C.iswc('T-034.524.680-1'),'T0345246801');
  assert.equal(C.iswc('T-034.524.680-2'),null);assert.equal(C.iswc('T0345246801'),'T0345246801');assert.equal(C.iswc('nonsense'),null);
  assert.equal(C.iswcFmt('T0345246801'),'T-034.524.680-1');
});
test('identifier queries',()=>{
  assert.deepEqual(C.idQuery('USRC17607839'),{kind:'isrc',value:'USRC17607839'});
  assert.deepEqual(C.idQuery('US-RC1-76-07839'),{kind:'isrc',value:'USRC17607839'});
  assert.equal(C.idQuery('Glasswater'),null);assert.equal(C.idQuery('hello world'),null);
  assert.equal(C.idQuery('f4a31f0a-5e2c-4a8d-9c11-123456789abc').kind,'mbid');
});
test('recording types come from version text only',()=>{
  const t=(s,h)=>C.classify(s,h);
  assert.equal(t('Live and Let Die'),'original');
  assert.equal(t('Tidewalk'),'original');
  assert.equal(t('Song (Live at the Roxy)'),'live');
  assert.equal(t('Song - Live'),'live');
  assert.equal(t('Song (Kairo Lane Remix)'),'remix');
  assert.equal(t('Song [2011 Remaster]'),'remaster');
  assert.equal(t('Song - Remastered 2015'),'remaster');
  assert.equal(t('Song (Acoustic)'),'acoustic');
  assert.equal(t('Auld Lang Syne (Harbor Version)'),'alternate');
  assert.equal(t('Song (Demo)'),'alternate');
  assert.equal(t('Song (Radio Edit)'),'alternate');
  assert.equal(t('Song','live'),'live');assert.equal(t('Song','bogus'),'original');
  assert.deepEqual(C.parseTitle('Song (Kairo Lane Remix)'),{base:'Song',version:'Kairo Lane Remix',type:'remix',label:'Remix'});
  assert.equal(C.parseTitle('Plain').version,'');
});
const mk=(title,isrc,ref,prov='p1',artist='Nova Vale')=>C.recording({title,isrc,artists:[{name:artist}]},{provider:prov,ref});
test('same title is never merged into one recording',()=>{
  const a=mk('Tidewalk',null,'1'),b=mk('Tidewalk',null,'2'),live=mk('Tidewalk (Live)','USRC17607839','3');
  assert.equal(C.sameRecording(a,b),false);assert.equal(C.sameRecording(a,live),false);
  assert.equal(C.mergeResults([a,b,live]).length,3);
  const rel=C.related(a,[a,b,live]);assert.equal(rel.length,2);
});
test('same ISRC from two providers is one recording with two sources',()=>{
  const a=mk('Tidewalk','USRC17607839','x','p1'),b=mk('Tidewalk (Remastered)','US-RC1-76-07839','y','p2');
  assert.equal(C.sameRecording(a,b),true);
  const m=C.mergeResults([a,b]);assert.equal(m.length,1);assert.equal(m[0].sources.length,2);
});
test('same provider+ref is the same recording; empty refs never match',()=>{
  assert.equal(C.sameRecording(mk('A',null,'7'),mk('A again',null,'7')),true);
  assert.equal(C.sameRecording(mk('A',null,''),mk('A',null,'')),false);
});
test('different artists with the same title are not related',()=>{
  assert.equal(C.related(mk('Home',null,'1','p','A'),[mk('Home',null,'2','p','B')]).length,0);
});
test('normalisation ignores accents and punctuation only for comparison',()=>{
  assert.equal(C.norm('Étude in Pale Blue!'),'etude in pale blue');
  const r=C.recording({title:'Étude',artists:[{name:'Sable Quartet'}],durationMs:12345.6},{provider:'x',ref:1});
  assert.equal(r.title,'Étude');assert.equal(r.durationMs,12346);assert.equal(r.id,'x:1');
});
test('rights: own files and demo entries',()=>{
  assert.equal(R.check(R.local()).ok,true);
  const d=R.check(R.demo());assert.equal(d.ok,true);assert.equal(d.noAudio,true);assert.equal(d.state,'demo');
});
const lic=o=>Object.assign({provider:'p',recording:true,composition:'cleared',stream:true,offline:false,territories:null,from:null,to:null},o);
test('rights: no record or no grant means not playable',()=>{
  assert.equal(R.check(null).ok,false);assert.equal(R.check(undefined).state,'unknown');
  assert.equal(R.check(lic({recording:false})).state,'no_recording');
  assert.equal(R.check(lic({composition:'missing'})).state,'no_composition');
  assert.equal(R.check(lic({composition:undefined})).ok,false);
  assert.equal(R.check(lic({stream:false})).state,'no_stream');
  assert.equal(R.check(lic({composition:'not_required'})).ok,true);
});
test('rights: licence window',()=>{
  const now='2026-06-01T00:00:00Z';
  assert.equal(R.check(lic({from:'2026-07-01'}),{now}).state,'not_yet');
  assert.equal(R.check(lic({to:'2026-05-31'}),{now}).state,'expired');
  assert.equal(R.check(lic({from:'2026-01-01',to:'2026-12-31'}),{now}).ok,true);
  assert.equal(R.check(lic({to:'garbage'}),{now}).ok,false,'malformed dates never count as valid');
});
test('rights: territories',()=>{
  const r=lic({territories:{allow:['US','GB'],deny:[]}});
  assert.equal(R.check(r,{territory:'us'}).ok,true);
  assert.equal(R.check(r,{territory:'PK'}).state,'region');
  assert.equal(R.check(r,{}).state,'region_unknown');
  const d=lic({territories:{allow:null,deny:['DE']}});
  assert.equal(R.check(d,{territory:'DE'}).state,'region');assert.equal(R.check(d,{territory:'FR'}).ok,true);assert.equal(R.check(d,{}).state,'region_unknown');
  assert.equal(R.check(lic({territories:null}),{}).ok,true);
});
test('rights: offline needs its own grant',()=>{
  assert.equal(R.check(lic({offline:false}),{},'offline').state,'no_offline');
  assert.equal(R.check(lic({offline:true}),{},'offline').ok,true);
  assert.equal(R.check(lic({stream:false,offline:true}),{},'offline').ok,true);
});
