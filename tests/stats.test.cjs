const test=require('node:test'),assert=require('node:assert/strict'),Stats=require('../stats.js');
const NOW=new Date(2026,10,25,15,30).getTime();       // local time, so hour/day assertions hold in any timezone
const at=(d,h)=>new Date(2026,10,25-d,h,0).getTime();
const meta=id=>({a:{name:'Alpha',artist:'Ann',artistKey:'ann',genre:'Jazz'},b:{name:'Beta',artist:'Bob',artistKey:'bob',genre:'Rock'},c:{name:'Gamma',artist:'Ann',artistKey:'ann',genre:''}})[id]||null;
const H=[
 {id:'a',at:at(0,9),ms:200000,done:true},
 {id:'a',at:at(1,21),ms:180000,done:true},
 {id:'b',at:at(2,21),ms:60000,done:false},        // partial listen: counts time, not a play
 {id:'c',at:at(40,8),ms:100000,done:true},        // outside 30 days
 {id:'a',at:at(0,10),ms:999999,done:true,demo:true}// demo entry: never counted
];
test('empty history is inactive and invents nothing',()=>{
  const d=Stats.compute([],'30',meta,{now:NOW});assert.equal(d.active,false);assert.equal(d.ms,0);assert.equal(d.tracks.length,0);assert.equal(d.months.length,0);
});
test('totals use real events only and count plays separately from time',()=>{
  const d=Stats.compute(H,'30',meta,{now:NOW});
  assert.equal(d.events,3);assert.equal(d.plays,2);assert.equal(d.ms,440000);assert.equal(d.demoSkipped,1);assert.equal(d.active,true);
});
test('range filters by local calendar days',()=>{
  assert.equal(Stats.compute(H,'7',meta,{now:NOW}).events,3);
  assert.equal(Stats.compute(H,'30',meta,{now:NOW}).events,3);
  assert.equal(Stats.compute(H,'365',meta,{now:NOW}).events,4);
  assert.equal(Stats.compute(H,'all',meta,{now:NOW}).events,4);
});
test('rankings: tracks by plays then time; artists aggregate tracks',()=>{
  const d=Stats.compute(H,'365',meta,{now:NOW});
  assert.equal(d.tracks[0].id,'a');assert.equal(d.tracks[0].plays,2);
  assert.equal(d.artists[0].name,'Ann');assert.equal(d.artists[0].plays,3);   // a,a,c
  assert.deepEqual(d.genres.map(g=>g.name),['Jazz','Rock']);                  // untagged tracks add no genre
});
test('day buckets: 7 days, today last, minutes line up',()=>{
  const d=Stats.compute(H,'7',meta,{now:NOW});
  assert.equal(d.buckets.length,7);assert.equal(d.buckets[6].ms,200000);assert.equal(d.buckets[5].ms,180000);assert.equal(d.buckets[4].ms,60000);
  assert.equal(d.buckets.reduce((s,b)=>s+b.ms,0),d.ms);
});
test('12 month view buckets by calendar month',()=>{
  const d=Stats.compute(H,'365',meta,{now:NOW});assert.equal(d.buckets.length,12);
  assert.equal(d.buckets[11].ms,440000);assert.equal(d.buckets[10].ms,100000);        // Nov (this month) and Oct (the 40-day-old play)
});
test('busy hour counts by start hour',()=>{
  const d=Stats.compute(H,'30',meta,{now:NOW});assert.equal(d.busyHour,21);assert.equal(d.hours[9],200000);assert.equal(d.hours[21],240000);
});
test('monthly summaries name the top artist and skip empty months',()=>{
  const d=Stats.compute(H,'30',meta,{now:NOW});
  assert.equal(d.months.length,2);assert.equal(d.months[0].top,'Ann');assert.equal(d.months[0].ms,440000);
});
test('cap warning appears at the history limit; malformed entries are ignored',()=>{
  const many=Array.from({length:2000},(_,i)=>({id:'a',at:NOW-i*1000,ms:1000,done:false}));
  assert.equal(Stats.compute(many,'30',meta,{now:NOW}).capped,true);
  const d=Stats.compute([null,{id:'a'},{id:'a',at:'x',ms:1},{id:'zzz',at:NOW,ms:30000,done:true}],'30',meta,{now:NOW});
  assert.equal(d.events,1);assert.equal(d.tracks[0].name,'Unknown');
});
