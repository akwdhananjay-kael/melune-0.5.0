/* ===== MELUNE · SAMPLE DATA =====
   All artists, albums, tracks and numbers below are invented sample data for the Part 1 prototype.
   Part 2 replaces this module with the real catalogue / library repository. */
const PAL={
  teal:['#04121f','#0c5d73','#6ff0e0'],violet:['#0b0f2b','#3a3fa8','#a9b4ff'],sunset:['#1a0a1f','#8a2d5c','#ffb067'],
  lime:['#07140f','#1f5a3a','#c6f432'],coral:['#1c0b10','#a8354a','#ff9f8a'],amber:['#150d05','#7a4a12','#ffd37a'],
  ice:['#06131f','#2b6f9e','#d7f3ff'],magenta:['#12061f','#6b21a8','#ff7ad9'],forest:['#05120b','#1c5c45','#9de8c0'],
  slate:['#0a0f16','#37506a','#9fc4e0'],crimson:['#14060a','#7a1230','#ff6b8a'],mint:['#04161a','#127a6c','#b7ffe6'],
  ink:['#03070d','#14283f','#2ad4d0'],dusk:['#0d0b1f','#4a3c9a','#ffc2a8']
};
const GENRES=[
  {id:'dream',n:'Dream Pop',d:'Hazy guitars, soft vocals and wide, reverb-soaked space.',p:'orbs',c:'violet'},
  {id:'elec',n:'Electronic',d:'Pulsing synthesis, sharp rhythms and late-night energy.',p:'grid',c:'teal'},
  {id:'folk',n:'Indie Folk',d:'Warm acoustic storytelling with a lived-in feel.',p:'mount',c:'forest'},
  {id:'amb',n:'Ambient',d:'Slow textures and open space for focus or rest.',p:'waves',c:'ice'},
  {id:'synth',n:'Synthwave',d:'Neon arpeggios and retro-futurist drive.',p:'sun',c:'magenta'},
  {id:'rnb',n:'R&B',d:'Smooth grooves, layered harmony and late-evening mood.',p:'moon',c:'crimson'},
  {id:'jazz',n:'Jazz',d:'Brushed drums, warm horns and room to improvise.',p:'arch',c:'amber'},
  {id:'neo',n:'Neo-Classical',d:'Piano and strings in a modern, intimate register.',p:'rain',c:'slate'},
  {id:'alt',n:'Alt Rock',d:'Big choruses, restless guitars and open-window energy.',p:'stripes',c:'coral'},
  {id:'lofi',n:'Lo-Fi',d:'Dusty beats and mellow loops for long afternoons.',p:'blocks',c:'mint'},
  {id:'acou',n:'Acoustic',d:'Close-mic’d voices and wood-and-string warmth.',p:'rings',c:'amber'},
  {id:'post',n:'Post-Rock',d:'Slow-building crescendos and cinematic guitar swells.',p:'mount',c:'slate'}
];
const ARTISTS=[
  {id:'ar1',n:'Nova Vale',g:'dream',bio:'Sample artist. Shimmering, slow-tempo dream pop built around layered vocals.',p:'moon',c:'violet'},
  {id:'ar2',n:'Kairo Lane',g:'elec',bio:'Sample artist. Club-tempo electronics with a cinematic, after-dark edge.',p:'grid',c:'teal'},
  {id:'ar3',n:'The Quiet Harbor',g:'folk',bio:'Sample artist. Gentle folk songs recorded close to the microphone.',p:'mount',c:'forest'},
  {id:'ar4',n:'Ione Marsh',g:'amb',bio:'Sample artist. Long-form ambient pieces made from field recordings and soft synths.',p:'waves',c:'ice'},
  {id:'ar5',n:'Delta Sixteen',g:'synth',bio:'Sample artist. Retro-leaning synthwave for night drives.',p:'sun',c:'magenta'},
  {id:'ar6',n:'Mira Solane',g:'rnb',bio:'Sample artist. Smooth, late-evening R&B with warm production.',p:'dots',c:'crimson'},
  {id:'ar7',n:'Brass Orchard',g:'jazz',bio:'Sample artist. A small jazz ensemble in the cool, unhurried tradition.',p:'arch',c:'amber'},
  {id:'ar8',n:'Sable Quartet',g:'neo',bio:'Sample artist. String quartet writing modern, minimal chamber pieces.',p:'rain',c:'slate'},
  {id:'ar9',n:'Vesper Kind',g:'alt',bio:'Sample artist. Guitar-driven alt rock with anthemic hooks.',p:'stripes',c:'coral'},
  {id:'ar10',n:'Lumen Fields',g:'lofi',bio:'Sample artist. Mellow beat tapes for studying and commuting.',p:'blocks',c:'mint'},
  {id:'ar11',n:'Ashe & Ember',g:'acou',bio:'Sample artist. Acoustic duo with harmonies and a front-porch feel.',p:'rings',c:'amber'},
  {id:'ar12',n:'Hollow Static',g:'post',bio:'Sample artist. Instrumental post-rock that builds slowly and lands big.',p:'mount',c:'dusk'}
];
/* t = pipe-separated track titles. m = mood/activity tags. added/rel = days ago. */
const ALBUMS=[
  {id:'al1',t:'Glasswater',ar:'ar1',y:2025,g:'dream',m:'calm relax rainy winddown reading',added:3,rel:240,p:'rings',c:'violet',tr:'Tidewalk|Glasswater|Paper Moons|Slow Lanterns|Halfway Home Light'},
  {id:'al2',t:'Night Index',ar:'ar2',y:2026,g:'elec',m:'nightdrive energetic focus commute roadtrip',added:1,rel:9,p:'grid',c:'teal',tr:'Index Zero|Neon Relay|Overpass|Signal Bloom|Last Exit 9'},
  {id:'al3',t:'Orchard Hours',ar:'ar3',y:2024,g:'folk',m:'calm rainy cooking reading relax',added:12,rel:610,p:'mount',c:'forest',tr:'Orchard Hours|Linen & Rain|Small Kitchen Light|Harbor Song|Fieldnotes|Auld Lang Syne (Harbor Version)'},
  {id:'al4',t:'Meridian Fields',ar:'ar4',y:2025,g:'amb',m:'focus study instrumental relax reading winddown',added:20,rel:330,p:'waves',c:'ice',tr:'Meridian I|Low Cloud|Salt Air|Quiet Machines|Drift Study'},
  {id:'al5',t:'Chrome Coast',ar:'ar5',y:2026,g:'synth',m:'nightdrive energetic roadtrip workout',added:6,rel:21,p:'sun',c:'magenta',tr:'Chrome Coast|Midnight Overdrive|Taillight Weather|Palm Static|Rearview Heat'},
  {id:'al6',t:'Velvet Static',ar:'ar6',y:2025,g:'rnb',m:'nightdrive relax cooking winddown',added:30,rel:150,p:'moon',c:'crimson',tr:'Velvet Static|After the Rain Check|Soft Landing|Candle Math|Slow Burn Signal'},
  {id:'al7',t:'Blue Room Sessions',ar:'ar7',y:2024,g:'jazz',m:'focus study instrumental rainy cooking reading',added:45,rel:700,p:'arch',c:'amber',tr:'Blue Room|Quarter Past Rain|Brass & Honey|Late Bus Blues|Dusk Waltz'},
  {id:'al8',t:'Winterlight Études',ar:'ar8',y:2025,g:'neo',m:'study focus instrumental calm reading winddown',added:18,rel:280,p:'rain',c:'slate',tr:'Étude in Pale Blue|Frost Lace|Candle Nocturne|Winterlight|The Long Corridor'},
  {id:'al9',t:'Rooftop Static',ar:'ar9',y:2026,g:'alt',m:'energetic workout commute roadtrip',added:8,rel:35,p:'stripes',c:'coral',tr:'Rooftop Static|Burn the Map|Loud Weather|Third Floor Lights|Run It Back'},
  {id:'al10',t:'Study Hall Tapes',ar:'ar10',y:2025,g:'lofi',m:'study focus relax rainy commute',added:2,rel:190,p:'blocks',c:'mint',tr:'Pencil Sketch|Window Seat|Bus Stop Steam|Cold Brew|Folded Notes|Sunday Library'},
  {id:'al11',t:'Porch Light',ar:'ar11',y:2024,g:'acou',m:'calm relax cooking roadtrip winddown',added:60,rel:520,p:'rings',c:'amber',tr:'Porch Light|Wooden Stairs|Kettle Song|Open Road Lullaby|Home by Seven|Amazing Grace (Porch Version)'},
  {id:'al12',t:'Open Skies',ar:'ar12',y:2026,g:'post',m:'energetic focus instrumental workout roadtrip',added:5,rel:52,p:'mount',c:'dusk',tr:'Open Skies|Long Exposure|Ridgeline|Thunder Without Rain|Afterglow'},
  {id:'al13',t:'Night Garden',ar:'ar1',y:2024,g:'dream',m:'calm nightdrive relax winddown',added:75,rel:560,p:'orbs',c:'sunset',tr:'Moth Light|Night Garden|Velvet Hour|Borrowed Stars'},
  {id:'al14',t:'Cartography of Rain',ar:'ar4',y:2023,g:'amb',m:'rainy calm instrumental relax reading winddown',added:90,rel:900,p:'rain',c:'ice',tr:'Petrichor|Grey Atlas|Umbrella Cities|Slow Delta'},
  {id:'al15',t:'Commute Loops',ar:'ar10',y:2024,g:'lofi',m:'focus commute study',added:40,rel:480,p:'stripes',c:'mint',tr:'Platform 4|Transfer Station|Window Fog|Last Carriage'},
  {id:'al16',t:'Gold Hour',ar:'ar6',y:2024,g:'rnb',m:'energetic cooking roadtrip relax',added:55,rel:640,p:'sun',c:'amber',tr:'Gold Hour|Honey Run|Sunroom|Paper Crown'},
  {id:'al17',t:'Wide Lanes',ar:'ar5',y:2025,g:'synth',m:'nightdrive workout energetic roadtrip',added:25,rel:260,p:'grid',c:'violet',tr:'Wide Lanes|Turbo Pastel|Exit Ramp Dreams|Grid Runner'}
];
const DUR_OVERRIDE={al3_5:168,al11_5:187};
/* Lyrics: only public-domain text is bundled. Timing for the synced sample is illustrative. */
const LYRICS={
  al3_5:{type:'synced',src:'Sample synced lyrics (public-domain text by Robert Burns, 1788). Timing is illustrative.',
    lines:[[8,'Should auld acquaintance be forgot,'],[20,'And never brought to mind?'],[32,'Should auld acquaintance be forgot,'],[44,'And auld lang syne?'],[62,'For auld lang syne, my dear,'],[74,'For auld lang syne,'],[86,'We’ll tak a cup o’ kindness yet,'],[100,'For auld lang syne.'],[120,'♪']]},
  al11_5:{type:'plain',src:'Sample plain lyrics (public-domain text, John Newton, 1779). No timing available for this track.',
    lines:['Amazing grace! how sweet the sound,','That saved a wretch like me!','I once was lost, but now am found,','Was blind, but now I see.','','’Twas grace that taught my heart to fear,','And grace my fears relieved;','How precious did that grace appear','The hour I first believed.']}
};
/* Imported local tracks (filled by library.js). Nothing is bundled: local music comes only from files the listener imports. */
const LOCAL=[];
const MOODS=[
  {id:'focus',n:'Focus',d:'Steady, low-distraction music for deep work.',p:'grid',c:'teal'},
  {id:'calm',n:'Calm',d:'Soft textures and unhurried tempos.',p:'orbs',c:'violet'},
  {id:'nightdrive',n:'Night Drive',d:'Neon, tail-lights and open road after dark.',p:'sun',c:'magenta'},
  {id:'rainy',n:'Rainy Day',d:'Grey skies, warm sounds, window-seat listening.',p:'rain',c:'slate'},
  {id:'instrumental',n:'Instrumental',d:'No vocals, all atmosphere.',p:'arch',c:'amber'},
  {id:'energetic',n:'Energetic',d:'Fast, bright and built to move.',p:'stripes',c:'coral'},
  {id:'study',n:'Study',d:'Quiet backdrops for reading and revision.',p:'blocks',c:'mint'},
  {id:'relax',n:'Relaxation',d:'Slow down and unwind.',p:'waves',c:'ice'}
];
const ACTIVITIES=[
  {id:'workout',n:'Workout',d:'Driving tempos to keep you going.',p:'stripes',c:'lime'},
  {id:'commute',n:'Commute',d:'Smooth loops for trains, buses and walks.',p:'blocks',c:'teal'},
  {id:'cooking',n:'Cooking',d:'Warm, easy music for the kitchen.',p:'rings',c:'amber'},
  {id:'reading',n:'Reading',d:'Gentle company for a good book.',p:'mount',c:'forest'},
  {id:'roadtrip',n:'Road Trip',d:'Windows down, volume up.',p:'sun',c:'sunset'},
  {id:'winddown',n:'Wind Down',d:'A slow landing at the end of the day.',p:'moon',c:'dusk'}
];
const MIXES=[
  {id:'mx1',n:'Evening Mix',d:'Tracks from artists you follow, arranged for the evening.',p:'moon',c:'dusk'},
  {id:'mx2',n:'Your Genre Mix',d:'A rotation drawn from the genres you picked in your profile.',p:'orbs',c:'teal'},
  {id:'mx3',n:'More Like Your Likes',d:'Unliked tracks from the genres you like most.',p:'dots',c:'sunset'},
  {id:'mx4',n:'Slow Start',d:'Calm, short tracks to ease into the day.',p:'waves',c:'mint'}
];
/* Featured (editorial) playlists: hand-curated, read-only. Tracks are space-separated track ids. */
const FEATURED=[
  {id:'fp1',n:'After Hours',d:'Late-night electronics, synth and slow R&B.',p:'moon',c:'violet',tr:'al2_0 al6_0 al5_1 al13_1 al17_0 al6_3 al2_4 al5_2 al13_3 al17_2'},
  {id:'fp2',n:'Deep Focus Sessions',d:'Ambient, jazz and chamber pieces without lyrics.',p:'grid',c:'ice',tr:'al4_0 al8_0 al7_0 al4_1 al8_1 al7_1 al14_0 al4_4 al8_3 al12_1'},
  {id:'fp3',n:'Golden Hour Drive',d:'Warm grooves and open-road guitars.',p:'sun',c:'amber',tr:'al16_0 al16_1 al9_0 al12_0 al11_3 al5_0 al16_2 al9_2 al3_3'},
  {id:'fp4',n:'Soft Landings',d:'Quiet folk and acoustic for the end of the day.',p:'rings',c:'forest',tr:'al11_0 al3_0 al11_1 al3_2 al1_0 al11_4 al3_4 al13_0'},
  {id:'fp5',n:'Weekend Reset',d:'Easy lo-fi and acoustic for slow mornings.',p:'blocks',c:'mint',tr:'al10_0 al10_1 al11_2 al10_3 al15_0 al3_1 al10_5 al10_4'},
  {id:'fp6',n:'Loud & Bright',d:'Alt rock and post-rock at full volume.',p:'stripes',c:'coral',tr:'al9_0 al9_1 al12_0 al9_2 al12_3 al9_4 al12_2 al5_3'}
];
const SEED_PLAYLISTS=[
  {id:'p1',n:'Late Night Loop',d:'Neon, neon and a little more neon.',tr:'al2_0 al2_1 al5_0 al5_1 al6_0 al13_1 al17_0 al2_4 al6_3',art:null},
  {id:'p2',n:'Morning Light',d:'Gentle starts.',tr:'al11_0 al3_0 al1_0 al16_0 al16_2 al11_3 al10_1',art:null},
  {id:'p3',n:'Deep Work',d:'No lyrics, no distractions.',tr:'al4_0 al4_1 al8_0 al8_1 al7_0 al10_0 al15_0 al4_4 al8_3',art:null},
  {id:'p4',n:'Weekend Drive',d:'',tr:'al5_0 al9_0 al12_0 al17_1 al16_1 al2_2 al9_2',art:null},
  {id:'p5',n:'Slow Evenings',d:'For the last hour of the day.',tr:'al1_1 al13_0 al14_0 al3_1 al6_2 al8_2 al11_1',art:null}
];
const SEED_LIKES='al1_1 al2_0 al3_1 al4_0 al5_0 al6_0 al7_0 al8_1 al9_0 al10_1 al11_0 al13_1'.split(' ');
const FEAT_RULES=[ // deterministic: chosen by time of day, never by a model
  {when:'morning',t:'Ready to focus?',d:'Steady, low-distraction music to start the day with a clear head.',co:'focus'},
  {when:'afternoon',t:'A bit of lift for the afternoon?',d:'Bright, fast-moving tracks to carry you through the second half of the day.',co:'energetic'},
  {when:'evening',t:'A little quieter today?',d:'Soft textures and unhurried tempos for the stretch between busy and asleep.',co:'calm'}
];
const AVATARS=[['moon','violet'],['rings','teal'],['orbs','sunset'],['waves','ice'],['sun','magenta'],['mount','forest'],['arch','amber'],['stripes','coral']];
const ACCENTS=[['Turquoise','#2ad4d0'],['Cyan','#3cc8ff'],['Lime','#c6f432'],['Violet','#a595ff'],['Coral','#ff7a6b'],['Amber','#ffb84d'],['Rose','#ff7ab6']];
const WALLPAPERS=[
  {id:'midnight',n:'Midnight',wa:'42,212,208',wao:.16,wb:'198,244,50',wbo:.06},
  {id:'aurora',n:'Aurora',wa:'70,230,160',wao:.15,wb:'150,110,255',wbo:.11},
  {id:'ocean',n:'Deep Ocean',wa:'50,140,255',wao:.17,wb:'42,212,208',wbo:.08},
  {id:'dusk',n:'Dusk',wa:'255,120,170',wao:.13,wb:'110,90,255',wbo:.12},
  {id:'ink',n:'Pure Black',wa:'0,0,0',wao:0,wb:'0,0,0',wbo:0}
];
const THEME_PRESETS=[
  {id:'black',n:'Pure Black',theme:'dark',accent:'#2ad4d0',play:'#c6f432',wp:'ink',r:18,base:'black'},
  {id:'midnight',n:'Midnight',theme:'dark',accent:'#2ad4d0',play:'#c6f432',wp:'midnight',r:18,base:'navy'},
  {id:'ocean',n:'Deep Ocean',theme:'dark',accent:'#3cc8ff',play:'#7be0ff',wp:'ocean',r:20},
  {id:'lime',n:'Lime Pulse',theme:'dark',accent:'#c6f432',play:'#c6f432',wp:'ink',r:14},
  {id:'dusk',n:'Rose Dusk',theme:'dark',accent:'#ff7ab6',play:'#ffc2a8',wp:'dusk',r:22},
  {id:'day',n:'Daylight',theme:'light',accent:'#12a8a4',play:'#7aa800',wp:'midnight',r:18}
];
const EQ_BANDS=['31','62','125','250','500','1k','2k','4k','8k','16k'];
const EQ_PRESETS={
  'Flat':[0,0,0,0,0,0,0,0,0,0],'Bass Boost':[6,5,4,2,0,0,0,0,0,0],'Vocal':[-2,-1,0,2,4,4,3,1,0,-1],
  'Treble':[0,0,0,0,0,1,3,4,5,6],'Acoustic':[4,4,3,1,1,1,2,3,3,2],'Late Night':[3,2,0,-1,-1,0,1,2,1,0]
};
const SOURCES=[
  {id:'cat',n:'Melune Sample Catalogue',kind:'Built-in sample data',status:'active',lock:true},
  {id:'dev',n:'Local files',kind:'Files you import · stored in this browser',status:'active'},
  {id:'srv',n:'Self-hosted server',kind:'Your own Melune server',status:'unavailable'},
  {id:'arc',n:'Public-domain archive',kind:'Open catalogue (planned)',status:'unavailable'}
];
