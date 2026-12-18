import * as T from "three";
import { kit } from "./architecture";
import type { Finishes } from "./finishes4";
import { point } from "./road3";
import { bearing } from "./lens3";
import { businessGateAt } from "./Blocks";

const names=[
 ["البلد","AL-BALAD"],
 ["الواجهة البحرية","WATERFRONT"],
 ["الميناء","PORT"],
 ["الأبراج","BUSINESS DISTRICT"],
 ["الصناعة","INDUSTRIAL DISTRICT"],
 ["الطيران والسياحة","AVIATION & TOURISM"],
 ["الحي القانوني","LEGAL DISTRICT"],
 ["المدينة","CITY"],
];
const labels=names.map(([ar,en])=>({ar,en}));

function signAtlas() {
  const canvas=typeof OffscreenCanvas!=="undefined"?new OffscreenCanvas(1536,2048):document.createElement("canvas");
  canvas.width=1536;canvas.height=2048;
  const c=canvas.getContext("2d") as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
  labels.forEach(({ar,en},i)=>{
    const y=i*256;
    c.fillStyle="#17232b";c.fillRect(0,y,1536,256);
    c.strokeStyle="#c3a875";c.lineWidth=5;c.strokeRect(14,y+14,1508,228);
    c.fillStyle="#f9ead6";c.textAlign="center";c.textBaseline="middle";
    c.font='600 94px "Geeza Pro","Arial",sans-serif';c.direction="rtl";
    c.fillText(ar,768,y+90,1400);
    c.direction="ltr";c.font="500 44px Arial,sans-serif";
    c.fillText(en,768,y+190,1400);
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,toneMapped:false});
}
// A dedicated wide nameplate fills the new entrance's upper timber lintel.
function heritageSign() {
  const canvas=typeof OffscreenCanvas!=="undefined"?new OffscreenCanvas(1536,256):document.createElement("canvas");
  canvas.width=1536;canvas.height=256;
  const c=canvas.getContext("2d") as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
  c.fillStyle="#172c27";c.fillRect(0,0,1536,256);
  c.strokeStyle="#cfb181";c.lineWidth=5;c.strokeRect(12,12,1512,232);
  c.fillStyle="#fcebd3";c.textAlign="center";c.textBaseline="middle";
  c.direction="rtl";c.font='600 154px "Geeza Pro","Arial",sans-serif';c.fillText("البلد",1110,124,650);
  c.direction="ltr";c.font="600 122px Arial,sans-serif";c.fillText("AL-BALAD",410,132,690);
  c.fillRect(768,48,4,160);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshBasicMaterial({map,toneMapped:false});
}
function panel(group:T.Group,mat:T.Material,index:number,y:number,z:number,reverse=false,w=6.8,h=1.1){
  const geo=new T.PlaneGeometry(w,h),uv=geo.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setY(i,(7-index+uv.getY(i)) / 8);
  const mesh=new T.Mesh(geo,mat);mesh.position.set(0,y,z);mesh.rotation.y=reverse?Math.PI:0;group.add(mesh);
}

export function addHeritageGateway(root:T.Group,m:Finishes){
    // A real coral-stone entrance with a clear through-arch. Its directory
    // sits above the aperture, framed by traditional projecting timber bays.
    const k=kit(root,m);
    const radius=3.55,spring=2.45,halfWidth=6.3;
    const sand=0xe5cdb0, trim=0xf4e0c3, timber=0x72503a;
    const outline=new T.Shape();
    outline.moveTo(-halfWidth,0);outline.lineTo(-halfWidth,8.5);
    outline.lineTo(halfWidth,8.5);outline.lineTo(halfWidth,0);
    outline.lineTo(radius,0);outline.lineTo(radius,spring);
    outline.absarc(0,spring,radius,0,Math.PI,false);
    outline.lineTo(-radius,0);outline.closePath();
    const arch=new T.ExtrudeGeometry(outline,{depth:1.6,bevelEnabled:false,curveSegments:32});
    arch.translate(0,0,-.8);
    k.put(arch,m.limestone,sand,0,0,0,1,1,1);
    k.box(0,8.51,0,13.04,.22,2.05,trim,m.stucco);
    for(let i=-6;i<=6;i++){
      k.box(i,8.86,0,.64,.58,1.72,sand,m.limestone);
      k.box(i,9.18,0,.72,.095,1.83,trim,m.stucco);
    }
    for(const side of [-1,1]){
      const x=side*5.15;
      k.box(x,4.2,0,2.05,8.4,2.24,sand,m.limestone);
      for(const y of [.27,2.45,4.85,8.28])k.box(x,y,0,2.3,.21,2.47,trim,m.stucco);
      for(const face of [-1,1]){
        // Recessed wooden lattice and carved cornices, built from repeated
        // geometry using the same finishes as the historic street.
        k.box(x,6.13,face*1.15,1.65,2.52,.38,timber,m.wood);
        k.box(x,6.13,face*1.36,1.38,2.18,.055,0x263f39,m.plaster);
        for(let i=-4;i<=4;i++)k.box(x+i*.15,6.13,face*1.405,.047,2.20,.085,timber,m.wood);
        for(let i=-5;i<=5;i++)k.box(x,6.13+i*.18,face*1.44,1.40,.045,.065,0x9d7750,m.wood);
        for(const y of [4.79,7.45])k.box(x,y,face*1.18,1.89,.15,.65,0x94704e,m.wood);
        for(const y of [2.01,2.71])k.box(x,y,face*1.42,.35,.07,.36,0x56442c,m.metal);
        k.box(x,2.36,face*1.42,.24,.59,.24,0xffd99c,m.warm);
        k.glow(x,2.36,face*1.59,.92,.84);
        k.box(side*(radius+.14),spring/2,face*.86,.28,spring,.19,trim,m.stucco);
        for(let i=0;i<17;i++){
          const a=(i+.5)*Math.PI/34;
          k.box(side*3.69*Math.cos(a),spring+3.69*Math.sin(a),face*.86,.36,.31,.20,i%2?sand:trim,m.stucco,0,side*a);
        }
      }
    }
    // Continue each wall into the existing Hejazi street frontage. The wings
    // are lower than the central portal and their rear walls form a courtyard.
    const carvedBay=new T.PlaneGeometry(1,1);
    for(const side of [-1,1]){
      const x=side*11.1;
      k.box(x,2.85,-.6,9.6,5.7,3.4,sand,m.limestone);
      k.box(x,5.73,-.6,9.92,.24,3.66,trim,m.stucco);
      k.box(side*15.75,3.56,-3.4,1.28,7.12,8.7,0xdfc5a4,m.limestone);
      k.box(side*15.75,7.11,-3.4,1.55,.20,8.9,trim,m.stucco);
      k.box(side*7.35,3.18,-1.1,2.0,6.36,4.15,sand,m.limestone);
      k.box(side*7.35,6.38,-1.1,2.18,.18,4.32,trim,m.marble);
      for(const face of [-1,1]){
        const z=face===1?1.16:-2.36;
        k.box(x,.25,z,9.6,.46,.28,trim,m.stucco);
        k.box(x,2.75,z,9.6,.15,.25,trim,m.stucco);
        for(const u of [9.25,12.15,14.3]){
          const px=side*u;
          k.box(px,1.46,z,1.56,2.71,.25,0xa38967,m.wood);
          k.box(px,1.47,z+face*.14,1.27,2.48,.09,0x8b6548,m.wood);
          for(const offset of [-.31,.31]){
            k.box(px+offset,1.47,z+face*.20,.55,2.34,.085,timber,m.wood);
            for(const y of [.66,1.47,2.28]){
              k.box(px+offset,y,z+face*.255,.43,.50,.035,0xb18a63,m.wood);
            }
          }
          for(const offset of [-.085,.085])k.box(px+offset,1.28,z+face*.285,.042,.18,.055,0xd0ad74,m.metal);
          k.box(px,2.88,z+face*.1,1.81,.13,.42,trim,m.marble);
          k.box(px,4.37,z+face*.1,1.95,2.22,.49,timber,m.wood);
          k.put(carvedBay,m.rawshan,m.windowTypes[(Math.round(u)+ (side===1?2:0))%6],px,4.36,z+face*.37,1.73,1.97,1,0,face===1?0:Math.PI);
          k.box(px,3.21,z+face*.18,2.03,.15,.72,0x8c694b,m.wood);
          k.box(px,5.51,z+face*.18,2.03,.13,.68,0x8c694b,m.wood);
        }
        for(const u of [8.05,13.25]){
          const px=side*u;
          k.box(px,2.06,z+face*.2,.23,.43,.22,0xffdfa0,m.warm);
          k.box(px,2.31,z+face*.2,.32,.09,.32,timber,m.metal);
          k.glow(px,2.07,z+face*.36,1.0,1.08);
        }
      }
      for(let i=0;i<9;i++){
        k.box(side*(7+i*1.03),6.01,-.6,.60,.42,3.45,sand,m.limestone);
      }
      // Planted stone islands frame rather than obscure the gateway.
      for(const [u,z,h] of [[6.9,2.0,4.65],[13.15,12.4,6.1]]){
        const px=side*u;
        k.put(k.cylinder,m.limestone,0xc4a888,px,.17,z,1.50,.34,1.50);
        k.put(k.cylinder,m.stucco,0x566343,px,.35,z,1.33,.035,1.33);
        k.palm(px,z,h);
        for(let j=0;j<9;j++){
          const a=j*Math.PI*2/9;
          k.shrub(px+Math.cos(a)*.92,z+Math.sin(a)*.92,.36,.44,j+side);
        }
        for(const sign of [-1,1]){
          k.box(px+sign*1.08,.40,z,.13,.78,.13,0x564b3d,m.metal);
          k.box(px+sign*1.08,.78,z,.17,.14,.17,0xffdb96,m.warm);
          k.glow(px+sign*1.08,.75,z,.78,.78);
        }
      }
      const shrubX=side*4.95,shrubZ=6.4;
      k.box(shrubX,.16,shrubZ,1.65,.32,2.6,0xbda58b,m.limestone);
      k.box(shrubX,.33,shrubZ,1.41,.035,2.34,0x4c563c,m.stucco);
      for(let j=0;j<5;j++)k.shrub(shrubX,shrubZ+(j-2)*.42,.35,.40,j+side);
      // Inset stone borders follow the centreline and remain below the
      // walking surface, with no step or curb across the aperture.
      k.box(side*3.72,.017,8.5,.15,.030,16.2,0xe4c9a1,m.marble);
      k.box(side*4.12,.016,8.5,.062,.027,16.2,0x866849,m.metal);
      for(const z of [1.7,8.7,15.7]){
        k.box(side*5.28,.018,z,2.07,.028,.22,0xd6b68d,m.marble);
      }
    }
    const plate=heritageSign();
    for(const face of [-1,1]){
      k.box(0,7.85,face*.89,7.85,1.15,.22,0x24362e,m.wood);
      const sign=new T.Mesh(new T.PlaneGeometry(7.64,1.07),plate);
      sign.position.set(0,7.85,face*1.015);sign.rotation.y=face===1?0:Math.PI;root.add(sign);
    }
    k.finish();
}

export function addDistrictGateways(stage:T.Group,m:Finishes){
  const board=signAtlas();
  // The heritage arch at 115 already exists. A pair of bilingual plaques
  // on its approach and departure establish the two worlds.
  function mount(at:number,name:string){
    const p=point(at),root=new T.Group();
    root.position.set(p.x,0,p.z);root.rotation.y=-bearing(at);
    root.name=name;stage.add(root);
    return {root,k:kit(root,m)};
  }
  const entrance = new T.Group();
  entrance.name = "Al Balad entrance";
  const origin = point(-7);
  entrance.position.set(origin.x, 0, origin.z);
  entrance.rotation.y = -bearing(-7);
  stage.add(entrance);
  addHeritageGateway(entrance,m);
  {
    const {root,k}=mount(115,"Al Balad / Waterfront");
    panel(root,board,1,8.005,1.18,false,5.8,.76);
    panel(root,board,0,8.005,-1.18,true,5.8,.76);
    k.finish();
  }
  // A slender seaside pavilion marks the landward transition. Keep the
  // existing port fork and its actual pier entrance fully open.
  {
    const {root,k}=mount(235,"Waterfront / Port");
    for(const side of [-1,1]){
      k.box(side*5.8,2.9,0,.36,5.8,1.52,0xd5d6cb,m.metal);
      k.box(side*5.8,.17,0,.85,.34,1.75,0xe1cdb6,m.limestone);
      k.beam([side*5.8,5.6,0],[side*3.4,7.2,0],.22,0x737f83,m.metal);
      k.beam([side*5.8,5.6,0],[side*3.4,7.2,-1.6],.17,0xb3ad9d,m.metal);
    }
    k.box(0,7.25,0,7.1,1.18,.19,0x28424b,m.metal);
    k.box(0,7.88,0,11.9,.16,1.65,0xd9d5c8,m.metal);
    panel(root,board,2,7.25,.11);
    panel(root,board,1,7.25,-.11,true);
    k.finish();
  }
  {
    const {root,k}=mount(businessGateAt,"Business District");
    for(const side of [-1,1]){
      k.box(side*6.2,3.4,0,1.8,6.8,2.8,0x2c4655,m.curtain);
      k.box(side*6.2,.24,0,2.05,.48,3,0xaca39a,m.marble);
      for(const x of [-.72,.72])k.box(side*6.2+x,3.6,1.45,.12,6.75,.09,0xbda882,m.metal);
      k.box(side*6.2,6.8,0,2.12,.2,3.1,0xc7bda7,m.metal);
    }
    k.box(0,6.8,0,11.4,1.25,.42,0x334752,m.metal);
    k.box(0,6.18,.25,11.4,.045,.075,0xffdcab,m.warm);
    panel(root,board,3,6.8,.225);panel(root,board,2,6.8,-.225,true);k.finish();
  }
  // Factory gantry: actual braced steel structure, clearance for service traffic.
  {
    const {root,k}=mount(501,"Industrial gateway");
    for(const side of [-1,1]){
      for(const z of [-.83,.83]){
        k.box(side*6.3,3.35,z,.22,6.7,.24,0x4a575a,m.metal);
        k.box(side*6.3,.19,z,.72,.38,.68,0x96958e,m.limestone);
      }
      for(let y=.45;y<6.4;y+=1.2){
        k.beam([side*6.3,y,-.83],[side*6.3,y+1.2,.83],.095,0x9b8b69,m.metal);
        k.box(side*6.3,y+.5,0,.24,.13,1.8,0x49585b,m.metal);
      }
    }
    for(const z of [-.83,.83]){
      k.box(0,6.32,z,13,.18,.24,0x46585d,m.metal);
      k.box(0,7.52,z,13,.18,.24,0x46585d,m.metal);
      for(let x=-6;x<6;x+=1.2)k.beam([x,6.4,z],[x+1.2,7.46,z],.1,0xc2a674,m.metal);
    }
    panel(root,board,4,6.92,.98);panel(root,board,3,6.92,-.98,true);k.finish();
  }
  // Airport terminal canopy physically frames the departure corridor.
  {
    const {root,k}=mount(595,"Aviation gateway");
    const width=15;
    for(const side of [-1,1]){
      for(const z of [-1.7,1.7]){
        k.beam([side*6.3,.18,z],[side*5.65,6.13,z],.38,0xb4bfc0,m.metal);
        k.box(side*6.3,.16,z,.95,.32,.85,0x89969a,m.marble);
      }
    }
    const roofPanel=new T.BoxGeometry(width/24+.035,.12,5);
    for(let i=0;i<24;i++){
      const x=-width/2+i*width/24,n=x+width/24;
      const y=(v:number)=>6.25+1.5*Math.cos(v/7.5*Math.PI/2);
      for(const z of [-2.4,2.4]){
        k.beam([x,y(x),z],[n,y(n),z],.21,0xbcc5c7,m.metal);
        k.beam([x,y(x)-.21,z],[n,y(n)-.21,z],.042,0xffedcf,m.warm);
      }
      k.put(roofPanel,m.metal,0xd2d8d7,(x+n)/2,(y(x)+y(n))/2,0,1,1,1,0,0,Math.atan2(y(n)-y(x),n-x));
    }
    for(const face of [-1,1]){
      k.box(0,6.45,face*2.32,8.8,1.17,.27,0x243e56,m.metal);
      for(const x of [-3.95,3.95])k.beam([x,6.93,face*2.32],[x,7.16,face*2.32],.11,0x8b9a9d,m.metal);
    }
    panel(root,board,5,6.45,2.46,false,8.6,1.08);
    panel(root,board,4,6.45,-2.46,true,8.6,1.08);
    k.finish();
  }
  // Formal stone colonnade, explicitly a professional zone.
  {
    const {root,k}=mount(642,"Legal gateway");
    for(const side of [-1,1])for(const z of [-1.3,1.3]){
      const x=side*5.8;
      k.box(x,.22,z,1.75,.44,1.75,0xc8b79c,m.marble);
      k.put(k.cylinder,m.limestone,0xe1d0b5,x,3.05,z,.57,5.3,.57);
      for(const y of [.65,5.64,5.91])k.put(k.cylinder,m.marble,0xd3bea1,x,y,z,.74,.22,.74);
      k.box(x,6.12,z,1.55,.3,1.55,0xd4c3a9,m.marble);
    }
    k.box(0,6.6,0,13.2,.64,3.9,0xd9c9b5,m.limestone);
    k.box(0,7.02,0,13.65,.2,4.2,0xe7d9c6,m.marble);
    k.box(0,7.38,0,8.7,1.02,.48,0xb5a58d,m.marble);
    for(const side of [-1,1])k.box(0,7.38,side*1.9,8.53,.98,.12,0x867760,m.metal);
    panel(root,board,6,7.38,1.98,false,8.3,.88);
    panel(root,board,5,7.38,-1.98,true,8.3,.88);
    k.finish();
  }
}
