import { point } from "./road3";
import { berth, plazaStart } from "./Blocks";
import type { CameraPose } from "./framing";

type Vec = [number,number,number];
type Surface = { center: Vec; halfWidth: number; halfHeight: number; facing: number };
const heading=38*Math.PI/180;
const world=(at:number,along:number,inland:number,y:number):Vec=>{
  const p=point(at);
  return [p.x+along*Math.sin(heading)+inland*Math.cos(heading),y,p.z-along*Math.cos(heading)+inland*Math.sin(heading)];
};

// Physical targets correspond to real mesh surfaces in Portal, Concourse,
// Office3D and Pier. All transformations are in the site's surveyed frame.
function surfaces(kind:string): Surface[] {
  if(kind==="gate") return [{ center:world(plazaStart,0,16.05,3.42),halfWidth:6.95,halfHeight:3.42,facing:heading+Math.PI/2 }];
  if(kind==="hall") return [{ center:world(plazaStart,0,44.68,2.7),halfWidth:2.3,halfHeight:2.7,facing:heading+Math.PI/2 }];
  if(kind==="port") return [{ center:world(berth,5,-76.02,3.28),halfWidth:4.2,halfHeight:3.28,facing:heading-Math.PI/2 }];
  if(kind==="marker") return [{ center:world(berth,4.94,-5.19,2.62),halfWidth:2.18,halfHeight:.88,facing:heading-Math.PI/2+.82 }];
  if(kind==="pier") return [{ center:world(berth,0,-5.1,1.88),halfWidth:5.35,halfHeight:1.88,facing:heading-Math.PI/2 }];
  return [];
}
function vector(p:CameraPose,x:number,y:number,w:number,h:number):Vec {
  const u=(x-w/2)/p.focal,v=(h/2-y)/p.focal;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
  return [s*cp+c*u-s*sp*v,sp+cp*v,-c*cp+s*u+c*sp*v];
}
function project(p: CameraPose,q:Vec,w:number,h:number) {
  const dx=q[0]-p.x,dy=q[1]-p.eye,dz=q[2]-p.z;
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
  const ahead=dx*s-dz*c,depth=ahead*cp+dy*sp;
  if(depth<.12)return;
  return [w/2+(dx*c+dz*s)*p.focal/depth,h/2-(dy*cp-ahead*sp)*p.focal/depth];
}
export function targetBounds(p:CameraPose,kind:string,w:number,h:number) {
  let l=w,r=0,t=h,b=0;
  for(const {center,halfHeight,halfWidth,facing} of surfaces(kind)) {
    const c=Math.cos(facing),s=Math.sin(facing);
    for(const x of [-halfWidth,halfWidth])for(const y of [-halfHeight,halfHeight]){
      const pt=project(p,[center[0]+x*c,center[1]+y,center[2]+x*s],w,h);
      if(!pt)continue;
      l=Math.min(l,pt[0]);r=Math.max(r,pt[0]);t=Math.min(t,pt[1]);b=Math.max(b,pt[1]);
    }
  }
  if(r<=0||b<=0||l>=w||t>=h)return;
  const pad=kind==="marker"?12:4;
  l=Math.max(0,l-pad);r=Math.min(w,r+pad);t=Math.max(0,t-pad);b=Math.min(h,b+pad);
  if(r-l<12||b-t<12)return;
  return [l,t,r-l,b-t];
}

// Analytic ray casts against the gateway surfaces. The modest tolerance
// is in world metres, not a screen-sized rectangle whose position drifts.
export function rayHitsTarget(p:CameraPose,kind:string,x:number,y:number,w:number,h:number) {
  const ray=vector(p,x,y,w,h),o:Vec=[p.x,p.eye,p.z];
  if(kind==="stadium") {
    const center=world(plazaStart,0,54,0);
    const dx=o[0]-center[0],dz=o[2]-center[2];
    const a=ray[0]**2+ray[2]**2,b=2*(dx*ray[0]+dz*ray[2]),c=dx*dx+dz*dz-32*32;
    const disc=b*b-4*a*c;
    if(disc<0||a<.0001)return false;
    return [(-b-Math.sqrt(disc))/(2*a),(-b+Math.sqrt(disc))/(2*a)].some(t=>t>0&&o[1]+t*ray[1]>=-.4&&o[1]+t*ray[1]<=17.8);
  }
  for(const {center,halfWidth,halfHeight,facing} of surfaces(kind)){
    const c=Math.cos(facing),s=Math.sin(facing),nx=-s,nz=c;
    const den=ray[0]*nx+ray[2]*nz;
    if(Math.abs(den)<.0001)continue;
    const t=((center[0]-o[0])*nx+(center[2]-o[2])*nz)/den;
    if(t<=0)continue;
    const u=(o[0]+t*ray[0]-center[0])*c+(o[2]+t*ray[2]-center[2])*s;
    const v=o[1]+t*ray[1]-center[1];
    if(Math.abs(u)<=halfWidth+.35&&Math.abs(v)<=halfHeight+.35)return true;
  }
  return false;
}
