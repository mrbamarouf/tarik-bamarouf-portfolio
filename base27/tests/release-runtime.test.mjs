import {test} from "node:test";
import assert from "node:assert/strict";
import {InstancedBufferAttribute} from "three";
import {invalidateSpan} from "../src/components/city/instanceVisibility.ts";
import {coldStall, retireRenderer} from "../src/components/city/rendererPolicy.ts";
import {framePacing} from "../src/components/city/framePacing.ts";
test("only cold first-draw stalls bypass the duplicate UI draw",()=>{
 for(const s of ["Plaza first frame stalled","House GPU did not complete the first frame","House preparation timed out","City preparation timed out","First GPU frame did not complete","Worker initialization timed out","Worker frame acknowledgement timed out"]){
  assert(coldStall(Error(s)));assert(coldStall(String(Error(s))));assert(coldStall(s));
 }
 for(const s of ["Context lost","WebGL context lost","City context recovery timed out","Other error"])assert(!coldStall(s));
});
test("renderer shutdown cancels main-document streams before losing their message ports",()=>{
 const events=[], w=new EventTarget();
 w.terminate=()=>events.push("terminate");
 w.addEventListener("cancel-streams",()=>events.push("abort"));
 retireRenderer(w);
 assert.deepEqual(events,["abort","terminate"]);
});
test("late animation callbacks are not charged to the GPU",()=>{
 const p=framePacing();
 for(let i=0;i<180;i++){
  const t=i*1000/60;
  if(p.allow(t,true)){p.dispatch(t+14);p.acknowledge(t+20,true)}
 }
 assert.equal(p.rate,60);
});
for(const n of [3,16])test("deferred partial uploads preserve each pending scalar for itemSize "+n,()=>{
 const a=new InstancedBufferAttribute(new Float32Array(40*n),n);
 a.addUpdateRange(2*n,n);a.addUpdateRange(36*n,n);
 invalidateSpan(a,12,14);invalidateSpan(a,7,10);
 assert.deepEqual(a.updateRanges,[{start:2*n,count:35*n}]);
 invalidateSpan(a,0,40);
 assert.deepEqual(a.updateRanges,[{start:0,count:40*n}]);
 a.clearUpdateRanges();invalidateSpan(a,17,18);
 assert.deepEqual(a.updateRanges,[{start:17*n,count:n}]);
});

import { waitForNetwork } from "../src/components/city/networkRecovery.ts";
test("a transient outage shares a recovery window and leaves no listener", t => {
 const target = new EventTarget();
 const nav = Object.getOwnPropertyDescriptor(globalThis,"navigator");
 const original = [globalThis.addEventListener,globalThis.removeEventListener];
 t.after(()=>{
   Object.defineProperty(globalThis,"navigator",nav);
   [globalThis.addEventListener,globalThis.removeEventListener]=original;
 });
 Object.defineProperty(globalThis,"navigator",{configurable:true,value:{onLine:true}});
 globalThis.addEventListener=target.addEventListener.bind(target);
 globalThis.removeEventListener=target.removeEventListener.bind(target);
 assert.equal(waitForNetwork(),undefined);
 navigator.onLine=false;
 const a=waitForNetwork();
 assert(a instanceof Promise);
 assert.equal(waitForNetwork(),a);
 navigator.onLine=true;
 target.dispatchEvent(new Event("online"));
 return a.then(()=>assert.equal(waitForNetwork(),undefined));
});
