import * as T from "three";
import { kit } from "./architecture";
import type { Finishes } from "./finishes4";
import { point } from "./road3";
import { bearing } from "./lens3";

// Outer city blocks close views between the principal buildings. All are
// unbranded background structures and deliberately outside entrance corridors.
export function completeEnvironment(stage:T.Group,m:Finishes){
  function local(at:number,offset:number){
    const p=point(at),yaw=bearing(at),g=new T.Group();
    g.position.set(p.x+offset*Math.cos(yaw),0,p.z+offset*Math.sin(yaw));g.rotation.y=-yaw;
    stage.add(g);return kit(g,m);
  }
  function background(at:number,side:number,depth:number,height:number,span:number,style:number){
    const k=local(at,side*depth),tone=style===0?0xd5c5ac:style===1?0x9faba8:0xa5a8a1;
    const sideFace=-side*5.7;
    k.box(0,height*.5,0,11.4,height,span,tone,style===1?m.curtain:m.limestone);
    k.box(0,height+.16,0,11.75,.32,span+.38,0xb8b4a6,m.marble);
    for(let y=2.6;y<height-1;y+=3.1){
      for(let z=-span/2+1.3;z<span/2-1;z+=2.7){
        k.box(sideFace,y,z,.08,1.88,1.94,0x657b80,m.curtain);
        k.box(sideFace-side*.085,y-.98,z,.23,.13,2.08,0xc3b7a3,m.marble);
      }
      k.box(0,y-1.35,0,11.53,.105,span+.1,tone,m.marble);
    }
    for(const z of [-span/2+.31,span/2-.31])
      k.box(sideFace-side*.1,height/2,z,.24,height,.32,0xc3b9a9,m.limestone);
    k.finish();
  }
  // Landward urban blocks behind the administration towers. The existing
  // waterfront and stadium remain in their current positions.
  for(const [at,depth,h,span] of [[346,39,12,14],[373,40,15,19],[401,41,18,20],[431,42,13,15],[460,41,18,17],[489,35,10,14]])
    background(at,1,depth,h,span,1);

  // The new precincts were set on a narrow platform; close the visible
  // outer edge with service annexes, hotels and ordinary urban blocks,
  // keeping the 23 project addresses independent.
  for(const [at,side,depth,h,span,style] of [
    [505,-1,43,9,16,2],[534,-1,45,8,22,2],[560,-1,44,10,19,2],[584,-1,45,8,17,2],
    [518,1,43,8,18,2],[545,1,41,11,19,2],[572,1,42,9,18,2],
    [604,1,33,14,14,1],[629,1,35,15,18,1],
    [642,-1,37,12,16,0],[666,-1,39,14,19,0],[689,-1,40,13,17,0],
    [652,1,40,14,18,0],[675,1,40,16,19,0],[702,1,42,12,20,0],
  ])background(at,side,depth,h,span,style);

  // Continue a physically connected planted roadside beyond the visible
  // shoreline and adjacent to distant blocks. No vegetation occupies
  // the 3.65-metre camera corridor or project forecourts.
  for(const at of [501,530,559,589,611,639,660,686]){
    const k=local(at,0);
    for(const side of [-1,1]){
      const x=side*28.4;
      k.box(x,.18,0,2.2,.36,9.1,0xb3a58c,m.limestone);
      k.box(x,.38,0,2.04,.04,8.88,0x535643,m.stucco);
      for(let j=0;j<8;j++)k.shrub(x,(j-3.5)*1.02,.42,.77,j+at);
      k.box(x,2.2,-5.2,.13,4.4,.13,0x596365,m.metal);
      k.box(x,4.41,-5.2,.36,.11,.36,0xffdca4,m.warm);
    }
    k.finish();
  }
}
