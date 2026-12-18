const fs=require('node:fs');
const base='base27/src/components/city/';
function patch(name,changes){
 const path=base+name;
 let src=fs.readFileSync(path,'utf8');
 for(const [find,replace] of changes){
  const result=src.replace(find,()=>replace);
  if(result===src) throw new Error('Revision mismatch in '+name+' for '+find);
  src=result;
 }
 fs.writeFileSync(path,src);
}
const pub='base27/public/';
for (const n of ['kayan']) fs.cpSync('new/'+n,pub+n,{recursive:true});
fs.copyFileSync('new/kayan/logo.webp',pub+'district/marks/kayan-tuwaiq.webp');
for (const suffix of ['','-night']) fs.copyFileSync('new/expansion/port'+(suffix?'':'-day')+'.webp',pub+'district/i22'+suffix+'.webp');
for(const name of ['Portal.ts','Concourse.ts','Pier.ts','Foyer.ts','Jewel.ts','Blocks.ts','DistrictKit.ts','PortDistrict.ts','Stage3D.ts','StageScreen.ts','Harbor3D.ts','Truck3D.ts','Office3D.ts','OfficeSigns.ts','Arena.ts','Seafront.tsx','seafront.css','menu.css','kayanData.ts']) fs.copyFileSync('new/'+name,base+name);
patch('collection.ts',[
 [/export const localized\s*=/, 'import {kayanStudy} from "./kayanData";\nentrances.push({slug:"kayan-tuwaiq",name:"Kayan Tuwaiq",logo:"/kayan/logo.webp",number:"23",order:22,primary:0x112922,stone:0xeee8d9,accent:0xbdd79b,panel:"light",style:"port",layout:"port",crop:[0,0,368,370],study:kayanStudy("en"),disciplines:"Web design & development"} as unknown as Entry);\nexport const localized ='],
 [/localizeProject<ProjectData>\(entry.study, language\)/,'entry.slug==="kayan-tuwaiq" ? kayanStudy(language) as unknown as ProjectData : localizeProject<ProjectData>(entry.study, language)']
]);
patch('road3.ts',[
 ['{ key: "towers", ar: "الأبراج", en: "Towers", at: 253 }','{ key: "port", ar: "الميناء", en: "Port", at: 239 },\n  { key: "events", ar: "الستيج", en: "Arena", at: plazaStart-38 },\n  { key: "towers", ar: "الأبراج", en: "Towers", at: 253 + extension }'],
 [/site\(EX_AT,[^\n]+/, ''],
 ['return { at, side, face, slug, motif, level };','return { at: at >=262 ? at+extension : at, side, face, slug, motif, level };'],
 ['const surveyEnd = 360;', 'const surveyEnd = 360 + extension;'],
 ['[286, 38]', '[286 + extension, 38]'],['[327, 26]', '[327 + extension, 26]']
]);
fs.appendFileSync(base+'road3.ts','\nimport {extension,plazaStart} from "./Blocks";\n');
patch('streets3.ts',[
 ['tower(253 + i * 22','tower(253 + extension + i * 22'],
 ['tower(256 + i * 22','tower(256 + extension + i * 22'],
 ['s > 257 && s < 349','s > 257 + extension && s < 349 + extension']
]);
fs.appendFileSync(base+'streets3.ts','\nimport {extension} from "./Blocks";\n');
patch('route.ts',[
 [/plots\.flatMap\(/,'[...plots,...stops.map(e=>({at:(e.slug==="kayan-tuwaiq"?282:e.slug==="ex-events-exhibitions"?stadium:e.focus)+8,side:e.zone==="port"?-1:1,face:e.zone,slug:e.slug,motif:e.motif,level:0}))].sort((a,b)=>a.at-b.at).flatMap(']
]);
fs.appendFileSync(base+'route.ts','\nimport {stops,stadium} from "./Blocks";\n');
patch('engine3.ts',[
 ['const scene = new T.Scene(),','const scene = new T.Scene(), updateQuarters=createQuarters(scene),'],
 ['cache.begin();','updateQuarters(p.s,night); cache.begin();']
]);
fs.appendFileSync(base+'engine3.ts','\nimport {createQuarters} from "./PortDistrict";\n');
patch('District.tsx',[
 [/8_?500\s*\)/, '(initial.current.distance ? 50000 : 17500))'],
 [/scroll\.scrollTop\s*\/\s*stride\s*\+\s*START/,'toRoad(scroll.scrollTop / stride + START)'],
 [/scroll\.scrollTop\s*=\s*\(\(initial\.current\.distance\s*\?\?\s*START\)\s*-\s*START\)\s*\*\s*stride;/,'restoreTrip(initial.current.distance ?? START, (initial.current as any).districtPath); scroll.scrollTop=fromRoad(initial.current.distance ?? START)*stride;'],
 [/\(END\s*-\s*START\)\s*\*\s*stride/,'fromRoad(END)*stride'],
 ['const p = camera(s, w, h);','const p = camera(s, w, h); survey(p,w,h);'],
 ['const sites: WalkSite[] = tenants.map','const sites: WalkSite[] = tenants.filter(isStorefront).map'],
 [/<div className="shop-doors">\s*\{tenants\.map/,'<Seafront {...{ar,enter,active}} />\n        <div className="shop-doors">\n          {tenants.filter(isStorefront).map']
]);
fs.appendFileSync(base+'District.tsx','\nimport {Seafront} from "./Seafront";\nimport {isStorefront,survey,restoreTrip,trip,fromRoad,toRoad} from "./Blocks";\n');
{
 const f=base+'District.tsx';
 const t=fs.readFileSync(f,'utf8').replace(/live\.current\s*=\s*\{\s*distance:\s*s,/, 'live.current = { districtPath:trip, distance:s,').replace(/top:\s*\(at\s*-\s*START\)\s*\*\s*stride/,'top: fromRoad(at)*stride');
 fs.writeFileSync(f,t);
 fs.appendFileSync(base+'route.ts','\n');
 console.log('Road and visit',t.includes('districtPath:trip'));
}
patch('City.tsx',[
 [/visit\.distance\s*=\s*\(bySlug\(hash\.slice\(5\)\)\?\.at\s*\?\?\s*8\)\s*-\s*8/, 'visit.distance = hash==="door-junction"?246:hash==="door-pier"?256:hash==="door-arena"?298:hash==="door-events"?hall:(bySlug(hash.slice(5))?.at ?? 8)-8'],
 ['initialMode()', '(new URLSearchParams(window.location.search).get("scene")==="dusk" ? "night" : initialMode())'],
 ['mount(true);','mount(true); if(new URLSearchParams(window.location.search).get("lang")==="ar") setLanguage("ar");'],
 ['className="hamburger"','aria-haspopup="dialog" aria-expanded={menu} className="hamburger"'],
 ['className="walk-menu"','className="walk-menu" data-section={page}']
]);
fs.appendFileSync(base+'City.tsx','\nimport {hall} from "./Blocks";\nimport "./menu.css";\nimport "./seafront.css";\n');
console.log('Patched portfolio 27 navigation, promenade and Kayan details');
// Prevent analytics for preview visitors, including when following a private link.
if(process.env.VERCEL_ENV!=='production')for (const file of fs.readdirSync('base27/src',{recursive:true})){
 if(!/\.[jt]sx?$/.test(file))continue;
 const f='base27/src/'+file,s=fs.readFileSync(f,'utf8');
 if(s.includes('www.googletagmanager.com/gtag/js'))fs.writeFileSync(f,s.replaceAll('https://www.googletagmanager.com/gtag/js','/preview-no-tracking.js'))
}
fs.writeFileSync(pub+'preview-no-tracking.js','/* No analytics on the preview. */');
require('./new/motion.cjs');
require('./new/gallery.cjs');
// The gallery and the server must agree on the added 2027 storefront. The
// handler is route-local, so the 2026 catalogue and its URLs stay unchanged.
const workPath='base27/src/routes/work.$slug.tsx';
const routeText=fs.readFileSync(workPath,'utf8');
const newRoute=routeText.replace(/import\s*\{\s*BY_SLUG\s*\}\s*from\s*["']@\/lib\/case-studies["'];?/, `import {BY_SLUG as originalProjects} from "@/lib/case-studies";
import {kayanStudy} from "@/components/city/kayanData";
const BY_SLUG:typeof originalProjects={...originalProjects,"kayan-tuwaiq":kayanStudy("en") as unknown as (typeof originalProjects)[keyof typeof originalProjects]};`);
if(newRoute===routeText)throw Error('Missing project route');
fs.writeFileSync(workPath,newRoute);
console.log('Registered Kayan in the project page loader');
