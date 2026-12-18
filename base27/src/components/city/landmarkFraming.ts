import * as T from "three";
import { measureStorefront, screenBounds, type CameraPose, type FrameBounds } from "./framing";
import { bearing } from "./lens3";

// The aircraft is the only additional portrait composition. The stadium
// and closing sequence retain their existing surveyed camera and focal length.
const approaches = [
  {name:"Saudi aircraft", at:615, range:[597,602,602.7,612]},
];
type Landmark = FrameBounds & {range:number[]};

export function measureLandmarks(scene:T.Scene):Landmark[] {
  return approaches.map(({name,at,range})=>{
    const group=scene.getObjectByName(name);
    if(!(group instanceof T.Group))throw Error("Missing city landmark: "+name);
    let frame=measureStorefront(group,at,name,false);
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
    return {...frame,range};
  });
}

export function frameLandmarks(base:CameraPose,landmarks:Landmark[],w:number,h:number,original:CameraPose){
  const portrait=w<h;
  let pose=base,framing: {slug:string;bounds?:ReturnType<typeof screenBounds>}|undefined;
  for(const target of landmarks){
    if(!portrait)continue;
    const [start,full,hold,end]=target.range;
    if(base.s<start||base.s>=end)continue;
    const fade=(full===start?1:T.MathUtils.smoothstep(base.s,start,full))*(1-T.MathUtils.smoothstep(base.s,hold,end));
    // Keep the normal portrait lens fixed. A modest lateral offset within
    // the pedestrian route and an oblique sight line fit the aircraft without
    // the former terminal-to-aircraft zoom pulse. Ease out before the next door.
    const direction=bearing(base.s);
    const setback=3.25;
    const x=original.x+3.60*Math.cos(direction)-setback*Math.sin(direction);
    const z=original.z+3.60*Math.sin(direction)+setback*Math.cos(direction);
    const eye=original.eye;
    const c=target.center;
    const ahead=Math.hypot(c.x-x,c.z-z);
    let yaw=Math.atan2(c.x-x,z-c.z);
    const pitch=Math.atan2(c.y-eye,ahead)-.035;
    // Align the visual silhouette rather than the asymmetric bounding box.
    // The tail and swept wings remain inside the fixed portrait projection.
    for(let i=0;i<3;i++){
      const bounds=screenBounds({...original,x,z,eye,yaw,pitch},target.corners,w,h);
      if(!bounds)break;
      yaw+=Math.atan((bounds.left+bounds.right-w)/(2*original.focal));
    }
    const blend=(a:number,b:number)=>T.MathUtils.lerp(a,b,fade);
    const turn=Math.atan2(Math.sin(yaw-pose.yaw),Math.cos(yaw-pose.yaw));
    pose={...pose,x:blend(pose.x,x),z:blend(pose.z,z),yaw:pose.yaw+turn*fade,pitch:blend(pose.pitch,pitch),focal:blend(pose.focal,original.focal)};
    if(fade>.55)framing={slug:target.slug,bounds:screenBounds(pose,target.corners,w,h)};
  }
  return {pose,framing};
}
