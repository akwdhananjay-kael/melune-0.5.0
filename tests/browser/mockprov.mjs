import http from 'node:http';import fs from 'node:fs';
export function startMock(port,file){
  const buf=fs.readFileSync(file);
  const st={ttl:60000,tokens:new Map(),mints:0,streams:0,rejected:0,failNext:0,failAll:false,n:0};
  const srv=http.createServer((req,res)=>{
    const u=new URL(req.url,'http://x');
    res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Expose-Headers','Content-Range,Accept-Ranges,Content-Length');res.setHeader('Access-Control-Allow-Headers','range');
    if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
    if(u.pathname==='/mint'){st.mints++;const tok=++st.n,exp=Date.now()+st.ttl;st.tokens.set(tok,exp);
      res.setHeader('content-type','application/json');return res.end(JSON.stringify({url:`http://127.0.0.1:${port}/stream/${u.searchParams.get('id')}?tok=${tok}`,expiresAt:exp}))}
    if(u.pathname==='/ctl'){for(const[k,v]of u.searchParams)st[k]=v==='true'?true:v==='false'?false:Number(v);return res.end('ok')}
    if(u.pathname==='/stats'){res.setHeader('content-type','application/json');return res.end(JSON.stringify({mints:st.mints,streams:st.streams,rejected:st.rejected}))}
    if(u.pathname.startsWith('/stream/')){
      st.streams++;const exp=st.tokens.get(+u.searchParams.get('tok'));
      if(st.failAll||st.failNext>0){if(st.failNext>0)st.failNext--;st.rejected++;res.writeHead(503);return res.end('busy')}
      if(!exp||Date.now()>exp){st.rejected++;res.writeHead(403);return res.end('expired')}
      const r=req.headers.range;let a=0,b=buf.length-1,code=200;
      if(r){const m=/bytes=(\d*)-(\d*)/.exec(r);if(m){if(m[1]!=='')a=+m[1];if(m[2]!=='')b=Math.min(+m[2],buf.length-1);code=206}}
      const h={'content-type':'audio/mpeg','accept-ranges':'bytes','content-length':b-a+1};if(code===206)h['content-range']=`bytes ${a}-${b}/${buf.length}`;
      res.writeHead(code,h);return res.end(buf.subarray(a,b+1));
    }
    res.writeHead(404);res.end();
  });
  return new Promise(r=>srv.listen(port,'127.0.0.1',()=>r({st,close:()=>srv.close()})));
}
