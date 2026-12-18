const fs = require("node:fs");
const root=process.argv[2] || ".vercel/output/static";
const path=root+"/index.html";
const html=fs.readFileSync(path,"utf8");
const fontFiles=fs.readdirSync(root+"/assets");
function font(stem) {
 const file=fontFiles.find(name=>name.startsWith(stem+"-") && name.endsWith(".woff2"));
 if(!file) throw Error("Missing font "+stem);
 return "/assets/"+file;
}
const entry='<div id="entry-city"';
if(!html.includes(entry)||html.includes('id="tb-offer"')||!html.includes('id="gateway-ink"'))throw Error("Unexpected lobby");
const start=html.indexOf("<script>",html.indexOf(entry));
if(start<0)throw Error("No gateway script");
const pre=process.env.VERCEL_ENV==='preview'||process.argv[2]==='.';
const addon=fs.readFileSync("social.html","utf8")
 .replace("@@PREVIEW@@",String(pre))
 .replace("@@ARFONT@@",font("noto-naskh-arabic-arabic-wght-normal"))
 .replace("@@ENFONT@@",font("cormorant-garamond-latin-wght-normal"));
fs.writeFileSync(path,html.slice(0,start)+addon+'\n'+html.slice(start));
console.log("Integrated social browser invitation in portfolio gateway", pre ? "preview" : "standard");
