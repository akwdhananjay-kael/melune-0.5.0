/* ===== MELUNE · TAGS =====
   Dependency-free metadata readers for audio files the user imports.
   Formats: MP3 (ID3v1, ID3v2.2/2.3/2.4), FLAC, Ogg Vorbis, Ogg Opus, MP4/M4A (iTunes atoms), WAV (RIFF INFO / id3 chunk).
   The container is detected from the file's bytes, not its extension.
   Duration is not parsed here: the engine reads it from the browser's decoder, which is reliable for every format.
   Every reader fails soft: a damaged tag yields fewer fields, never an exception. */
const Tags=(()=>{
  const MAX_PIC=16*1024*1024,MAX_TAG=24*1024*1024;
  const G1=['Blues','Classic Rock','Country','Dance','Disco','Funk','Grunge','Hip-Hop','Jazz','Metal','New Age','Oldies','Other','Pop','R&B','Rap','Reggae','Rock','Techno','Industrial','Alternative','Ska','Death Metal','Pranks','Soundtrack','Euro-Techno','Ambient','Trip-Hop','Vocal','Jazz+Funk','Fusion','Trance','Classical','Instrumental','Acid','House','Game','Sound Clip','Gospel','Noise','Alt. Rock','Bass','Soul','Punk','Space','Meditative','Instrumental Pop','Instrumental Rock','Ethnic','Gothic','Darkwave','Techno-Industrial','Electronic','Pop-Folk','Eurodance','Dream','Southern Rock','Comedy','Cult','Gangsta','Top 40','Christian Rap','Pop/Funk','Jungle','Native American','Cabaret','New Wave','Psychedelic','Rave','Showtunes','Trailer','Lo-Fi','Tribal','Acid Punk','Acid Jazz','Polka','Retro','Musical','Rock & Roll','Hard Rock'];
  const dec=(enc,b)=>{try{return new TextDecoder(enc).decode(b)}catch(e){return ''}};
  const rd=async(f,a,b)=>new Uint8Array(await f.slice(a,Math.min(b,f.size)).arrayBuffer());
  const ascii=(b,o,n)=>{let s='';for(let i=0;i<n&&o+i<b.length;i++)s+=String.fromCharCode(b[o+i]);return s};
  const u32b=(b,o)=>((b[o]<<24)|(b[o+1]<<16)|(b[o+2]<<8)|b[o+3])>>>0;
  const u32l=(b,o)=>((b[o+3]<<24)|(b[o+2]<<16)|(b[o+1]<<8)|b[o])>>>0;
  const synch=(b,o)=>((b[o]&127)<<21)|((b[o+1]&127)<<14)|((b[o+2]&127)<<7)|(b[o+3]&127);
  const clean=s=>String(s||'').replace(/\u0000+$/g,'').replace(/^﻿/,'').trim();
  const sniffPic=b=>b.length>3&&b[0]===0x89&&b[1]===0x50?'image/png':b[0]===0xFF&&b[1]===0xD8?'image/jpeg':b[0]===0x47&&b[1]===0x49?'image/gif':b[0]===0x52&&b[1]===0x49?'image/webp':'';
  const yearOf=s=>{const m=/(\d{4})/.exec(s||'');return m?+m[1]:null};
  const numOf=s=>{const m=/(\d+)/.exec(s||'');return m?+m[1]:null};

  /* ----- ID3 ----- */
  function decStr(enc,b){
    if(enc===1){const be=b.length>1&&b[0]===0xFE&&b[1]===0xFF;return clean(dec(be?'utf-16be':'utf-16le',b))}
    if(enc===2)return clean(dec('utf-16be',b));
    if(enc===3)return clean(dec('utf-8',b));
    return clean(dec('windows-1252',b));
  }
  /* split on terminator for the given encoding, returns [bytesBefore, indexAfter] */
  function cut(b,pos,enc){
    const w=(enc===1||enc===2)?2:1;
    for(let i=pos;i+w<=b.length;i+=w){if(b[i]===0&&(w===1||b[i+1]===0))return[b.subarray(pos,i),i+w]}
    return[b.subarray(pos),b.length];
  }
  function textFrame(b){if(!b.length)return '';const enc=b[0];const parts=[];let pos=1;
    while(pos<b.length){const[s,n]=cut(b,pos,enc);if(s.length)parts.push(decStr(enc,s));pos=n}
    return parts.filter(Boolean).join(' / ')}
  function genreOf(s){
    if(!s)return '';const m=/^\((\d+)\)\s*(.*)$/.exec(s);
    if(m)return m[2]||G1[+m[1]]||'';
    if(/^\d+$/.test(s))return G1[+s]||s;
    return s;
  }
  function unsync(b){const o=[];for(let i=0;i<b.length;i++){o.push(b[i]);if(b[i]===0xFF&&b[i+1]===0)i++}return Uint8Array.from(o)}
  function parseID3Body(buf,ver,flags){
    const out={};let pos=0;
    if(flags&0x80&&ver<4)buf=unsync(buf);
    if(flags&0x40){const sz=ver===4?synch(buf,0):u32b(buf,0)+4;pos=sz}
    const idLen=ver===2?3:4,hdr=ver===2?6:10;let pic=null,bestPicType=99;
    while(pos+hdr<=buf.length){
      const id=ascii(buf,pos,idLen);if(!/^[A-Z0-9]{3,4}$/.test(id))break;
      let size=ver===2?(buf[pos+3]<<16)|(buf[pos+4]<<8)|buf[pos+5]:ver===4?synch(buf,pos+4):u32b(buf,pos+4);
      const fl=ver>2?(buf[pos+8]<<8)|buf[pos+9]:0;
      let data=buf.subarray(pos+hdr,pos+hdr+size);pos+=hdr+size;
      if(size<=0||data.length<size)break;
      if(ver===4){if(fl&0x0001)data=data.subarray(4);if(fl&0x0002)data=unsync(data)}
      switch(id){
        case 'TIT2':case 'TT2':out.title=textFrame(data);break;
        case 'TPE1':case 'TP1':out.artist=textFrame(data);break;
        case 'TALB':case 'TAL':out.album=textFrame(data);break;
        case 'TPE2':case 'TP2':out.albumArtist=textFrame(data);break;
        case 'TYER':case 'TYE':case 'TDRC':case 'TDRL':if(!out.year)out.year=yearOf(textFrame(data));break;
        case 'TCON':case 'TCO':out.genre=genreOf(textFrame(data));break;
        case 'TSRC':case 'TRC':out.isrc=textFrame(data);break;
        case 'TRCK':case 'TRK':out.track=numOf(textFrame(data));break;
        case 'TPOS':case 'TPA':out.disc=numOf(textFrame(data));break;
        case 'USLT':case 'ULT':{
          const enc=data[0];const[,n]=cut(data,4,enc);const txt=decStr(enc,data.subarray(n));if(txt&&!out.lyrics)out.lyrics=txt;break}
        case 'APIC':case 'PIC':{
          const enc=data[0];let p=1,mime;
          if(id==='PIC'){mime='image/'+ascii(data,1,3).toLowerCase();p=4}else{const[m,n]=cut(data,1,0);mime=ascii(m,0,m.length);p=n}
          const type=data[p];p++;const[,n2]=cut(data,p,enc);const img=data.subarray(n2);
          const t=type===3?0:type+1;
          if(img.length&&img.length<MAX_PIC&&t<bestPicType){bestPicType=t;pic={mime:sniffPic(img)||(/\//.test(mime)?mime:'image/jpeg'),data:img.slice()}}
          break}
      }
    }
    if(pic)out.picture=pic;
    return out;
  }
  async function id3v2(f,at){
    const h=await rd(f,at,at+10);
    if(ascii(h,0,3)!=='ID3')return{tag:null,end:at};
    const ver=h[3],size=synch(h,6),total=size+10+((h[5]&0x10)?10:0);
    if(size>MAX_TAG||ver<2||ver>4)return{tag:null,end:at+total};
    const body=await rd(f,at+10,at+10+size);
    return{tag:parseID3Body(body,ver,h[5]),end:at+total};
  }
  async function id3v1(f){
    if(f.size<128)return null;
    const b=await rd(f,f.size-128,f.size);if(ascii(b,0,3)!=='TAG')return null;
    const s=(o,n)=>clean(dec('windows-1252',b.subarray(o,o+n)).replace(/\u0000.*$/,''));
    const o={title:s(3,30),artist:s(33,30),album:s(63,30),year:yearOf(s(93,4)),genre:G1[b[127]]||''};
    if(b[125]===0&&b[126])o.track=b[126];
    return o;
  }

  /* ----- Vorbis comments (FLAC, Ogg Vorbis, Opus) ----- */
  function vorbisComments(b,o){
    const out={};let pic=null;
    try{
      const vl=u32l(b,o);o+=4+vl;const n=u32l(b,o);o+=4;
      for(let i=0;i<n&&o+4<=b.length;i++){
        const l=u32l(b,o);o+=4;const s=dec('utf-8',b.subarray(o,o+l));o+=l;
        const eq=s.indexOf('=');if(eq<1)continue;
        const k=s.slice(0,eq).toUpperCase(),v=clean(s.slice(eq+1));
        switch(k){
          case 'TITLE':out.title=v;break;case 'ARTIST':if(!out.artist)out.artist=v;break;
          case 'ALBUM':out.album=v;break;case 'ALBUMARTIST':case 'ALBUM ARTIST':out.albumArtist=v;break;
          case 'DATE':case 'YEAR':if(!out.year)out.year=yearOf(v);break;
          case 'GENRE':if(!out.genre)out.genre=v;break;
          case 'ISRC':if(!out.isrc)out.isrc=v;break;case 'ISWC':if(!out.iswc)out.iswc=v;break;case 'MUSICBRAINZ_TRACKID':if(!out.mbid)out.mbid=v;break;
          case 'TRACKNUMBER':out.track=numOf(v);break;case 'DISCNUMBER':out.disc=numOf(v);break;
          case 'LYRICS':case 'UNSYNCEDLYRICS':if(!out.lyrics)out.lyrics=v;break;
          case 'METADATA_BLOCK_PICTURE':if(!pic){try{const raw=Uint8Array.from(atob(v),c=>c.charCodeAt(0));pic=flacPicture(raw)}catch(e){}}break;
        }
      }
    }catch(e){}
    if(pic)out.picture=pic;
    return out;
  }
  function flacPicture(b){
    let o=4;const ml=u32b(b,o);o+=4+ml;const dl=u32b(b,o);o+=4+dl+16;const n=u32b(b,o);o+=4;
    const img=b.slice(o,o+n);
    return img.length&&img.length<MAX_PIC?{mime:sniffPic(img)||'image/jpeg',data:img}:null;
  }
  async function flac(f){
    let pos=4,out={},pics=[];
    for(let guard=0;guard<64&&pos+4<=f.size;guard++){
      const h=await rd(f,pos,pos+4),last=h[0]&128,type=h[0]&127,len=(h[1]<<16)|(h[2]<<8)|h[3];
      pos+=4;
      if((type===4||type===6)&&len<MAX_TAG){
        const body=await rd(f,pos,pos+len);
        if(type===4)out={...vorbisComments(body,0),...out};
        else{const p=flacPicture(body),ptype=u32b(body,0);if(p)pics.push([ptype===3?0:ptype+1,p])}
      }
      pos+=len;if(last)break;
    }
    if(!out.picture&&pics.length){pics.sort((a,b)=>a[0]-b[0]);out.picture=pics[0][1]}
    return out;
  }
  async function ogg(f){
    for(let cap=1<<18;cap<=1<<24;cap<<=2){
      const b=await rd(f,0,cap);let o=0,pkts=[],cur=[],ok=false;
      while(o+27<=b.length&&ascii(b,o,4)==='OggS'){
        const ns=b[o+26];if(o+27+ns>b.length)break;
        let dl=0;const segs=[];for(let i=0;i<ns;i++){segs.push(b[o+27+i]);dl+=b[o+27+i]}
        if(o+27+ns+dl>b.length)break;
        let p=o+27+ns;
        for(const s of segs){cur.push(b.subarray(p,p+s));p+=s;if(s<255){const n=cur.reduce((a,c)=>a+c.length,0),m=new Uint8Array(n);let q=0;cur.forEach(c=>{m.set(c,q);q+=c.length});pkts.push(m);cur=[]}}
        o=p;if(pkts.length>=2){ok=true;break}
      }
      if(ok){
        const id=pkts[0],cm=pkts[1];
        if(ascii(id,1,6)==='vorbis'&&cm[0]===3)return vorbisComments(cm,7);
        if(ascii(id,0,8)==='OpusHead'&&ascii(cm,0,8)==='OpusTags')return vorbisComments(cm,8);
        return{};
      }
      if(b.length>=f.size)break;
    }
    return{};
  }

  /* ----- MP4 ----- */
  function atoms(b,s,e){
    const out=[];
    while(s+8<=e){
      let size=u32b(b,s),type=ascii(b,s+4,4),hl=8;
      if(size===1){size=u32b(b,s+8)*4294967296+u32b(b,s+12);hl=16}else if(size===0)size=e-s;
      if(size<hl||s+size>e)break;
      out.push({type,start:s+hl,end:s+size});s+=size;
    }
    return out;
  }
  async function mp4(f){
    let pos=0,moov=null;
    while(pos+8<=f.size){
      const h=await rd(f,pos,pos+16);let size=u32b(h,0),hl=8;const type=ascii(h,4,4);
      if(size===1){size=u32b(h,8)*4294967296+u32b(h,12);hl=16}else if(size===0)size=f.size-pos;
      if(size<hl)break;
      if(type==='moov'){if(size>MAX_TAG)return{};moov=await rd(f,pos+hl,pos+size);break}
      pos+=size;
    }
    if(!moov)return{};
    const udta=atoms(moov,0,moov.length).find(a=>a.type==='udta');if(!udta)return{};
    const meta=atoms(moov,udta.start,udta.end).find(a=>a.type==='meta');if(!meta)return{};
    const ilst=atoms(moov,meta.start+4,meta.end).find(a=>a.type==='ilst');if(!ilst)return{};
    const out={};
    for(const it of atoms(moov,ilst.start,ilst.end)){
      const d=atoms(moov,it.start,it.end).filter(a=>a.type==='data');if(!d.length)continue;
      const flags=u32b(moov,d[0].start)&0xFFFFFF,pl=moov.subarray(d[0].start+8,d[0].end);
      const txt=()=>clean(dec('utf-8',pl));
      switch(it.type){
        case '©nam':out.title=txt();break;case '©ART':out.artist=txt();break;case 'aART':out.albumArtist=txt();break;
        case '©alb':out.album=txt();break;case '©day':out.year=yearOf(txt());break;
        case '©gen':out.genre=txt();break;case 'gnre':out.genre=out.genre||G1[((pl[0]<<8)|pl[1])-1]||'';break;
        case 'trkn':if(pl.length>=4)out.track=(pl[2]<<8)|pl[3];break;case 'disk':if(pl.length>=4)out.disc=(pl[2]<<8)|pl[3];break;
        case '©lyr':out.lyrics=txt();break;
        case 'covr':if(pl.length&&pl.length<MAX_PIC)out.picture={mime:flags===14?'image/png':sniffPic(pl)||'image/jpeg',data:pl.slice()};break;
      }
    }
    return out;
  }

  /* ----- WAV ----- */
  async function wav(f){
    let pos=12;const out={};
    while(pos+8<=f.size){
      const h=await rd(f,pos,pos+12),id=ascii(h,0,4),size=u32l(h,4);
      if(id==='LIST'&&ascii(h,8,4)==='INFO'&&size<1<<20){
        const b=await rd(f,pos+12,pos+8+size);let o=0;
        while(o+8<=b.length){
          const k=ascii(b,o,4),l=u32l(b,o+4),v=clean(dec('utf-8',b.subarray(o+8,o+8+l)));
          if(k==='INAM')out.title=v;else if(k==='IART')out.artist=v;else if(k==='IPRD')out.album=v;else if(k==='ICRD')out.year=yearOf(v);else if(k==='IGNR')out.genre=v;else if(k==='ITRK')out.track=numOf(v);
          o+=8+l+(l&1);
        }
      }else if((id==='id3 '||id==='ID3 ')&&size<MAX_TAG){
        const r=await id3v2(f,pos+8);if(r.tag)Object.assign(out,r.tag);
      }
      pos+=8+size+(size&1);
    }
    return out;
  }

  /* ----- public ----- */
  async function read(file){
    let out={},format='unknown';
    try{
      const head=await rd(file,0,16),m4=ascii(head,4,4);
      if(ascii(head,0,4)==='fLaC'){format='flac';out=await flac(file)}
      else if(ascii(head,0,4)==='OggS'){format='ogg';out=await ogg(file)}
      else if(m4==='ftyp'){format='mp4';out=await mp4(file)}
      else if(ascii(head,0,4)==='RIFF'&&ascii(head,8,4)==='WAVE'){format='wav';out=await wav(file)}
      else{
        format='mp3';const r=await id3v2(file,0);out=r.tag||{};
        const v1=await id3v1(file);if(v1)for(const k in v1)if(!out[k]&&v1[k])out[k]=v1[k];
      }
    }catch(e){out={}}
    return{format,...out};
  }
  /* "03 - Some Title.flac" -> "Some Title" */
  const titleFromName=n=>String(n||'').replace(/\.[A-Za-z0-9]{2,5}$/,'').replace(/^\s*\d{1,3}\s*[-._)]\s*/,'').replace(/[_]+/g,' ').trim()||'Untitled';
  return{read,titleFromName};
})();
