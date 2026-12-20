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

test("regional sign outlines and maps cover every original address once",()=>{
  const {regions}=json("spatial");
  const {bays,metal}=json("streetMaps");
  const master=gunzipSync(asset(metal));
  const seen=new Set();
  for(const {url,slugs,rects,marks} of regions){
    const bytes=gunzipSync(asset(url));
    assert.equal(asset(marks).toString("ascii",8,12),"WEBP");
    assert.deepEqual(Object.keys(rects),slugs);
    let pos=0;
    for(const slug of slugs){
      assert(!seen.has(slug));
      seen.add(slug);
      const [u,v,w,h]=rects[slug];
      assert(u>=0&&v>=0&&w>0&&h>0&&u+w<=1&&v+h<=1,slug);
      const {offset,count}=bays[slug];
      assert.deepEqual(bytes.subarray(pos,pos+count*20),master.subarray(offset,offset+count*20));
      pos+=20*count;
    }
    assert.equal(pos,bytes.length);
  }
  assert.deepEqual(seen,new Set(Object.keys(bays)));
});
test("opening packets are independently addressable and exclude distant sign assets",()=>{
  const {regions,packs}=json("spatial");
  const seen=new Set();
  for(const packet of [json("startupPack"),...packs]){
    const bytes=asset(packet.url);
    assert(packet.url.includes(createHash("sha256").update(bytes).digest("hex").slice(0,16)));
    assert(bytes.length<1_000_000);
    let offset=0;
    for(const [url,length,,refine] of packet.entries){
      assert(!seen.has(url),url);
      seen.add(url);
      const data=bytes.subarray(offset,offset+length);
      assert.equal(data.length,length);
      if(!refine)assert.deepEqual(data,asset(url));
      else assert.equal(data.toString("ascii",8,12),"WEBP");
      offset+=length;
    }
    assert.equal(offset,bytes.length);
  }
  assert(!seen.has(json("streetMaps").marks));
  for(const [index,region] of regions.entries()){
    assert.equal(seen.has(region.marks),index===0);
    assert.equal(seen.has(region.url),index===0);
  }
});
test("a stationary background tick does not defer the next gesture",()=>{
  const p=framePacing();
  assert(p.allow(10,false));
  p.acknowledge(14,true);
  assert(p.allow(15,true));
  p.acknowledge(19,true);
  assert(!p.allow(20,true));
  assert(p.allow(32,true));
});
