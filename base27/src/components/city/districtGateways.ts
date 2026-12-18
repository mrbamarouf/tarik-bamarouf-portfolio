import * as T from "three";
import { kit } from "./architecture";
import type { Finishes } from "./finishes4";
import { point } from "./road3";
import { bearing } from "./lens3";

const names=[
 ["البلد","AL BALAD"],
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
function panel(group:T.Group,mat:T.Material,index:number,y:number,z:number,reverse=false,w=6.8,h=1.1){
  const geo=new T.PlaneGeometry(w,h),uv=geo.getAttribute("uv");
  for(let i=0;i<uv.count;i++)uv.setY(i,(7-index+uv.getY(i)) / 8);
  const mesh=new T.Mesh(geo,mat);mesh.position.set(0,y,z);mesh.rotation.y=reverse?Math.PI:0;group.add(mesh);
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
    const {root,k}=mount(371,"Business District");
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
  {
    const {root,k}=mount(692,"City exit");
    for(const side of [-1,1]) {
      k.box(side*5.5,2.8,0,1.32,5.6,1.45,0xd1c0a6,m.limestone);
      k.box(side*5.5,5.62,0,1.6,.25,1.72,0xc7b497,m.marble);
    }
    k.box(0,5.9,0,12.7,.62,1.55,0xc8b9a3,m.limestone);
    panel(root,board,7,5.9,.8,false,6.6,.52);panel(root,board,6,5.9,-.8,true,6.6,.52);k.finish();
  }
}
