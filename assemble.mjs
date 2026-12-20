import {cpSync, readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const dir='.vercel/output',target=dir+'/static';
const read=path=>readFileSync(path,'utf8'), json=path=>JSON.parse(read(path));
rmSync(dir,{recursive:true,force:true});
mkdirSync(target,{recursive:true});
const versions=[26,27].map(year=>json('base'+year+'/'+target+'/build-version.json').version);
if(versions[0]!==versions[1])throw Error('Release version mismatch');
for(const year of [26,27]){
 const base='base'+year+'/'+dir;
 cpSync(base+'/static',target,{recursive:true,filter:(src,dest)=>{
   if(existsSync(dest)&&!src.endsWith('/build-version.json')&&!src.endsWith('/sitemap.xml')&&readableFile(dest)) {
     if(!readFileSync(src).equals(readFileSync(dest)))throw Error('Conflicting assets '+src);
     return false;
   }
   return true;
 }});
 cpSync(base+'/functions/__server.func',dir+'/functions/__server'+year+'.func',{recursive:true});
 execFileSync(process.execPath,['render.mjs',String(year)],{stdio:'inherit'});
}
function readableFile(dest) { try { readdirSync(dest); return false } catch {return true} }

// Warm the classic entry styles and split modules only when the visitor
// actually approaches the left gate. These are the emitted content hashes.
const classicAssets=[...read(target+'/_played.html').matchAll(/<link rel="(?:stylesheet|modulepreload)" href="(\/assets\/[^"]+)"/g)].map(match=>match[1]);
const classicHints=`<script>addEventListener("classic-approach",()=>{for(const href of ${JSON.stringify(classicAssets)}){const hint=document.createElement("link");hint.rel="prefetch";hint.href=href;document.head.appendChild(hint)}},{once:true})</script>`;
// Start fetching Arabic type while the document is parsed, before hydration.
const arabicFonts=readdirSync(target+'/assets')
  .filter(f=>/^noto-(naskh|sans)-arabic-arabic-wght-normal-.*\.woff2$/.test(f))
  .map(f=>'/assets/'+f);
const preloadArabic='<script>try{if(localStorage.getItem("tarik-bamarouf-language")==="ar"){for(const href of '+JSON.stringify(arabicFonts)+'){const link=document.createElement("link");link.rel="preload";link.as="font";link.type="font/woff2";link.crossOrigin="anonymous";link.href=href;document.head.appendChild(link)}}}catch{}</script>';
// Begin parsing Three in its own worker before React hydrates the entry screen.
const workerFile=readdirSync(target+'/assets').find(f=>/^walk[.]worker-[\w-]+[.]js$/.test(f));
if(!workerFile)throw Error("Missing city worker");
const workerURL='/assets/'+workerFile;
const plazaWorker=readdirSync(target+'/assets').find(f=>/^house[.]worker-[\w-]+[.]js$/.test(f));
if(!plazaWorker)throw Error("Missing plaza worker");
if (!readFileSync('base26/src/assets/cinematic-hero.webp').equals(readFileSync('base27/src/assets/cinematic-hero.webp')) ||
    !readFileSync('base27/src/assets/cinematic-hero.webp').equals(readFileSync(target+'/walk/house/exhibition.webp')))
  throw Error('The gallery poster no longer matches the classic hero');
for (const file of readdirSync("base26/src/assets/projects/kayan-tuwaiq").filter(file => file.endsWith(".webp"))) {
  if (!readFileSync("base26/src/assets/projects/kayan-tuwaiq/"+file).equals(readFileSync(target+"/kayan/"+file)))
    throw Error("Kayan shared image does not match: "+file);
}
// Overlap the exterior pack with worker startup. Transfer chunks, not copies.
const plazaPack=json('base27/src/components/city/housePack.json').url;
// Run the capability test in parallel with hydration. A blocked worker or
// unavailable WebGL2 must not cause a speculative second asset download.
const probe=createRequire(new URL('./base27/package.json',import.meta.url))('esbuild').buildSync({
 stdin:{contents:'import {workerGraphics} from "./base27/src/components/city/graphicsSupport.ts"; if(!window.__tbWelcome&&!document.hidden)workerGraphics()',resolveDir:process.cwd()},
 bundle:true,write:false,minify:true,format:'iife',target:'es2020'
}).outputFiles[0].text;
// Start streaming while the module worker downloads. A missed message or
// stalled body releases the consumer to the existing per-resource fallback.
const warm=`function warm(w,url,index){
 if(Array.isArray(url)){url.forEach((part,i)=>warm(w,part,i));return}
 if(typeof MessageChannel!=="function"){w.postMessage({warm:true});return}
 const c=new MessageChannel(),port=c.port1,stop=new AbortController();
 // Fetch belongs to the window, not to the transferred canvas. Release
 // outstanding readers on navigation, initialization failure or expiry.
 const cancel=()=>stop.abort();
 w.addEventListener("cancel-streams",cancel);
 w.addEventListener("error",cancel);
 w.postMessage({warm:true,index,source:c.port2},[c.port2]);
 let timer;const reset=()=>{clearTimeout(timer);timer=setTimeout(()=>stop.abort(),8000)};reset();
 port.onmessage=()=>stop.abort();
 (async()=>{
  try{
   const read=()=>fetch(url,{signal:stop.signal,priority:"low"});
   let response;
   try{response=await read()}catch(e){
     // A network change can reach the document before a new worker.
     // Keep the pack intact rather than retrying all its members at once.
     if(navigator.onLine!==false||stop.signal.aborted)throw e;
     await new Promise(resolve=>{
       const done=()=>{clearTimeout(expiry);removeEventListener("online",done);stop.signal.removeEventListener("abort",done);resolve()};
       const expiry=setTimeout(done,3500);
       addEventListener("online",done);stop.signal.addEventListener("abort",done)
     });
     if(navigator.onLine===false||stop.signal.aborted)throw e;
     response=await read()
   }
   if(!response.ok||!response.body)return;
   const reader=response.body.getReader();
   for(;;){const {value,done}=await reader.read();if(done)break;reset();port.postMessage(value,[value.buffer])}
  }catch{}finally{
   clearTimeout(timer);w.removeEventListener("cancel-streams",cancel);w.removeEventListener("error",cancel);
   port.onmessage=null;port.postMessage(null);port.close()
  }
 })();
}`;
const opening=[json('base27/src/components/city/startupPack.json'),...json('base27/src/components/city/spatial.json').packs].map(p=>p.url);
const cityPack=opening.slice(0,2);
const hints=['District-*.js','startupAssets-*.js','District-*.css'].map(pattern=>{
 const [prefix,suffix]=pattern.split('*');
 const matches=readdirSync(target+'/assets').filter(f=>f.startsWith(prefix)&&f.endsWith(suffix));
 if(matches.length!==1)throw Error('Unexpected city chunk '+pattern);
 return '/assets/'+matches[0];
});
const sceneEntry=prefix=>{
 const names=readdirSync(target+'/assets').filter(f=>f.startsWith(prefix+'-')&&f.endsWith('.js'));
 if(names.length!==1)throw Error('Unexpected scene graph: '+prefix);
 return '/assets/'+names[0];
};
const shell=read(target+'/_city.html').match(/<script [^>]*type="module"[^>]*src="([^"]+)"/)?.[1];
if(!shell)throw Error("Missing application entry");
writeFileSync(target+'/scene-modules.json',JSON.stringify({version:versions[1],shell,
 District:hints[0],style:hints[2],engine3:sceneEntry('engine3'),houseEngine:sceneEntry('houseEngine')}));
const earlyPlaza=`<script>${probe}(async()=>{try{
 ${warm}
 const constrained=()=>document.hidden||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||"");
 const staged=new WeakSet();
 window.__completeOpening=w=>{
  if(staged.has(w)||constrained()||typeof MessageChannel==="undefined"||typeof ReadableStream==="undefined")return;
  staged.add(w);
  try{${JSON.stringify(opening.slice(2))}.forEach((url,i)=>warm(w,url,i+2))}catch{}
 };
 const prepareDistrict=()=>{
  if(constrained())return;
  for(const href of ${JSON.stringify(hints)}){
   if(document.head.querySelector('link[href="'+href+'"]'))continue;
   const link=document.createElement("link");
   if(href.endsWith(".css")){link.rel="preload";link.as="style"}else link.rel="modulepreload";
   link.href=href;link.crossOrigin="anonymous";link.onerror=()=>link.remove();document.head.appendChild(link)
  }
 };
 addEventListener("city-approach",prepareDistrict);
 if(!window.__tbWelcome&&(location.hash==="#city"||location.hash.startsWith("#door-")))prepareDistrict();
 if(window.__tbWelcome||location.hash||typeof Worker==="undefined"||typeof createImageBitmap!=="function"||!HTMLCanvasElement.prototype.transferControlToOffscreen)return;
 if(!await window.__tbGraphics)return;
 const w=new Worker("/assets/${plazaWorker}",{type:"module"});
 window.__plazaWorker=w;
 const discard=()=>{if(window.__plazaWorker===w){delete window.__plazaWorker;w.dispatchEvent(new Event("cancel-streams"));w.terminate()}};
 w.onerror=discard;setTimeout(discard,15000);
 // District adopts this worker on approach and primes the actual gate context.
 addEventListener("city-approach",()=>{
  if(window.__walkWorker||constrained())return;
  try{
    const city=new Worker("${workerURL}",{type:"module"});
    window.__walkWorker=city;warm(city,${JSON.stringify(cityPack)});
    const release=()=>{if(window.__walkWorker===city){delete window.__walkWorker;city.dispatchEvent(new Event("cancel-streams"));city.terminate()}};
    city.onerror=release;setTimeout(release,15000)
  }catch{}
 },{once:true});
 warm(w,${JSON.stringify(plazaPack)});
}catch{}})()</script>`;
const earlyWorker=`<script>(async()=>{try{
 ${warm}
 if(window.__tbWelcome||document.hidden||!await window.__tbGraphics)return;
 if(location.hash!=="#city"&&!location.hash.startsWith("#door-"))return;
 if(typeof Worker==="undefined"||typeof createImageBitmap!=="function"||!HTMLCanvasElement.prototype.transferControlToOffscreen)return;
 const w=new Worker("${workerURL}",{type:"module"});window.__walkWorker=w;
 const release=()=>{if(window.__walkWorker===w){delete window.__walkWorker;w.dispatchEvent(new Event("cancel-streams"));w.terminate()}};
 w.onerror=release;
 if(location.hash==="#city"){
  warm(w,${JSON.stringify(cityPack)});
 }
 setTimeout(release,15000)
}catch{}})()</script>`;

// Retry only a failed module. Slow hydration must never create a second root.
const recoveryScript='<script>('+function guard(){
 const ready=()=>!!document.querySelector('.jc[data-ready="true"]');
 let panel,timer,broken=false,attempts=0,busy=false;
 const updated=async()=>{
   const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),4500);
   try{
     const res=await fetch('/scene-modules.json',{cache:'no-store',signal:ctrl.signal});
     const url=(await res.json()).shell;
     if(/^\/assets\/[\w-]+\.js$/.test(url))return url;
   }catch{}finally{clearTimeout(timeout)}
 };
 async function retry(){
   if(ready()||busy)return;
   busy=true;
   const src=await updated()||document.querySelector('script[type=module][src]')?.getAttribute('src');
   if(src&&!ready()&&broken){
     broken=false;
     try{await import(src+'?boot='+ ++attempts)}catch{broken=true}
   }
   busy=false;
   if(!ready())show();
 }
 function show(){
   if(!document.body||ready()||panel)return;
   panel=document.createElement('aside');
   panel.style.cssText='position:fixed;inset:0;z-index:10000;display:grid;place-content:center;gap:18px;padding:24px;text-align:center;background:#0d1728;color:#fff3df;font:16px system-ui,sans-serif';
   panel.innerHTML='<p>تعذّر تشغيل الموقع · Unable to start</p><button style="color:#ffdfae">إعادة المحاولة · Retry</button><a href="/" style="color:inherit">عودة · Back</a>';
   panel.querySelector('button').onclick=()=>{if(broken)void retry();else if(!busy&&!ready())location.assign(location.href)};
   panel.querySelector('a').onclick=e=>{if(history.length>1){e.preventDefault();history.back()}};
   document.body.appendChild(panel);
 }
 function failed(e){
   if(e.target instanceof HTMLScriptElement&&e.target.type==='module'){
     broken=true;
     if(!attempts)void retry();else show();
   }
 }
 function online(){if(broken&&attempts<2)void retry()}
 const mounted=new MutationObserver(()=>{
   if(!ready())return;
   clearTimeout(timer);panel?.remove();mounted.disconnect();
   removeEventListener('error',failed,true);removeEventListener('online',online);
 });
 mounted.observe(document.documentElement,{attributes:true,childList:true,subtree:true,attributeFilter:['data-ready']});
 addEventListener('error',failed,true);addEventListener('online',online);
 Promise.resolve(window.__tbWelcome).then(()=>{if(!ready())timer=setTimeout(show,9500)});
}.toString()+')()</script>';
// Use the browser's prior document only for the return from the exhibition.
// The view underneath stays live. Release the prior page as soon as the
// courtyard paints, with a bounded native fade if WebGL is unavailable.
const sharedTransition='<style>@view-transition{navigation:auto}</style>';
const returnTransition=sharedTransition+`<style>
::view-transition-group(root){animation:none}
::view-transition-old(root){z-index:2;mix-blend-mode:normal;animation:exitGallery 180ms 950ms both}
::view-transition-new(root){mix-blend-mode:normal;animation:none}
html:has(.house-viewport canvas[data-fitted])::view-transition-old(root){animation:plazaReady 180ms both}
@keyframes exitGallery{from{opacity:1}to{opacity:0}}
@keyframes plazaReady{from{opacity:1}to{opacity:0}}
@media(prefers-reduced-motion:reduce){::view-transition-old(root){animation-duration:1ms!important}}
</style>`;
// The classic hero needs both cuts. Don't contend with the city or villa.
const classicType=readdirSync(target+'/assets')
 .filter(f=>/^cormorant-garamond-latin-wght-(normal|italic)-.*\.woff2$/.test(f))
 .map(f=>'<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/'+f+'">').join('');
for(const name of ['played','classic','city','arrival-played']){
 const page=target+'/_'+name+'.html';
 const arrival=name==='city'||name==='arrival-played';
 // Embedded-browser detection and worker warmup have no dependency on CSS.
 const source=read(page);
 const check=source.match(/<script id="tb-check">[\s\S]*?<\/script>/)?.[0];
 if(!check||!source.includes('<link rel="stylesheet"'))throw Error('Missing bootstrap anchor: '+name);
 const html=source.replace(check,'').replace('<link rel="stylesheet"',()=>check+(arrival?earlyPlaza+earlyWorker:'')+'<link rel="stylesheet"')
   .replace('</head>',()=>(arrival?'':classicType)+'</head>');
 writeFileSync(page,html.replace('</head>',preloadArabic+(name==='arrival-played'?returnTransition:sharedTransition)+(arrival?classicHints+recoveryScript:'')+'</head>'));
}
for(const dep of Object.keys(json('package.json').dependencies)){
 cpSync('node_modules/'+dep+'/LICENSE',target+'/licenses/'+dep.split('/').pop()+'.txt');
}
// Calculate the local sunrise on every visit, even when the initial HTML is edge-cached.
const bundle=createRequire(new URL('./base27/package.json',import.meta.url))('esbuild').buildSync({stdin:{contents:'import {isNight} from "./base27/src/components/city/sun.ts";export const dark=isNight(new Date());',resolveDir:process.cwd()},bundle:true,minify:true,format:'iife',globalName:'jeddah',write:false}).outputFiles[0].text;
const city=read(target+'/_city.html').replace(/const t=Date\.now\(\);const dark=m==="night"\|\|\(m!=="day"&&\(t<\d+\|\|t>=\d+\)\);/,()=>bundle+'const dark=m==="night"||(m!=="day"&&jeddah.dark);');
if (!city.includes('jeddah.dark')) throw Error('Sunrise logic missing');
writeFileSync(target+'/_city.html',city);
writeFileSync(target+'/index.html',city);
const arrivalPlayed=read(target+'/_arrival-played.html').replace(/const t=Date\.now\(\);const dark=m==="night"\|\|\(m!=="day"&&\(t<\d+\|\|t>=\d+\)\);/,()=>bundle+'const dark=m==="night"||(m!=="day"&&jeddah.dark);');
writeFileSync(target+'/_arrival-played.html',arrivalPlayed);
const home='https://tarikbamarouf.com';
const sitemap=read('base26/'+target+'/sitemap.xml');
const slugs=[...sitemap.matchAll(/<loc>https:\/\/tarikbamarouf\.com(\/[^<]*)<\/loc>/g)].map(m=>m[1]);
const extra=['/2026',...slugs.map(path=>'/2027'+(path==='/'?'':path))];
writeFileSync(target+'/sitemap.xml',sitemap.replace('</urlset>',extra.map(path=>'  <url><loc>'+home+path+'</loc></url>').join('\n')+'\n</urlset>'));
const original=json('base27/'+dir+'/config.json');
const headers=original.routes.slice(0,original.routes.findIndex(r=>r.handle==='filesystem'));
const entryHeaders={'cache-control':'public, max-age=0, must-revalidate','content-type':'text/html; charset=utf-8'};
const conf={version:3,routes:[
 {src:'^/$',has:[{type:'query',key:'tb-intro',value:'played'}],dest:'/_arrival-played.html',headers:entryHeaders},
 {src:'^/$',dest:'/_city.html',headers:{...entryHeaders,'cache-control':'public, max-age=0, must-revalidate'}},
 {src:'^/2026/?$',has:[{type:'query',key:'tb-intro',value:'played'}],dest:'/_played.html',headers:entryHeaders},
 {src:'^/2026/?$',dest:'/_played.html',headers:entryHeaders},
 {src:'^/2027/?$',dest:'/_city.html',headers:{...entryHeaders,'cache-control':'public, max-age=0, must-revalidate'}},
 {src:'^/(scene-modules|build-version)[.]json$',headers:{'cache-control':'public, max-age=0, must-revalidate'},continue:true},
 {src:'/intro/(.*)',headers:{'cache-control':'public, max-age=86400, stale-while-revalidate=604800'},continue:true},
 {src:'^/(scene(-phone|-wide|-tablet)?[.]webp|years[.]woff|opening/first/.*[.]webp)$',headers:{'cache-control':'public, max-age=86400, stale-while-revalidate=86400'},continue:true},
 ...headers,{handle:'filesystem'},
 {src:'^/2027/(.*)$',dest:'/__server27'},
 {src:'/(.*)',dest:'/__server26'}
]};
writeFileSync(dir+'/config.json',JSON.stringify(conf,null,2)+'\n');
console.log('Lobby, both entry pages and '+(slugs.length+extra.length)+' sitemap URLs ready.');
