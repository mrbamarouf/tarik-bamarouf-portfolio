import * as T from "three";
import { measureStorefront, screenBounds, type CameraPose, type FrameBounds } from "./framing";
import { point } from "./road3";
import { bearing } from "./lens3";
import { plazaStart } from "./Blocks";

// Survey each real entrance once. Approach ranges are native walking metres;
// the lens returns to the original route before the visitor crosses the gate.
const approaches = [
  {name:"Al Balad entrance", at:-7, range:[-31,-31,-24,-11], desktop:true},
  {name:"Al Balad / Waterfront", at:115, range:[89,96,104,112]},
  {name:"Waterfront / Port", at:235, range:[208,217,224,231]},
  {name:"Events gate", at:333, range:[303,309,314,319]},
  {name:"Jewel", at:plazaStart, range:[359,361,365,368]},
  {name:"Business District", at:382, range:[371,373,376,381], desktop:true},
  {name:"Industrial gateway", at:501, range:[477,483,489,497]},
  {name:"Aviation gateway", at:595, range:[580,583,585,593]},
  {name:"Airport terminal", at:616, range:[590,598,600,606]},
  {name:"Saudi aircraft", at:615, range:[599,604,606,614]},
  {name:"Legal gateway", at:642, range:[625,628,632,639]},
  {name:"Tarik Bamarouf signature wall", at:703, range:[685,690,692,695]},
];
type Landmark = FrameBounds & {range:number[];desktop?:boolean};

export function measureLandmarks(scene:T.Scene):Landmark[] {
  return approaches.map(({name,at,range,desktop})=>{
    const group=scene.getObjectByName(name);
    if(!(group instanceof T.Group))throw Error("Missing city landmark: "+name);
    // The stadium includes interior and decorative ground meshes. Frame
    // the actual elliptical crown, rather than its surrounding plaza.
    if(name==="Jewel"){
      const origin=point(plazaStart),angle=38*Math.PI/180;
      const center=new T.Vector3(origin.x+54*Math.cos(angle),8.5,origin.z+54*Math.sin(angle));
      const corners:T.Vector3[]=[];
      for(let i=0;i<48;i++){
        const a=i*Math.PI/24;
        for(const y of [.28,16.90])corners.push(new T.Vector3(center.x+32.4*Math.cos(a),y,center.z+32.4*Math.sin(a)));
      }
      return {at,slug:name,center,corners,tower:false,range,desktop};
    }
    let frame=measureStorefront(group,at,name,false);
    // This historic arch predates the named sign group. Survey its full
    // masonry and towers, matching the geometry in streets3.gate().
    if(at===115){
      const origin=point(at),yaw=bearing(at);
      const corners=Array.from({length:8},(_,i)=>new T.Vector3(
        i&1?8.35:-8.35,i&2?9.4:0,i&4?1.7:-1.7,
      ).applyAxisAngle(new T.Vector3(0,1,0),-yaw).add(new T.Vector3(origin.x,0,origin.z)));
      frame={...frame,center:new T.Vector3(origin.x,4.7,origin.z),corners};
    }
    if(name==="Saudi aircraft"){
      // Project the swept wing and tapered fuselage themselves rather than
      // the empty corners of the full rectangular aircraft envelope.
      const silhouette=[
        [0,3.12,-9.8],[0,3.12,9.8],[0,7.9,8.66],
        [-9.2,2.7,2.2],[9.2,2.7,2.2],[-3.4,3.7,7.8],[3.4,3.7,7.8],
        [-1.44,4.56,-5.8],[1.44,4.56,-5.8],[-1.44,1.7,5.9],[1.44,1.7,5.9],
        [-4.15,1.1,-2],[4.15,1.1,-2],[0,.17,-6.25],[-1.8,.17,1],[1.8,.17,1],
      ];
      frame={...frame,corners:silhouette.map(v=>new T.Vector3(...v as [number,number,number]).applyMatrix4(group.matrixWorld))};
    }
    return {...frame,range,desktop};
  });
}

export function frameLandmarks(base:CameraPose,landmarks:Landmark[],w:number,h:number,original:CameraPose){
  const portrait=w<h;
  let pose=base,framing: {slug:string;bounds?:ReturnType<typeof screenBounds>}|undefined;
  for(const target of landmarks){
    if(!portrait&&!target.desktop)continue;
    const [start,full,hold,end]=target.range;
    if(base.s<start||base.s>=end)continue;
    const fade=(full===start?1:T.MathUtils.smoothstep(base.s,start,full))*(1-T.MathUtils.smoothstep(base.s,hold,end));
    // Use the unmodified road pose as the reference. A storefront's camera
    // must not pull the visitor sideways while walking toward an arch.
    const {x,z}=original;
    const eye=target.slug==="Saudi aircraft"?3.65:original.eye;
    const c=target.center;
    const ahead=Math.hypot(c.x-x,c.z-z);
    const yaw=Math.atan2(c.x-x,z-c.z);
    const pitch=Math.atan2(c.y-eye,ahead)-(target.slug==="Jewel"?0:.055);
    const shot={...original,eye,yaw,pitch,focal:1};
    const bounds=screenBounds(shot,target.corners,w,h);
    if(!bounds)continue;
    const extentX=Math.max(w/2-bounds.left,bounds.right-w/2);
    const extentY=Math.max(h/2-bounds.top,bounds.bottom-h/2);
    const fit=Math.min(w*.447/extentX,h*.36/extentY);
    // Do not increase magnification during close passage. The localized
    // lens widens only as much as the actual landmark envelope requires.
    const focal=Math.min(fit,original.focal*1.10);
    const blend=(a:number,b:number)=>T.MathUtils.lerp(a,b,fade);
    const turn=Math.atan2(Math.sin(yaw-pose.yaw),Math.cos(yaw-pose.yaw));
    pose={...pose,x:blend(pose.x,x),z:blend(pose.z,z),eye:blend(pose.eye,eye),yaw:pose.yaw+turn*fade,pitch:blend(pose.pitch,pitch),focal:blend(pose.focal,focal)};
    framing={slug:target.slug,bounds:screenBounds(pose,target.corners,w,h)};
  }
  return {pose,framing};
}
