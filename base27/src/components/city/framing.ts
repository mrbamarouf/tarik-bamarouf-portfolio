import * as T from "three";
import { bearing, type camera } from "./lens3";
import { businessGateAt } from "./Blocks";

export type CameraPose = ReturnType<typeof camera>;
export type FrameBounds = { at: number; slug: string; corners: T.Vector3[]; center: T.Vector3; tower: boolean };
const smooth = T.MathUtils.smoothstep;

// Measure the actual solid facade geometry once, before its transforms are
// frozen. Ignore additive light sprites and the large ground contact decal.
// A tower's street-level architectural podium includes the first three
// upper floors. The remaining height remains visible when the visitor is
// further away; it must never shrink the retail entrance to a speck.
export function measureStorefront(group: T.Group, at: number, slug: string, tower: boolean): FrameBounds {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const local = new T.Box3();
  const box = new T.Box3(), matrix = new T.Matrix4();
  group.traverse((object) => {
    if (!(object instanceof T.Mesh)) return;
    const mats = Array.isArray(object.material) ? object.material : [object.material];
    if (mats.every(m => m.transparent || !m.depthWrite)) return;
    if (object instanceof T.InstancedMesh) {
      object.computeBoundingBox();
      if (!object.boundingBox) return;
      box.copy(object.boundingBox);
    } else {
      object.geometry.computeBoundingBox();
      if (!object.geometry.boundingBox) return;
      box.copy(object.geometry.boundingBox);
    }
    box.applyMatrix4(matrix.multiplyMatrices(inverse,object.matrixWorld));
    local.union(box);
  });
  // Include the complete building at smaller scales, but keep the actual
  // podium priority for 30–60 m towers.
  if (tower) local.max.y = Math.min(local.max.y, 15.1);
  local.min.y = Math.max(0, local.min.y);
  const corners: T.Vector3[] = [];
  for (const x of [local.min.x, local.max.x])
    for (const y of [local.min.y,local.max.y])
      for (const z of [local.min.z,local.max.z])
        corners.push(new T.Vector3(x,y,z).applyMatrix4(group.matrixWorld));
  return { at, slug, corners, center: local.getCenter(new T.Vector3()).applyMatrix4(group.matrixWorld), tower };
}

export function screenBounds(p: CameraPose, corners: T.Vector3[], w: number, h: number) {
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
  for(const v of corners) {
    const dx=v.x-p.x,dz=v.z-p.z,dy=v.y-p.eye;
    const ahead=dx*s-dz*c;
    const depth=ahead*cp+dy*sp;
    if(depth<=.1)return undefined;
    const x=w/2+(dx*c+dz*s)*p.focal/depth;
    const y=h/2-(dy*cp-ahead*sp)*p.focal/depth;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  return {left,right,top,bottom};
}

function compose(base: CameraPose, target: FrameBounds, w: number, h: number) {
  const portrait=w<h, center=target.center;
  const dx=base.x-center.x,dz=base.z-center.z;
  const radius=Math.hypot(dx,dz);
  if(!portrait){
    // A glance turns the head only. Keep both feet on the path and use
    // the existing fixed city lens, even at the tall business podiums.
    const yaw=Math.atan2(-dx,dz);
    const pitch=Math.atan2(Math.min(5.5,center.y)-base.eye,radius);
    return {...base,yaw,pitch:T.MathUtils.clamp(pitch,.085,.31)};
  }
  const distance=target.tower ? (portrait ? 21 : 16) : portrait ? 17 : 11;
  const scale=Math.max(1,distance/Math.max(radius,.01));
  // Keep the lens low and in the public forecourt. Small setback changes
  // are eased by the walk path; projection, not a fixed crop, does the rest.
  const direction=bearing(base.s);
  const forwardX=Math.sin(direction),forwardZ=-Math.cos(direction);
  const rightX=Math.cos(direction),rightZ=Math.sin(direction);
  function safePosition(x:number,z:number) {
    const along=T.MathUtils.clamp((x-base.x)*forwardX+(z-base.z)*forwardZ,portrait?-10:-8,3);
    const lateral=T.MathUtils.clamp((x-base.x)*rightX+(z-base.z)*rightZ,-3.65,3.65);
    return [base.x+along*forwardX+lateral*rightX,base.z+along*forwardZ+lateral*rightZ];
  }
  const [x,z]=safePosition(center.x+dx*scale,center.z+dz*scale);
  const eye=Math.max(base.eye,target.tower?3.4:portrait?2.3:2);
  const yaw=Math.atan2(center.x-x,z-center.z);
  const pitch=Math.atan2(center.y-eye,Math.hypot(center.x-x,center.z-z));
  const pose={...base,x,z,eye,yaw,pitch,focal:1};
  const bounds=screenBounds(pose,target.corners,w,h);
  if(!bounds)return base;
  const extentX=Math.max(w/2-bounds.left,bounds.right-w/2);
  const extentY=Math.max(h/2-bounds.top,bounds.bottom-h/2);
  // Reserve top/bottom chrome and on portrait the narrow left/right edges.
  const fit=Math.min(w*(portrait?.415:.425)/extentX,h*.365/extentY);
  pose.focal=Math.min(fit,base.focal*1.06);
  // A floor of ~96° vertical prevents a fisheye; back away only as necessary.
  const minimum=h*.40;
  if(pose.focal<minimum){
    const ratio=minimum/pose.focal;
    const [sx,sz]=safePosition(center.x+(x-center.x)*ratio,center.z+(z-center.z)*ratio);
    pose.x=sx;pose.z=sz;
    pose.yaw=Math.atan2(center.x-sx,sz-center.z);
    pose.pitch=Math.atan2(center.y-eye,Math.hypot(center.x-pose.x,center.z-pose.z));
    const b=screenBounds({...pose,focal:1},target.corners,w,h);
    if(b)pose.focal=Math.min(w*(portrait?.415:.425)/Math.max(w/2-b.left,b.right-w/2),h*.365/Math.max(h/2-b.top,b.bottom-h/2),base.focal*1.06);
  }
  return pose;
}

export function frameStorefronts(base: CameraPose, frames: FrameBounds[], w: number,h: number) {
  // A single smooth window per approach. Adjacent tower windows meet and
  // blend without additive turns or interrupting native scroll.
  const portrait=w<h;
  const reach=portrait?8:10;
  const active=frames.filter(f=>Math.abs(base.s-(f.at-9))<reach);
  let weight=0, x=0,z=0,eye=0,yaw=0,pitch=0,focal=0;
  for(const f of active){
    const offset=Math.abs(base.s-(f.at-9));
    // First Advance's approach starts beyond the physical business gate.
    // Its framing setback must never take the visitor back beneath the sign.
    const afterGate=f.slug==="first-advance"?smooth(base.s,businessGateAt+10,businessGateAt+15):1;
    const influence=(1-smooth(offset,portrait?2.3:0,reach))*afterGate;
    if(!influence)continue;
    const target=compose(base,f,w,h);
    weight+=influence;
    x+=target.x*influence;z+=target.z*influence;eye+=target.eye*influence;
    yaw+=Math.atan2(Math.sin(target.yaw-base.yaw),Math.cos(target.yaw-base.yaw))*influence;
    pitch+=target.pitch*influence;focal+=target.focal*influence;
  }
  if(!weight)return {pose:base};
  const fade=Math.min(1,weight), inv=1-fade, factor=fade/weight;
  const pose={...base,x:base.x*inv+x*factor,z:base.z*inv+z*factor,eye:base.eye*inv+eye*factor,
    yaw:base.yaw+yaw*factor,pitch:base.pitch*inv+pitch*factor,focal:base.focal*inv+focal*factor};
  const nearest=active.reduce((a,b)=>Math.abs(a.at-9-base.s)<Math.abs(b.at-9-base.s)?a:b);
  return {pose,framing:{slug:nearest.slug,bounds:screenBounds(pose,nearest.corners,w,h)}};
}
