import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import * as T from "three";
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const { camera,frontage }=await server.ssrLoadModule("/src/components/city/lens3.ts");
const { measureStorefront,frameStorefronts }=await server.ssrLoadModule("/src/components/city/framing.ts");
const { survey,selectTrip,seats,quay,pier }=await server.ssrLoadModule("/src/components/city/Blocks.ts");
const { targetBounds,rayHitsTarget }=await server.ssrLoadModule("/src/components/city/districtTargets.ts");
const sizes=[[1440,900],[390,844],[344,882],[768,1024],[884,720]];
test("measure solid instanced geometry; transparent light and ground decal never alter framing",()=>{
 const group=new T.Group(),front=frontage(212,1);
 group.position.set(front.x,0,front.z);group.rotation.y=front.rotation;
 const inst=new T.InstancedMesh(new T.BoxGeometry(8,9,6),new T.MeshStandardMaterial(),1);
 inst.setMatrixAt(0,new T.Matrix4().makeTranslation(0,4.5,-3));group.add(inst);
 group.add(new T.Mesh(new T.BoxGeometry(500,500,500),new T.MeshBasicMaterial({transparent:true,depthWrite:false})));
 const bounds=measureStorefront(group,212,"sip",false);
 assert.equal(bounds.corners.length,8);
 assert.equal(Math.max(...bounds.corners.map(c=>c.y)),9);
 for(const [w,h] of sizes){
  const shot=frameStorefronts(camera(203,w,h),[bounds],w,h);
  assert.equal(shot.framing.slug,"sip");
  const b=shot.framing.bounds;
  if(w<h) assert(b.left>=w*.05&&b.right<=w*.95&&b.top>=h*.1&&b.bottom<=h*.9);
  else {
    // Landscape turns the head while retaining the original position and fixed lens.
    const base=camera(203,w,h);
    for(const k of ["x","z","eye","focal"]) assert.equal(shot.pose[k],base[k]);
    assert(b.left<w/2 && b.right>w/2 && b.top<h/2 && b.bottom>h/2);
  }
  const poses=[202,203,204].map(s=>frameStorefronts(camera(s,w,h),[bounds],w,h).pose);
  assert(Math.abs(poses[2].yaw-poses[0].yaw)<.4);
  assert.deepEqual(frameStorefronts(camera(203,w,h),[bounds],w,h),shot);
 }
});
test("ray-tested real gate and project surfaces accept centered taps in all aspect ratios",()=>{
 for(const [w,h] of sizes)for(const [kind,s,trip] of [["screen",seats,"arena"],["marker",pier,"arena"],["port",quay,"port"]]){
  selectTrip("towers");survey(camera(0,w,h),w,h);
  selectTrip(trip);
  const p=camera(s,w,h);survey(p,w,h);
  const rect=targetBounds(p,kind,w,h);
  assert(rect,kind);
  const [x,y,width,height]=rect;
  assert(rayHitsTarget(p,kind,x+width/2,y+height/2,w,h),kind);
  if(y>25)assert(!rayHitsTarget(p,kind,x+width/2,0,w,h),kind+" sky");
 }
});
