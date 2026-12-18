import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { kit, type Palette } from "./architecture";
import { HOUSE_X, HOUSE_Z } from "./houseRoute";
import type { Loader } from "./textureLoader";

type Kit=ReturnType<typeof kit>;
const cream=0xf2e7d3, cedar=0x694634, darkWood=0x553224, brass=0xc9a56b, tile=0x8b6558;
const point=(x:number,y:number,z:number):[number,number,number]=>[x,y,z];
const font='"Noto Sans Arabic", "Geeza Pro", Arial, sans-serif';
export function plaque(ar:string,en:string,arrow?:"left"|"right"|"up",subtitle?:[string,string]) {
  const c=typeof OffscreenCanvas!=="undefined"?new OffscreenCanvas(1024,352):document.createElement("canvas");
  c.width=1024;c.height=352;
  const ctx=c.getContext("2d") as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
  ctx.fillStyle="#17292b";ctx.fillRect(0,0,1024,352);
  ctx.strokeStyle="#d8b57b";ctx.lineWidth=7;ctx.strokeRect(15,15,994,322);
  const x=arrow==="left"?590:arrow==="right"?435:512;
  if(arrow){
    const a=arrow==="left"?145:879, dir=arrow==="left"?-1:1;
    ctx.beginPath();if(arrow==="up"){ctx.moveTo(a,238);ctx.lineTo(a,106);ctx.lineTo(a-41,147);ctx.moveTo(a,106);ctx.lineTo(a+41,147);}else{ctx.moveTo(a-dir*62,176);ctx.lineTo(a+dir*62,176);ctx.lineTo(a+dir*20,135);ctx.moveTo(a+dir*62,176);ctx.lineTo(a+dir*20,217);}ctx.stroke();
    ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(arrow==="left"?255:769,43);ctx.lineTo(arrow==="left"?255:769,309);ctx.stroke();
  }
  ctx.fillStyle="#fff2d9";ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="rtl";
  ctx.font=`600 104px ${font}`;ctx.fillText(ar,x,106,arrow?643:940);
  ctx.direction="ltr";ctx.font="500 53px Arial";ctx.fillText(en,x,205,arrow?643:940);
  if(subtitle){ctx.fillStyle="#d6bb94";ctx.font=`400 39px ${font}`;ctx.direction="rtl";ctx.fillText(subtitle[0],x,282,643);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return new T.MeshBasicMaterial({map:t,toneMapped:false});
}
export function panel(root:T.Group,k:Kit,m:Palette,x:number,y:number,z:number,w:number,h:number,mat:T.Material,yaw=0) {
  k.box(x,y,z,w+.105,h+.105,.092,brass,m.metal,yaw);
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  mesh.position.set(x+.052*Math.sin(yaw),y,z+.052*Math.cos(yaw));mesh.rotation.y=yaw;root.add(mesh);
  return mesh;
}
// The ogee silhouette follows the house photograph: a steep pointed head
// over straight jambs. The same curve defines the opening and the stone rim.
function archShape(w:number,h:number,foot=0) {
  const r=w/2, spring=h-w*.55;
  const s=new T.Shape();s.moveTo(-r,foot);s.lineTo(-r,spring);
  s.quadraticCurveTo(-r,spring+w*.29,0,h);
  s.quadraticCurveTo(r,spring+w*.29,r,spring);s.lineTo(r,foot);s.closePath();return s;
}
function arch(k:Kit,m:Palette,x:number,y:number,z:number,w:number,h:number,depth:number,fill:T.Material|undefined,fillColor=0xffffff,rim=.15,col=cream) {
  const outer=new T.Shape();
  const outside=archShape(w+rim*2,h+rim).getPoints(20).slice(0,-1);
  const inside=archShape(w,h).getPoints(20).slice(0,-1).reverse();
  [...outside,...inside].forEach((v,j)=>j===0?outer.moveTo(v.x,v.y):outer.lineTo(v.x,v.y));
  outer.closePath();
  const geo=new T.ExtrudeGeometry(outer,{depth,bevelEnabled:true,bevelSize:.026,bevelThickness:.025,bevelSegments:1,curveSegments:12});
  k.put(geo,m.stucco,col,x,y,z,1,1,1);
  if(fill){const shape=new T.ShapeGeometry(archShape(w,h),24);const uv=shape.getAttribute("uv");const pos=shape.getAttribute("position");
    for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/h);
    k.put(shape,fill,fillColor,x,y,z-.055,1,1,1);
  }
}
function woodDoor(k:Kit,m:Palette,x:number,y:number,z:number,w:number,h:number,open=false) {
  const width=w*.47;
  for(const side of [-1,1]){
    const hinge=x+side*w*.465, angle=open?side*1.32:0;
    const xx=hinge-side*width*.5*Math.cos(angle), zz=z+side*width*.5*Math.sin(angle);
    k.box(xx,y+h*.5,zz,width,h,.12,darkWood,m.wood,angle);
    for(const sy of [.23,.64]){
      k.box(xx,y+h*sy,zz+.077,width*.81,h*.33,.046,0x885d3d,m.wood,angle);
      k.box(xx,y+h*sy,zz+.104,width*.69,h*.276,.02,cedar,m.wood,angle);
    }
    k.put(k.sphere,m.metal,brass,xx-side*width*.35*Math.cos(angle),y+h*.46,zz+.13,.058,.058,.058);
  }
}
function railing(k:Kit,m:Palette,x:number,z:number,width:number,y:number) {
  const sections=Math.ceil(width/2.23);
  for(let i=0;i<=sections;i++){
    const xx=x-width/2+i*width/sections;
    k.box(xx,y+.29,z,.085,.61,.085,brass,m.metal);
    if(i<sections){const left=xx+.09,right=xx+width/sections-.09,mid=(left+right)/2;
      k.beam(point(left,y+.17,z),point(mid,y+.47,z),.038,brass,m.metal);
      k.beam(point(mid,y+.47,z),point(right,y+.17,z),.038,brass,m.metal);
      k.beam(point(left,y+.47,z),point(mid,y+.17,z),.038,brass,m.metal);
      k.beam(point(mid,y+.17,z),point(right,y+.47,z),.038,brass,m.metal);
    }
  }
  for(const dy of [.08,.56])k.box(x,y+dy,z,width,.058,.076,brass,m.metal);
}
function lantern(k:Kit,m:Palette,x:number,y:number,z:number) {
  k.box(x,y,z,.21,.49,.20,0xffdaa1,m.warm);
  for(const dy of [-.27,.27])k.box(x,y+dy,z,.33,.078,.31,0x63472e,m.metal);
  for(const dx of [-.12,.12])k.box(x+dx,y,z+.1,.024,.49,.024,brass,m.metal);
  k.glow(x,y,z+.15,1.15,1.15);
}
function pot(k:Kit,m:Palette,x:number,z:number,y:number,scale=1) {
  k.put(k.cylinder,m.marble,0xbba48b,x,y+.38*scale,z,.39*scale,.76*scale,.39*scale);
  k.put(k.cylinder,m.plaster,0x47462d,x,y+.77*scale,z,.37*scale,.042,.37*scale);
  k.shrub(x,z,y+.78*scale,.74*scale,x+z);
}
export function addVilla(exterior:T.Group,interior:T.Group,m:Palette,loader:Loader) {
  const x=HOUSE_X;
  const root=new T.Group(),inside=new T.Group();root.position.set(x,0,HOUSE_Z);inside.position.copy(root.position);exterior.add(root);interior.add(inside);
  const e=kit(root,m), r=kit(inside,m);
  const map=(name:string)=>{const t=loader.load("/walk/house/"+name+".webp");t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;};
  const lattice=new T.MeshStandardMaterial({map:map("lattice"),roughness:.76,emissive:0x3b210c,emissiveIntensity:.32});
  const window=new T.MeshStandardMaterial({color:0x5b4839,roughness:.12,metalness:.44,emissive:0xe38c40,emissiveIntensity:.16});
  function materialPatch(name:string,roughness:number,normal:T.Texture|null){
    const color=map(name);color.wrapS=color.wrapT=T.RepeatWrapping;
    const material=new T.MeshStandardMaterial({map:color,normalMap:normal,normalScale:new T.Vector2(.36,.36),roughness,metalness:.025});
    material.customProgramCacheKey=()=>"villa-photo-pbr";
    material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace("#include <uv_vertex>",`#include <uv_vertex>
      #ifdef USE_INSTANCING
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec3 a=abs(normal);vec2 span=a.z>.9?size.xy:(a.x>.9?size.zy:size.xz);
      vMapUv=uv*max(span,vec2(1.0))*.62;vNormalMapUv=vMapUv;
      #endif`);};return material;
  }
  const roofStone=materialPatch("villa-roof",.76,m.stucco.normalMap),doorWood=materialPatch("villa-wood",.56,m.wood.normalMap);
  // Use real mineral detail and fine grout rather than tiling the distant
  // photograph's broad bands of exterior shadow into the stone itself.
  const redStone=m.marble.clone();redStone.color.setHex(0xa2705e);redStone.roughness=.55;redStone.onBeforeCompile=m.marble.onBeforeCompile;redStone.customProgramCacheKey=m.marble.customProgramCacheKey;
  // Wall panels hold true photographic material samples from the original
  // facade; the silhouette, bevels, joints, recesses and lighting remain 3D.
  const green=new T.MeshStandardMaterial({map:map("grass"),roughness:.91});green.map!.wrapS=green.map!.wrapT=T.RepeatWrapping;
  green.map!.repeat.set(8,6);
  // Wide limestone roof fascia with sloped underside and the photographed
  // delicate golden rail. Deep cantilever gives the upper balcony real shadow.
  const cornice=new T.Shape();cornice.moveTo(-17.5,9.55);cornice.lineTo(-16.35,8.68);cornice.lineTo(16.35,8.68);cornice.lineTo(17.5,9.55);cornice.closePath();
  const roof=new T.ExtrudeGeometry(cornice,{depth:24.7,bevelEnabled:false});
  e.put(roof,roofStone,0xffffff,0,0,-13.3,1,1,1);
  e.box(0,9.67,-1.0,35.1,.19,25.05,cream,m.marble);
  e.box(0,9.51,11.25,35.2,.065,.20,0xd1c5b0,m.marble);
  e.box(0,8.62,1,32.55,.16,20.5,darkWood,m.wood);
  railing(e,m,0,11.54,33.65,9.79);
  const downlightMat=new T.MeshStandardMaterial({color:0xffd79b,emissive:0xfbbf71,emissiveIntensity:1.6,roughness:.37});
  for(const u of [-14,-10,-6,-2,2,6,10,14]){
    e.put(e.cylinder,m.metal,brass,u,8.48,10.61,.15,.065,.15);
    e.put(e.cylinder,downlightMat,0xffe4b3,u,8.44,10.61,.105,.025,.105);
  }
  for(let j=-9;j<9;j++)e.box(j*1.83,9.17,11.414,.025,.76,.018,0xbba98f,m.stucco);
  e.box(0,8.61,10.8,34,.09,.11,0x9a8065,m.wood);
  for(const side of [-1,1]){
    e.box(side*16.13,4.35,-2.1,.44,8.7,24.2,tile,m.stucco);
    // Ground floor is clad in the original dark rose-brown stone panels.
    e.box(side*9.65,3.07,8.9,12.7,3.65,1.34,0xffffff,redStone);
    e.box(side*9.65,1.39,9.59,12.75,.47,.18,cream,m.stucco);
    for(let j=0;j<8;j++){const u=side*(3.6+j*1.7);e.box(u,3.23,9.61,.025,3.16,.023,0x77584a,m.wood);}
    e.box(side*9.70,5.31,10.1,12.7,.16,2.8,0xe9e3d7,m.marble);
    e.box(side*9.70,5.64,11.5,12.8,1.0,.31,cream,m.stucco);
    e.box(side*9.7,7.12,9.16,12.8,2.83,.7,cedar,m.wood);
    // Five narrow arched wooden screens per flank, no painted-in windows.
    for(let j=0;j<5;j++){
      const u=side*(4.75+j*2.42);
      arch(e,m,u,5.67,11.72,1.72,2.62,.24,lattice,0xffffff,.18);
      e.box(u,5.56,11.83,2.05,.13,.36,cream,m.marble);
      e.box(u,6.56,11.70,1.68,.046,.12,darkWood,m.wood);
    }
    arch(e,m,side*8.54,1.25,9.65,2.26,3.36,.27,undefined,0xffffff,.17);
    woodDoor(e,m,side*8.54,1.26,9.59,2.15,2.75);
    for(const u of [5.9,12.0,15.1]){lantern(e,m,side*u,3.55,9.74);e.shadow(side*u,10.05,.8,1.15,1.26);}
    // Solid quoin trim and recessed stone seams beneath the arched end windows.
    for(let row=0;row<5;row++)e.box(side*9.65,1.81+row*.63,9.586,12.68,.018,.023,0x624d43,m.wood);
  }
  const doorWings:{hinge:T.Group;leaf:number}[]=[];
  // Central four taller gothic-Hijazi bays backed with brown stone, and
  // twin pointed porticos exactly over the two central entry doors.
  e.box(0,6.78,9.35,8.45,4.35,.93,0xffffff,redStone);
  for(let j=0;j<4;j++){
    const u=(j-1.5)*2.12;
    arch(e,m,u,4.51,10.45,1.76,3.92,.48,undefined,0xffffff,.18);
    const glass=new T.Mesh(new T.PlaneGeometry(1.37,1.89),window);glass.position.set(u,6.68,10.23);root.add(glass);
    for(const dx of [-.72,0,.72])e.box(u+dx,6.69,10.34,.063,1.98,.09,darkWood,m.wood);
    for(const yy of [5.74,6.68,7.65])e.box(u,yy,10.34,1.46,.065,.09,darkWood,m.wood);
  }
  for(const side of [-1,1]){
    e.box(side*4.4,3.65,10.53,.24,7.3,.54,cream,m.stucco);
    // The masonry void remains open behind the two entry porticos.
    arch(e,m,side*2.05,1.25,11.18,2.35,3.76,.35,undefined,0xffffff,.20);
    for(const zz of [9.72,11.86])arch(e,m,side*2.05,1.25,zz,2.35,3.76,.24,undefined,0xffffff,.16);
    e.box(side*2.05,4.92,10.75,2.55,.16,2.42,darkWood,m.wood);
    // The moving door wings are separate rigid assemblies hinged at real jambs.
    for(const leaf of [-1,1]){
      const hinge=new T.Group();hinge.position.set(side*2.05+leaf*1.04,1.25,9.96);root.add(hinge);
      const door=kit(hinge,m);const xx=-leaf*.50;
      door.box(xx,1.60,0,1.02,3.20,.125,0xe6bb91,doorWood);
      for(const y of [.50,1.58,2.63]){door.box(xx,y,.074,.87,.88,.043,0x986e4c,m.wood);door.box(xx,y,.099,.75,.75,.022,0x633f2b,m.wood);}
      door.put(door.sphere,m.metal,brass,-leaf*.87,1.47,.13,.075,.075,.075);
      door.finish();doorWings.push({hinge,leaf});
    }
    // Split stairs around the circular planted island, no stair through the
    // median. Each riser is 0.155m and the camera follows the left flight.
    for(let step=0;step<8;step++){
      const height=(step+1)*.155,zz=15.2-step*.58;
      e.box(side*2.20,height*.5,zz,3.2,height,.65,0xd1c4b5,m.marble);
      e.box(side*2.20,height+.012,zz+.28,3.22,.029,.047,brass,m.metal);
      if(step%2===1)for(const v of [-1.40,1.40])e.box(side*2.20+v,height+.04,zz+.31,.22,.045,.035,0xffd799,m.warm);
    }
    e.box(side*2.2,1.24,10.50,3.20,.13,1.44,cream,m.marble);
    for(const sign of [-1,1]){
      const u=side*2.2+sign*1.64;
      e.beam(point(u,.48,15.61),point(u,1.70,10.62),.18,cream,m.marble);
    }
  }
  e.box(0,1.16,0,31.8,.18,19.8,0xd0c1ac,m.marble);
  // Garden rooted in bordered lawns, framed by date palms.
  const leafColors=[0x4e6535,0x657d42,0x47643a,0x7a8945,0x3d582d];
  const leafGeo=new T.IcosahedronGeometry(1,1);
  function hedge(px:number,pz:number,scale=1){
    e.put(e.sphere,m.plaster,0x4f6639,px,.39*scale,pz,.66*scale,.41*scale,.59*scale);
    for(let j=0;j<46;j++){
      const a=j*2.39996,h=(j%7)/7,rr=Math.sqrt(1-h*h)*.57*scale;
      e.put(leafGeo,m.plaster,leafColors[j%5],px+Math.cos(a)*rr,.31*scale+h*.55*scale,pz+Math.sin(a)*rr,.16*scale,.12*scale,.11*scale,j*.34,j*.61);
    }
    e.shadow(px,pz,1.8*scale,1.45*scale);
  }
  for(const side of [-1,1]){
    const lawn=new T.Mesh(new T.BoxGeometry(12.4,.06,15.9),green);lawn.position.set(side*8.7,.008,20.1);root.add(lawn);
    for(const dx of [-6.21,6.21])e.box(side*8.7+dx,.047,20.1,.14,.088,15.91,0xc8b598,m.marble);
    e.box(side*8.7,.041,28.04,12.42,.08,.14,0xc8b598,m.marble);
    for(let j=0;j<6;j++){
      const xx=side*(5.3+j*1.88);
      hedge(xx,13.5+(j%2)*.37,1.1);
      e.shrub(xx,12.9,.03,.80,j);e.shrub(xx,13.7,.03,.34,j+4);
      e.put(e.cylinder,m.metal,0x685747,xx+.65,.72,15.2,.046,1.34,.046);
      e.put(e.sphere,m.warm,0xffe2a9,xx+.65,1.43,15.2,.17,.17,.17);
    }
    e.box(side*10.4,.14,12.0,11.0,.28,3.25,0xc1ab8f,m.limestone);
    e.box(side*10.4,.29,12.0,10.7,.04,2.99,0x4c5835,m.plaster);
    for(let j=0;j<5;j++)e.shrub(side*(6.0+j*2.1),12.1,.30,.72,j+15);
    e.palm(side*16.8,14.4,9.1);e.palm(side*18.6,4.1,11);e.palm(side*19.0,24.1,7.9);
    pot(e,m,side*4.40,9.95,1.25,.86);
  }
  e.put(e.cylinder,m.limestone,0xc8b291,0,.20,15.2,1.98,.40,1.29);
  e.put(e.cylinder,m.plaster,0x535d36,0,.41,15.2,1.79,.04,1.1);
  for(let a=0;a<12;a++){const angle=a*Math.PI/6;hedge(Math.cos(angle)*1.18,15.2+Math.sin(angle)*.66,.68);}
  // The reference's layered garden lighting is built into the planted beds.
  const underlight=new T.MeshBasicMaterial({map:m.aura.map,transparent:true,color:0xffbd68,opacity:.65,depthWrite:false,blending:T.AdditiveBlending});
  const underlightPlane=new T.PlaneGeometry(1,1);
  for(const side of [-1,1])for(let j=0;j<6;j++){
    const u=side*(5.8+j*1.9);e.put(e.cylinder,m.metal,0x6a5a38,u,.12,13.1,.12,.24,.12);
    e.put(e.cylinder,m.warm,0xffe0a4,u,.25,13.1,.085,.045,.085);
    e.put(underlightPlane,underlight,0xffffff,u,.61,13.04,1.75,1.3,1);
  }
  e.finish();

  // The actual photographed central hall is the architectural heart. The
  // remaining rooms are original, open-plan professional spaces around it.
  const glassMap=map("stained-glass");
  const stained=new T.MeshBasicMaterial({map:glassMap,toneMapped:false,side:T.DoubleSide});
  r.box(0,1.17,-3,31.8,.18,25.7,0xd3c7b4,m.marble);
  r.box(0,1.275,-3,8.25,.02,25.00,0xd0bfb0,m.marble);
  for(const side of [-1,1]){
    r.box(side*15.7,4.94,-3,.27,7.45,25.9,0xb9a38b,m.stucco);
    r.box(side*15.5,1.55,-3,.24,.62,25.8,cedar,m.wood);
    r.box(side*4.15,1.298,-3,.10,.034,24.8,brass,m.metal);
    for(let j=0;j<5;j++){
      const zz=6.8-j*4.7;
      // Elevated colonnade of timber lattice panels just below skylight.
      const bay=new T.Group();bay.position.set(side*5.05,0,zz);bay.rotation.y=-side*Math.PI/2;inside.add(bay);const b=kit(bay,m);
      arch(b,m,0,4.65,0,3.70,3.68,.17,lattice,0xffffff,.18);
      b.box(0,4.62,.04,4.04,.18,.50,cream,m.marble);
      b.box(0,4.36,0,4.06,.41,.21,cedar,m.wood);
      b.box(-1.96,2.98,0,.24,3.42,.45,cream,m.stucco);b.box(1.96,2.98,0,.24,3.42,.45,cream,m.stucco);
      b.finish();
    }
    // Solid ceiling wings leave the centre open to the coloured canopy.
    r.box(side*10.6,8.36,-3,10.75,.25,24.3,0xc8b69e,m.stucco);
    for(const zz of [6,0,-6,-12]){
      r.box(side*10.6,8.18,zz,10.0,.15,.16,darkWood,m.wood);
      r.box(side*10.6,8.025,zz,9.2,.028,.04,0xffdca3,m.warm);
    }
  }
  r.box(0,4.99,-15.82,31.5,7.48,.36,0xd6c6b2,m.stucco);
  r.box(0,4.83,-15.58,8.9,7.22,.17,0x734e38,m.wood);
  for(const xx of [-3.2,-1.6,0,1.6,3.2]){
    arch(r,m,xx,4.25,-15.38,1.25,3.1,.15,lattice,0xffffff,.145);
    woodDoor(r,m,xx,1.28,-15.38,1.22,2.65);
  }
  r.box(0,8.20,-15.38,9,.15,.33,cream,m.marble);
  const friezeMap=loader.load("/walk/house/original-frieze.webp");friezeMap.colorSpace=T.SRGBColorSpace;
  const frieze=new T.Mesh(new T.PlaneGeometry(8.64,.34),new T.MeshBasicMaterial({map:friezeMap,toneMapped:false}));frieze.position.set(0,7.94,-15.27);inside.add(frieze);
  const reflection=new T.MeshBasicMaterial({map:glassMap,transparent:true,opacity:.14,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
  const stainedFloor=new T.Mesh(new T.PlaneGeometry(8.0,18.2),reflection);stainedFloor.position.set(0,1.298,-3.0);stainedFloor.rotation.x=-Math.PI/2;inside.add(stainedFloor);
  r.box(0,4.97,9.65,1.65,7.45,.25,cedar,m.wood);
  for(const side of [-1,1])r.box(side*10.0,4.96,9.65,11.75,7.46,.25,cedar,m.wood);
  const ceiling=new T.Mesh(new T.PlaneGeometry(10.2,23.8),stained);ceiling.rotation.x=Math.PI/2;ceiling.position.set(0,8.44,-3);inside.add(ceiling);
  for(let j=0;j<7;j++){
    const zz=8.7-j*3.9;
    r.box(0,8.55,zz,10.3,.22,.14,cream,m.stucco);
    r.beam(point(-5.07,8.52,zz),point(5.07,8.52,zz-3.9),.13,cream,m.stucco);
    r.beam(point(5.07,8.52,zz),point(-5.07,8.52,zz-3.9),.13,cream,m.stucco);
  }
  for(const side of [-1,1])r.box(side*5.05,8.49,-3,.23,.24,23.9,cream,m.stucco);
  // Crystal chandelier hangs from the visible stained-glass beams.
  const crystal=new T.MeshPhysicalMaterial({color:0xe4d4b7,roughness:.14,metalness:.39,clearcoat:1,clearcoatRoughness:.09,emissive:0x5d452e,emissiveIntensity:.15});
  r.beam(point(0,8.45,-2),point(0,6.92,-2),.045,brass,m.metal);
  const crystalDrop=new T.CylinderGeometry(.035,.072,.34,6);
  for(let tier=0;tier<3;tier++){
    const radius=.93-tier*.24,y=6.93-tier*.43;
    const ring=new T.Mesh(new T.TorusGeometry(radius,.026,6,40),m.metal);ring.rotation.x=Math.PI/2;ring.position.set(0,y,-2);inside.add(ring);
    for(let j=0;j<18-tier*4;j++){
      const a=j*Math.PI*2/(18-tier*4),xx=Math.cos(a)*radius,zz=-2+Math.sin(a)*radius;
      r.beam(point(xx,6.97-tier*.4,zz),point(xx,y-.29,zz),.022,brass,m.metal);
      r.put(crystalDrop,crystal,0xffe2bf,xx,y-.34,zz,1,1,1);
    }
  }
  const mat=new T.MeshStandardMaterial({color:0x7c4e35,roughness:.68});
  const textile=new T.MeshStandardMaterial({roughness:.89});
  const cushion=new RoundedBoxGeometry(1,1,1,3,.14);
  function chair(px:number,pz:number,rot:number,color:number){
    const g=new T.Group();g.position.set(px,1.28,pz);g.rotation.y=rot;inside.add(g);const c=kit(g,m);
    c.put(cushion,textile,color,0,.43,0,1.08,.30,.96);c.put(cushion,textile,color,0,.88,-.43,1.08,.88,.29);c.put(cushion,textile,color,0,.56,.05,.83,.13,.72);
    for(const dx of [-.5,.5]){c.put(cushion,textile,color,dx,.69,0,.19,.40,.90);for(const dz of [-.37,.37])c.box(dx*.83,.14,dz,.065,.28,.065,brass,m.metal);}c.finish();
  }
  function desk(px:number,pz:number,w:number,d:number){
    r.box(px,2.13,pz,w,.12,d,0x986942,m.wood);
    for(const dx of [-w*.42,w*.42])r.box(px+dx,1.71,pz,.13,.82,d*.83,brass,m.metal);
  }
  // About: private reading lounge and signature on timber wall.
  r.box(-15.35,3.65,3.7,.19,4.84,8.0,0x714b36,m.wood);
  for(let j=0;j<5;j++){
    const zz=7-j*1.55;
    r.box(-14.98,3.02,zz,.62,3.2,1.42,0x493024,m.wood);
    for(let level=0;level<4;level++){
      const yy=1.68+level*.74;r.box(-14.60,yy,zz,.82,.066,1.35,brass,m.metal);
      for(let book=0;book<6;book++)r.box(-14.36,yy+.20,zz-.51+book*.16,.31,.38+(book%3)*.06,.11,[0x635a44,0x96795c,0xd5bfa0,0x624345][(j+book)%4],mat);
    }
  }
  chair(-9.8,1.0,-Math.PI/2,0xa7896a);chair(-11.65,4.25,Math.PI/3,0xb2a28d);
  r.put(r.cylinder,m.marble,0xe3c9ab,-11.1,1.78,2.8,.78,.12,.78);
  r.put(r.cylinder,m.metal,brass,-11.1,1.5,2.8,.14,.48,.14);
  pot(r,m,-13.8,-.4,1.29,1.22);
  const sign=loader.load("/share/tarik-bamarouf-signature-42c4d24f.jpg");sign.colorSpace=T.SRGBColorSpace;
  const signMesh=new T.Mesh(new T.PlaneGeometry(4.4,2.31),new T.MeshBasicMaterial({map:sign,toneMapped:false}));signMesh.position.set(-15.12,4.85,1.4);signMesh.rotation.y=Math.PI/2;inside.add(signMesh);
  function artwork(name:string,px:number,zz:number,y:number,w:number,h:number,angle:number){
    const t=loader.load("/walk/house/"+name+".webp");t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false}));mesh.position.set(px,y,zz);mesh.rotation.y=angle;inside.add(mesh);
  }
  function rug(px:number,pz:number,w:number,d:number,tone:number){
    r.box(px,1.311,pz,w,.035,d,tone,m.wood);
    r.box(px,1.334,pz,w-.11,.016,d-.11,0x8b745b,textile);
    for(const side of [-1,1]){r.box(px+side*(w*.5-.18),1.346,pz,.12,.012,d-.25,0xc6af8a,textile);r.box(px,1.346,pz+side*(d*.5-.18),w-.25,.012,.12,0xc6af8a,textile);}
  }
  rug(-10.85,2.55,4.75,5.3,0x6e493b);
  // Services: four upright sample boards and a real working desk.
  r.box(15.35,3.73,0,.20,4.90,9.2,0x3a4b46,m.wood);
  desk(10.90,-.85,3.65,1.40);chair(11.2,.74,Math.PI,0x435b55);
  r.box(10.9,2.51,-1.16,1.37,.76,.08,0x161f24,m.metal);r.box(10.9,2.48,-1.105,1.22,.62,.02,0x668396,m.metal);
  for(let j=0;j<4;j++){const zz=3.6-j*2.1;r.box(14.45,3.35,zz,.11,1.55,1.85,brass,m.metal);artwork(["site","shop","identity","strategy"][j],14.375,zz,3.35,1.74,1.42,-Math.PI/2);}
  rug(10.9,-.20,4.8,4.2,0x375049);
  pot(r,m,13.4,-4.7,1.28,1.1);
  // Process: architect's long model table, illuminated work in sequence.
  desk(-10.55,-9.3,4.9,1.85);
  r.box(-15.34,4.0,-9.9,.23,5.43,8.5,0x263d42,m.wood);
  for(let j=0;j<4;j++){
    const zz=-6.8-j*1.9;
    r.box(-14.83,3.85,zz,.10,1.72,1.73,brass,m.metal);artwork(["idea","planning","design","launch"][j],-14.76,zz,3.85,1.62,1.60,Math.PI/2);
    r.box(-10.55+(j-1.5)*.98,2.28,-9.3,.72,.20,.75,0xd8c3a0,m.marble);
    r.box(-10.55+(j-1.5)*.98,2.46,-9.3,.44,.24+j*.065,.44,0xa7adac,m.metal);
  }
  chair(-10.4,-11.05,0,0x586864);rug(-10.55,-9.3,5.8,4.2,0x304445);pot(r,m,-13.8,-13.6,1.29,1.07);
  // Contact: welcoming majlis with chairs, coffee table and presentation wall.
  r.box(15.34,3.86,-10.4,.22,5.14,8.45,0x6e4b37,m.wood);
  for(const dz of [-2.08,2.08])chair(10.3,-10.6+dz,-Math.PI/2,0xc6aa89);
  r.put(r.cylinder,m.marble,0xe4d2b8,11.65,1.8,-10.6,.95,.12,.69);
  r.put(r.cylinder,m.metal,brass,11.65,1.53,-10.6,.16,.49,.16);
  pot(r,m,13.8,-13.55,1.29,1.27);rug(11.0,-10.6,5.1,5.5,0x875d42);
  // A porcelain coffee service on the reception table.
  r.put(r.cylinder,m.marble,0xf4e5c9,11.65,1.9,-10.6,.50,.05,.37);
  for(const dz of [-.21,.18]){r.put(r.cylinder,m.marble,0xf6e8d3,11.5,2.01,-10.6+dz,.095,.16,.095);r.put(r.cylinder,m.wood,0x684936,11.5,2.095,-10.6+dz,.079,.016,.079);}
  r.put(r.sphere,m.metal,0xb89564,11.85,2.085,-10.6,.19,.22,.19);
  for(const side of [-1,1])for(const zz of [5.4,-5.6,-14.3])lantern(r,m,side*4.8,3.61,zz);
  r.finish();
  return {root,inside,window,stained,doorWings};
}
