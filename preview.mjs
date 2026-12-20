import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fork} from 'node:child_process';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.woff':'font/woff','.woff2':'font/woff2','.json':'application/json','.xml':'application/xml','.txt':'text/plain','.pdf':'application/pdf'};
const root=resolve('.vercel/output/static');
const port=Number(process.env.PORT||4316);
const year=process.argv[2];
const servers=year?[]:['26','27'].map(y=>fork('preview.mjs',[y]));
const app=year?(await import('./.vercel/output/functions/__server'+year+'.func/index.mjs')).default:null;
const listener=createServer(async(req,res)=>{
  try {
   const url=new URL(req.url,'http://127.0.0.1:'+port);
   if(app){
     const response=await app.fetch(new Request(url,{headers:req.headers}),{waitUntil:()=>{}});
     res.writeHead(response.status,Object.fromEntries(response.headers.entries()));
     res.end(Buffer.from(await response.arrayBuffer()));return;
   }
   const name=url.pathname==='/'?(url.searchParams.get('tb-intro')==='played'?'/_arrival-played.html':'/index.html'):/^\/2026\/?$/.test(url.pathname)?'/_played.html':/^\/2027\/?$/.test(url.pathname)?'/_city.html':decodeURIComponent(url.pathname);
   const path=resolve(root,'.'+name);
   if(path.startsWith(root+'/')&&(await stat(path).catch(()=>null))?.isFile()){
      let data=await readFile(path);
      const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
      if(range){
       const start=Number(range[1]),end=range[2]?Math.min(Number(range[2]),data.length-1):data.length-1;
       res.statusCode=206;
       res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+data.length);
       data=data.subarray(start,end+1)
      }
      res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream');
      res.setHeader('Content-Length',data.length);
      res.setHeader('Cache-Control',/^\/(assets|walk\/baked)\//.test(name)
        ? 'public,max-age=31536000,immutable'
        : /^\/(district|materials|kayan|walk\/(?:v[0-9]+|house))\//.test(name) ? 'public,max-age=86400' : 'no-cache');
      res.end(data);return;
   }
   const origin='http://127.0.0.1:'+(port+(url.pathname.startsWith('/2027/')?27:26));
   const response=await fetch(origin+url.pathname+url.search,{redirect:'manual'});
   res.writeHead(response.status,Object.fromEntries(response.headers.entries()));
   res.end(Buffer.from(await response.arrayBuffer()));
  }catch(e){ console.error(e);res.writeHead(500).end(String(e)) }
});
listener.listen(port+Number(year||0),'127.0.0.1',()=>{if(!year)console.log('http://127.0.0.1:'+port)});
if(year)process.on('disconnect',()=>process.exit(0));
else for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{servers.forEach(c=>c.kill());process.exit(0)});
