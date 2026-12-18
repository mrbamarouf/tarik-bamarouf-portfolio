import * as T from "three";
import type { Finishes } from "./finishes4";
import { kit } from "./architecture";
import { textureLoader } from "./textureLoader";
import { point, END } from "./road3";
import { bearing } from "./lens3";
import signature from "../../assets/signature.webp";

// Close the view with an actual limestone monument and a recessed dark
// bronze signature screen. The same original alpha artwork is used by Reel.
export const finaleWallAt = END + 8;
export function addFinaleLandmark(stage:T.Group,m:Finishes,manager:T.LoadingManager){
  const root=new T.Group(),p=point(finaleWallAt),yaw=bearing(finaleWallAt);
  root.position.set(p.x,0,p.z);root.rotation.y=-yaw;root.name="Tarik Bamarouf signature wall";
  stage.add(root);
  const k=kit(root,m);
  const stone=0xe2cdb1,trim=0xb99d77,bronze=0x866344,dark=0x202b32;
  const panel=new T.MeshStandardMaterial({color:0x263039,metalness:.36,roughness:.58});
  // Monument ends the pedestrian vista without opening onto the sea plane.
  k.box(0,4.02,-.7,19.8,8.04,2.2,stone,m.limestone);
  k.box(0,.27,.2,20.8,.54,2.6,trim,m.marble);
  k.box(0,8.17,-.65,20.25,.26,2.42,trim,m.marble);
  k.box(0,4.2,.48,14.3,5.45,.18,0xb49971,m.metal);
  k.box(0,4.21,.595,13.96,5.13,.09,0xffffff,panel);
  for(const side of [-1,1]){
    const x=side*8.25;
    k.box(x,4.2,.62,2.68,6.95,.44,trim,m.limestone);
    for(let i=-4;i<=4;i++)k.box(x+i*.27,4.25,.91,.075,6.45,.11,bronze,m.metal);
    k.box(x,7.73,.75,2.98,.26,.77,stone,m.marble);
    k.box(x,.53,.75,2.98,.37,.78,stone,m.marble);
    k.box(side*6.98,4.25,.7,.05,5.15,.054,0xffdeb0,m.warm);
    k.box(side*10.18,2.1,-6.45,.7,4.2,13.8,trim,m.limestone);
    k.box(side*10.18,4.28,-6.45,.92,.16,14,stone,m.marble);
    // Planted terraces, outside the clear central approach.
    for(const z of [2.4,5.9]){
      k.box(side*7.95,.25,z,2.65,.5,2.74,0xc9b596,m.marble);
      k.box(side*7.95,.52,z,2.35,.07,2.43,0x4f513c,m.stucco);
      for(const dx of [-.68,0,.68])for(const dz of [-.75,.75])
        k.shrub(side*7.95+dx,z+dz,.56,.66,z+dx);
      k.box(side*6.22,.32,z, .15,.64,.15,dark,m.metal);
      k.box(side*6.22,.65,z,.16,.085,.16,0xffd5a0,m.warm);
    }
  }
  for(const y of [1.66,6.77])k.box(0,y,.704,13.93,.045,.07,0xffd9a0,m.warm);
  for(let i=0;i<=8;i++) {
    const x=-6.2+i*1.55;
    k.box(x,.093,1.08,.055,.055,.07,bronze,m.metal);
  }
  // Signature is mounted on the physical panel, at its original aspect.
  const texture=textureLoader(manager).load(signature);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=8;
  const sign=new T.Mesh(new T.PlaneGeometry(9.8,9.8*433/1008),new T.MeshBasicMaterial({
    map:texture,transparent:true,alphaTest:.055,depthWrite:false,toneMapped:false,
  }));
  sign.position.set(0,4.21,.672);root.add(sign);
  k.finish();
  // Crossfade the actual wall mark into the approved HTML signature.
  // The two marks never appear fully drawn at the same time.
  return (s:number)=>{
    const fade=T.MathUtils.smoothstep(s,END-6,END-4.8);
    sign.material.opacity=1-fade;
    sign.visible=fade<1;
  };
}
