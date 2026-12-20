import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { framePacing } from "../src/components/city/framePacing.ts";
const asset=url=>readFileSync(new URL("../public"+url,import.meta.url));
const json=name=>JSON.parse(readFileSync(new URL("../src/components/city/"+name+".json",import.meta.url)));
test("both contour streams reconstruct every metal bay exactly once",()=>{
  const {bays,metal}=json("streetMaps");
  const original=gunzipSync(asset(metal));
  const seen=new Set();
  for(const {url,slugs} of Object.values(json("contours"))){
    const bytes=gunzipSync(asset(url));
    let pos=0;
    for(const slug of slugs){
      assert(!seen.has(slug));
      seen.add(slug);
      const {offset,count}=bays[slug];
      assert.deepEqual(bytes.subarray(pos,pos+count*20),original.subarray(offset,offset+count*20));
      pos+=count*20;
    }
    assert.equal(pos,bytes.length);
  }
  assert.deepEqual(seen,new Set(Object.keys(bays)));
});
test("opening stream is complete, immutable, and shares directory with DOM",()=>{
  const {entries,url}=json("startupPack");
  const buf=asset(url);
  assert(url.includes(createHash("sha256").update(buf).digest("hex").slice(0,16)));
  assert(!entries.some(([name])=>name===json("directoryMarks").url));
  let offset=0;
  for(const [name,len,,preview] of entries){
    const data=buf.subarray(offset,offset+len);
    if(!preview) assert.deepEqual(data,asset(name));
    else assert.equal(data.toString("ascii",8,12),"WEBP");
    offset+=len;
  }
  assert.equal(offset,buf.length);
});
for(const hz of [60,90,120,144])test("refresh pacing at "+hz+"Hz, bounded downgrade/recovery",()=>{
  const pace=framePacing();
  let count=0,t=0;
  for(let i=0;i<hz*4;i++){
    if(pace.allow(t,true)){ pace.acknowledge(t+4,true);count++; }
    t+=1000/hz;
  }
  assert(Math.abs(count-240)<=1);
  for(let i=0;i<9;i++){t+=24;assert(pace.allow(t,true));pace.acknowledge(t+20,false);}
  assert.equal(pace.rate,30);
  for(let i=0;i<89;i++){t+=100/3;assert(pace.allow(t,true));pace.acknowledge(t+8,true);}
  assert.equal(pace.rate,30);
  t+=100/3;pace.allow(t,true);pace.acknowledge(t+8,true);
  assert.equal(pace.rate,60);
});
