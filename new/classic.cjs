// Extend the native Portfolio 2026 data model. Run after the classic overlays.
const fs=require('node:fs');
const base='base26/src/';
const slug="kayan-tuwaiq", name="Kayan Tuwaiq";
const files=['hero','services','fleet','coverage','hero-mobile','services-mobile','fleet-mobile','coverage-mobile'];
const projectDir='assets/projects/'+slug+'/';
const read=file=>fs.readFileSync(base+file,'utf8');
const put=(file,data)=>fs.writeFileSync(base+file,data);
const q=JSON.stringify;
function edit(file,re,patch,check){
 const src=read(file), found=re.exec(src);
 if(!found){
   const clues=src.split('\n').filter(line=>check.test(line)).slice(0,7).map(line=>line.slice(0,116));
   throw Error('Classic source anchor missing in '+file+' '+re+' '+clues.join(' | '));
 }
 put(file,src.replace(re,(...args)=>patch(...args)));
}
const projectFile='lib/portfolio-projects.ts';
const home='routes/index.tsx', language='lib/language.tsx', detail='routes/work.$slug.tsx';
const names=[...read(projectFile).matchAll(/slug:\s*"([^"]+)"/g)].map(m=>m[1]);
if(names.length!==22 || new Set(names).size!==22 || names.includes(slug))throw Error('Review existing Portfolio 2026 list before inserting Kayan');
fs.mkdirSync(base+projectDir,{recursive:true});
fs.mkdirSync(base+'assets/client-logos/',{recursive:true});
for(const file of files) fs.copyFileSync('new/kayan/'+file+'.webp',base+projectDir+file+'.webp');
fs.copyFileSync('new/kayan/logo.webp',base+'assets/client-logos/kayan-tuwaiq.webp');
const imports=files.map((file,i)=>'import kayanFrame'+i+' from "@/'+projectDir+file+'.webp";').join('\n');
const strings={
 en:{
  name,
  category:"Logistics Website Design & Development",
  disciplines:"Website Design · UX/UI · Bilingual Development · Interactive Maps",
  intro:"A bilingual website for Kayan Tuwaiq that helps shippers choose the right service, check vehicle capacity and explore routes across Saudi Arabia.",
  details:{client:name,industry:"Transport & Logistics",services:"Website design, UX/UI, Arabic and English development, fleet explorer and interactive coverage map",year:"2026",platform:"Corporate Website"},
  overview:{
   challenge:"A shipment of fresh food and a load of dry goods call for different vehicles. Customers need to compare temperature, capacity and routes before requesting a quote.",
   approach:"I used the truck as a guide through the site. Visitors choose the cargo type, inspect the vehicle and check their route on a map before sending a transport request.",
   outcome:"Each decision leads to the next. On desktop, customers explore the fleet in chapters. On mobile, they follow the same steps in one continuous scroll."
  },
  gallery:[
   ["The first view","The truck introduces the brand alongside the two main actions, exploring services and requesting transport."],
   ["Transport services","Three distinct interiors show how chilled, frozen and dry freight travel."],
   ["Fleet explorer","Selecting a payload changes the vehicle view. Markers reveal the cargo box, refrigeration unit and cab."],
   ["Coverage across Saudi Arabia","A city selector and map connect the trip breakdown to the areas the fleet serves."],
   ["Mobile home","A compact header keeps the transport request in reach as the visitor scrolls."],
   ["Choosing a service","Tabs switch between the three cargo types, keeping the service description and request button together."],
   ["Vehicle details","Capacity options sit under the truck, with its key components marked directly on the image."],
   ["Mobile coverage map","The trip chart, city selector and route map follow one another vertically for a clear view on a phone."]
  ],
  reflection:"The most useful part of the fleet view is the link between a physical detail and a decision. A customer can inspect the cooling unit or compare payloads right where they choose a vehicle."
 },
 ar:{
  name:"كيان طويق",displayLocalizedIdentity:true,
  category:"تصميم وتطوير موقع للخدمات اللوجستية",
  disciplines:"تصميم المواقع · تجربة المستخدم · تطوير باللغتين · خرائط تفاعلية",
  intro:"صممت موقع كيان طويق بالعربية والإنجليزية ليساعد العميل على اختيار خدمة النقل المناسبة، ومقارنة حمولات المركبات، واستكشاف المسارات داخل المملكة.",
  details:{client:"كيان طويق",industry:"النقل والخدمات اللوجستية",services:"تصميم الموقع وتجربة المستخدم، التطوير بالعربية والإنجليزية، استعراض الأسطول وخريطة التغطية التفاعلية",year:"2026",platform:"موقع شركة"},
  overview:{
   challenge:"تختلف احتياجات شحنة الأغذية الطازجة عن البضائع الجافة. يحتاج العميل إلى معرفة درجة التبريد والحمولة والمسارات المتاحة قبل طلب النقل.",
   approach:"جعلت الشاحنة تقود رحلة العميل داخل الموقع. يختار نوع شحنته، ويستكشف المركبة المناسبة، ثم يراجع المسار على الخريطة قبل إرسال طلبه.",
   outcome:"يتنقل العميل بين خيارات النقل والأسطول والتغطية عبر فصول على الكمبيوتر، ويتابع الخطوات نفسها بالتمرير المتواصل على الجوال."
  },
  gallery:[
   ["الواجهة الرئيسية","تظهر شاحنة كيان طويق بجوار خياري استكشاف الخدمات وطلب النقل."],
   ["خدمات النقل","تعرض الصور تجهيزات صندوق الشحن لكل نوع من أنواع النقل المبرد والمجمد والجاف."],
   ["استكشاف الأسطول","يختار العميل الحمولة ويتعرف على صندوق الشحن ووحدة التبريد ومقصورة السائق من خلال علامات على الشاحنة."],
   ["التغطية داخل المملكة","يختار العميل المدينة ليتابع مسارات الرحلات على الخريطة ويقارن توزيعها حسب نوع النقل."],
   ["الرئيسية على الجوال","يبقى زر طلب النقل في أعلى الشاشة أثناء التمرير، وتظهر خدمات الشركة تحت المشهد الأول."],
   ["اختيار الخدمة","يتنقل العميل بين أنواع النقل الثلاثة ويجد وصف كل خدمة وزر طلبها في المكان نفسه."],
   ["تفاصيل المركبة","تظهر خيارات الحمولة تحت الشاحنة، وتحدد العلامات على الصورة مواقع أجزائها الرئيسية."],
   ["خريطة التغطية على الجوال","يتدرج العرض من توزيع الرحلات إلى اختيار المدينة ثم خريطة المسارات لتسهيل قراءتها على شاشة الجوال."]
  ],
  reflection:"ربطت تفاصيل المركبة بقرار اختيارها. يستطيع العميل معاينة وحدة التبريد ومقارنة الحمولات في المكان نفسه الذي يحدد فيه الشاحنة المناسبة."
 }
};
for(const item of Object.values(strings))item.gallery=item.gallery.map(([title,caption])=>({title,caption}));
const en=strings.en;
edit(projectFile,/export\s+const\s+portfolioProjects\b[^=]*=\s*\[[\s\S]*?\n\s*\](?:\s+as\s+const)?\s*;/,s=>{
 const i=s.lastIndexOf(']'), section=s.slice(0,i).trimEnd();
 return section+(section.endsWith(',')?'':',')+'\n  { n: "23", t: "Kayan Tuwaiq", slug: "kayan-tuwaiq", cat: '+q(en.category)+', img: kayanFrame0, year: "2026", disciplines: '+q(en.disciplines)+', span: "wide", ratio: "aspect-[16/10]" },\n'+s.slice(i);
},/portfolioProjects/);
put(projectFile,imports.split('\n')[0]+'\n'+read(projectFile));
edit(home,/const\s+clientLogos\b[^=;]*=\s*\[[\s\S]*?\n\s*\](?:\s+as\s+const)?\s*;/,s=>{
 const i=s.lastIndexOf(']'), section=s.slice(0,i).trimEnd();
 return section+(section.endsWith(',')?'':',')+'\n  { name: "Kayan Tuwaiq", image: kayanLogo, projectSlug: "kayan-tuwaiq", size: "medium" },\n'+s.slice(i);
},/clientLogos|client-marquee|mohammedBawazirTradingLogo/);
put(home,'import kayanLogo from "@/assets/client-logos/kayan-tuwaiq.webp";\n'+read(home));
edit(language,/const\s+projectCopy\b[^=;]*=\s*\{/,s=>s+'\n  "kayan-tuwaiq": '+q(strings)+',\n',/projectCopy|projectDisplay|mohammed-bawazir-trading/);
const detailData='{slug:"kayan-tuwaiq",name:"Kayan Tuwaiq",category:'+q(en.category)+',intro:'+q(en.intro)+',image:kayanFrame0,heroFit:"contain",details:'+q(en.details)+',overview:'+q(en.overview)+',reflection:'+q(en.reflection)+',url:"https://kayan-tuwaiq-4.vercel.app/en",gallery:['+en.gallery.map(({title,caption},i)=>'{title:'+q(title)+',caption:'+q(caption)+',image:kayanFrame'+i+',fit:"contain"}').join(',')+']}';
// The split route emits the index before module-side effects. Include
// the study directly in the array before either index is constructed.
edit(detail,/const\s+PROJECTS\b[^=]*=\s*\[[\s\S]*?\n\];/,s=>{
 const at=s.lastIndexOf(']'),items=s.slice(0,at).trimEnd();
 return items+(items.endsWith(',')?'':',')+'\n  '+detailData+',\n'+s.slice(at);
},/PROJECTS|BY_SLUG|case-studies/);
if(!detailData.endsWith(']}')) throw Error('Invalid Kayan gallery declaration');
put(detail,imports+'\n'+read(detail));
edit(detail,/href=\{project\.url\}/,()=> 'href={project.slug==="kayan-tuwaiq" && language==="ar" ? "https://kayan-tuwaiq-4.vercel.app/ar" : project.url}',/project.url/);
// Keep the 2026 figure component and caption typography. Only this project's
// four tall phone captures need a portrait frame instead of the landscape mask.
let view=read(detail);
view=view.replace(/(<figure\s[^>]*>\s*<div\s+)(?=className=\{.relative aspect-\[16\/9\])/,
 (_,s)=>s+'style={project.slug==="kayan-tuwaiq" ? (i<4? {aspectRatio:"16 / 10"} : {aspectRatio:i===7?"824 / 2008":"824 / 1736",width:"min(100%, 39svh, 440px)",marginInline:"auto"}) : undefined} ');
view=view.replace(/(<ProjectImage\s+src=\{project\.image\}\s+alt=\{project\.name\}[\s\S]*?\/>)/,(_,s)=>'<picture>{project.slug==="kayan-tuwaiq" && <source media="(orientation: portrait)" srcSet={kayanFrame4} />}'+s+'</picture>');
view=view.replace('<section className="project-detail__hero ', '<section data-kayan-cover={project.slug==="kayan-tuwaiq"?"yes":undefined} className="project-detail__hero ');
fs.appendFileSync(base+'styles.css',"\n/* Keep the project name over the vignette, clear of the website navigation. */\n.project-detail__hero[data-kayan-cover=\"yes\"] picture+div{\n background:linear-gradient(to bottom,#060707ed 0%,#0607079c 12%,transparent 31%,#07080714 42%,#06070792 65%,#060707 100%),linear-gradient(to right,#080907b8 0%,#08090777 47%,transparent 74%);\n}\n.project-detail__hero[data-kayan-cover=\"yes\"] .project-detail__copy{position:relative;isolation:isolate}\n.project-detail__hero[data-kayan-cover=\"yes\"] .project-detail__copy::before{\n content:\"\";position:absolute;inset:-6rem -6rem -10rem;z-index:-1;pointer-events:none;\n background:linear-gradient(to bottom,transparent 0,#060707ca 5.9rem,#060707ec 61%,#060707 100%);\n}\n@media(orientation:portrait){\n .project-detail__hero[data-kayan-cover=\"yes\"] picture+div{\n background:linear-gradient(to bottom,#060707 0%,#06070784 15%,transparent 30%,#06070742 45%,#060707ee 82%,#060707 100%);\n }\n}\n");
put(detail,view);
const metadata='lib/projectImages.ts';
if(fs.existsSync(base+metadata)){
 const meta=read(metadata).replace(/const\s+projectImageMetadataByPath\b[^=;]*=\s*\{/,s=>s+'\n'+files.map((file,i)=>'  "../'+projectDir+file+'.webp": { width:'+(i<4?1600:824)+', height:'+(i<4?1000:i===7?2008:1736)+' },').join('\n')+'\n');
 put(metadata,meta);
}
console.log('Classic 2026 Kayan',names.length+1,'projects,',files.length,'screens, native logo and bilingual study. Phone gallery/hero:',view.includes('824 / 1736'),view.includes('srcSet={kayanFrame4}'));
