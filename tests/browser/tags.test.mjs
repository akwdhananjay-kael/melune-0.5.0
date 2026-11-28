import fs from 'node:fs';import vm from 'node:vm';
const code=fs.readFileSync(new URL('../../tags.js',import.meta.url).pathname,'utf8')+'\n;globalThis.Tags=Tags;';
vm.runInThisContext(code);
const dir=process.argv[2];let fails=0;
const eq=(a,b,m)=>{const ok=JSON.stringify(a)===JSON.stringify(b);if(!ok){fails++;console.log('FAIL',m,'got',JSON.stringify(a),'want',JSON.stringify(b))}else console.log('ok  ',m)};
const rd=async p=>Tags.read(await fs.openAsBlob(dir+'/'+p));
let t=await rd('Fixture Album/01 Sine Three-Thirty.mp3');
eq([t.format,t.title,t.artist,t.album,t.albumArtist,t.year,t.genre,t.track],['mp3','Sine Three-Thirty','Test Tone Ensemble','Fixture Album','Test Tone Ensemble',2024,'Electronic',1],'mp3 id3v2');
eq([t.picture&&t.picture.mime,t.picture&&t.picture.data.length>100],['image/png',true],'mp3 cover art');
t=await rd('Fixture Album/02 Concert A.flac');
eq([t.format,t.title,t.album,t.year,t.genre,t.track],['flac','Concert A','Fixture Album',2024,'Electronic',2],'flac vorbis comment');
t=await rd('Fixture Album/03 Ogg Five-Fifty.ogg');
eq([t.format,t.title,t.artist,t.track],['ogg','Ogg Five-Fifty','Test Tone Ensemble',3],'ogg vorbis');
t=await rd('Other/aac_sixty.m4a');
eq([t.format,t.title,t.artist,t.album,t.year,t.track],['mp4','AAC Six-Sixty','Second Artist','Other Album',2023,1],'m4a atoms');
eq([t.picture&&t.picture.mime],['image/png'],'m4a cover');
t=await rd('Other/opus_eighty.opus');
eq([t.format,t.title,t.artist,t.track],['ogg','Opus Eighty-Eighty'.replace('Eighty-Eighty','Eight-Eighty'),'Second Artist',2],'opus tags');
t=await rd('Other/untagged tone.wav');
eq([t.format,t.title||null],['wav',null],'wav untagged');
eq(Tags.titleFromName('03 - Some_Title.flac'),'Some Title','title from filename');
// robustness: random garbage and truncated files must not throw
const junk=new Blob([crypto.getRandomValues(new Uint8Array(5000))]);eq((await Tags.read(junk)).format,'mp3','garbage is soft-failed');
const trunc=(await fs.openAsBlob(dir+'/Fixture Album/01 Sine Three-Thirty.mp3')).slice(0,300);const tr=await Tags.read(trunc);eq(typeof tr,'object','truncated mp3 is soft-failed');
const trunc2=(await fs.openAsBlob(dir+'/Other/aac_sixty.m4a')).slice(0,60);eq(typeof (await Tags.read(trunc2)),'object','truncated m4a is soft-failed');

t=await fs.openAsBlob?null:null;
{const a=await Tags.read(await fs.openAsBlob(process.argv[3]+'/isrc.mp3'));eq([a.title,a.isrc],['Isrc Tone','US-RC1-76-07839'],'mp3 TSRC');
const b=await Tags.read(await fs.openAsBlob(process.argv[3]+'/isrc.flac'));eq([b.isrc,b.iswc,b.mbid],['USRC17607840','T-034.524.680-1','f4a31f0a-5e2c-4a8d-9c11-123456789abc'],'flac ISRC/ISWC/MBID');}
console.log(fails?'FAILS '+fails:'all tag tests pass');
