import * as T from "three";
import { kit } from "./architecture";
import type { Finishes } from "./finishes4";
import { point, plots } from "./road3";
import { bearing } from "./lens3";
import type { Loader } from "./textureLoader";

type Kit = ReturnType<typeof kit>;

function aircraft(k: Kit, m: Finishes, loader: Loader) {
  const { box, put, beam, cylinder } = k;
  // A static, full-scale regional jet on a display apron, facing the road.
  // The tapered cross sections create a continuous aerodynamic fuselage.
  const sections = [[0,-9.8],[.37,-9.35],[.83,-8.55],[1.26,-7.25],[1.42,-5.8],[1.43,5.9],[1.24,7.1],[.76,8.24],[.19,9.45],[0,9.8]];
  const fuselage = new T.LatheGeometry(sections.map(([r,z]) => new T.Vector2(r,z)),48);
  // Saudia's current green/blue livery, using the published 2023 bilingual
  // wordmark (Wikimedia Commons: Saudia wordmark logo.svg). Texture is baked
  // in advance so the original aircraft geometry and static batching remain.
  const paint = loader.load("/walk/v4/saudia-fuselage.webp");
  paint.colorSpace = T.SRGBColorSpace;
  paint.anisotropy = 8;
  const uv = fuselage.getAttribute("uv"), vertices = fuselage.getAttribute("position");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (vertices.getY(i) + 9.8) / 19.6, 1 - uv.getX(i));
  const livery = new T.MeshStandardMaterial({ map: paint, metalness: .22, roughness: .31 });
  livery.userData.weatherProtected = true;
  put(fuselage,livery,0xffffff,0,3.12,0,1,1,1,Math.PI/2);
  // Tapered swept wing and tail with a non-zero airfoil thickness.
  function wing(outline: number[][], y: number, color: number, flip = 1) {
    const shape = new T.Shape();
    outline.forEach(([x,z],i) => i ? shape.lineTo(x*flip,-z) : shape.moveTo(x*flip,-z));
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.075,bevelSize:.07,bevelSegments:2,steps:1});
    g.rotateX(-Math.PI/2);
    put(g,m.metal,color,0,y,0,1,1,1);
  }
  for (const side of [-1,1]) {
    wing([[1.1,-2.8],[8.8,1.2],[9.1,2.1],[3.3,1.85],[1.1,.7]],2.49,0xcbd3d3,side);
    wing([[.4,5.3],[3.38,7.1],[3.28,7.76],[.38,7.1]],3.54,0xe3dfd2,side);
    // Cockpit and passenger windows sit on the curved shell.
    for(let i=0;i<17;i++) {
      box(side*1.337,3.62,-5.62+i*.66,.09,.33,.27,0x233e4d,m.mirror);
      box(side*1.349,3.64,-5.62+i*.66,.10,.035,.29,0x91a0a3,m.metal);
    }
    box(side*.89,3.82,-7.78,.1,.39,.73,0x213748,m.mirror,side*.52);
    const nacelle=new T.LatheGeometry([[0,-1.45],[.57,-1.45],[.83,-1.13],[.87,-.73],[.8,.88],[.47,1.28],[0,1.28]].map(([r,z])=>new T.Vector2(r,z)),32);
    put(nacelle,m.metal,0x016631,side*3.28,1.97,-.53,1,1,1,Math.PI/2);
    const lip=new T.TorusGeometry(.59,.12,9,30);
    put(lip,m.metal,0xc7cece,side*3.28,1.97,-1.94,1,1,1);
    put(cylinder,m.metal,0x333a40,side*3.28,1.97,-1.84,.57,.068,.57,Math.PI/2);
    for(let j=0;j<12;j++){
      let a=j*Math.PI/6;
      beam([side*3.28,1.97,-1.92],[side*3.28+.51*Math.cos(a),1.97+.51*Math.sin(a),-1.92],.044,0x7c8587,m.metal);
    }
    put(cylinder,m.metal,0x6a7779,side*1.05,1.07,.94,.095,1.25,.095);
    put(cylinder,m.metal,0x363a3c,side*1.34,.44,.94,.41,.32,.41,0,0,Math.PI/2);
    box(side*8.96,2.67,1.59,.22,.25,.69,side<0?0xb82321:0x4bb29a,m.enamel);
  }
  const fin = new T.Shape();
  fin.moveTo(4.2,0);fin.lineTo(7.9,4.18);fin.lineTo(8.66,4.18);fin.lineTo(8.43,0);fin.closePath();
  const tail=new T.ExtrudeGeometry(fin,{depth:.18,bevelEnabled:true,bevelThickness:.055,bevelSize:.06,bevelSegments:2});
  tail.rotateY(-Math.PI/2);
  put(tail,m.metal,0x016631,0,3.66,0,1,1,1);
  // White national emblem on both sides of the stabilizer.
  const emblem = loader.load("/walk/v4/saudia-tail.webp");
  emblem.colorSpace = T.SRGBColorSpace;
  emblem.anisotropy = 4;
  const tailMark = new T.MeshStandardMaterial({ map: emblem, alphaTest: .15, roughness: .49 });
  tailMark.userData.weatherProtected = true;
  const badge = new T.PlaneGeometry(1.14, 1.26);
  for (const side of [-1, 1]) {
    put(badge,tailMark,0xffffff,side > 0 ? .065 : -.245,6.18,7.52,1,1,1,0,side*Math.PI/2);
  }
  put(cylinder,m.metal,0x737f83,0,1.3,-6.25,.08,1.8,.08);
  put(cylinder,m.metal,0x373b3e,0,.39,-6.25,.35,.24,.35,0,0,Math.PI/2);
  k.shadow(0,0,17.5,20);
}

export function addPublicRealm(stage: T.Group, m: Finishes, details: Loader) {
  for(const _ of publicRealmStages(stage,m,details)){/* offline survey */}
}
export function* publicRealmStages(stage: T.Group, m: Finishes, details: Loader) {
  function local(at: number,offset: number,name?:string) {
    const p=point(at), yaw=bearing(at);
    const group=new T.Group();
    group.position.set(p.x+offset*Math.cos(yaw),0,p.z+offset*Math.sin(yaw));
    group.rotation.y=-yaw;
    if(name)group.name=name;
    stage.add(group);
    return kit(group,m);
  }
  // Service routes are behind the pedestrian path and clearly delineate the
  // three factory yards, without adding fictional branded project doors.
  // Industrial road lane contrast and service shoulder broken by each access.
  for(const at of [508,524,539,554,569,583]){
    const k=local(at,0);
    for(const side of [-1,1]){
      k.box(side*5.8,.014,0,2.35,.028,13.6,0x6f7471,m.plaster);
      for(let i=-5;i<=5;i++)k.box(side*4.55,.037,i*1.14,.09,.018,.64,0xd7b76d,m.enamel);
      if(!plots.some(p=>p.slug&&p.side===side&&Math.abs(p.at-at)<12)){
        for(const z of [-4,4]){
          k.box(side*7.35,.35,z,.17,.7,.17,0xbdaa78,m.metal);
          k.box(side*7.35,.65,z,.185,.09,.185,0xe6c485,m.enamel);
        }
      }
    }
    k.finish();yield;
  }
  for(const [at,side] of [[520,1],[550,-1],[580,1]]) {
    const k=local(at,side*9.1);
    const {box,beam}=k;
    box(side*4,.011,0,12,.025,25,0x777d79,m.plaster);
    for(const a of [-11.5,11.5]) {
      for(let i=0;i<8;i++) {
        const x=side*(2+i*1.28);
        box(x,.8,a,.065,1.6,.065,0x787f7e,m.metal);
        if(i<7)for(const y of [.48,1.22])beam([x,y,a],[x+side*1.28,y,a],.035,0x8e9797,m.metal);
      }
    }
    for(let i=-8;i<=8;i++)box(side*.65,.033,i*1.32,.09,.018,.76,0xe8c67c,m.enamel);
    for(const z of [-13.5,13.5]){
      box(side*1.4,2.4,z,.12,4.8,.14,0x586366,m.metal);
      box(side*.81,4.68,z,1.27,.16,.28,0x53616b,m.metal);
      box(side*.36,4.57,z,.29,.075,.25,0xffecd0,m.warm);
    }
    k.finish();yield;
  }
  // Unbranded neighbouring workshops and engineering service buildings.
  // Their recessed facades provide continuous street enclosure between lots.
  for(const [at,side,width,depth] of [[510,-1,13,15],[539,1,12,13],[568,-1,13,13],[585,-1,12,12]]){
    const k=local(at,side*21);
    const metal=0xa4aba5, roof=0x747e7e;
    k.box(0,3.15,0,width,6.3,depth,metal,m.metal);
    k.box(0,6.42,0,width+.3,.24,depth+.3,roof,m.metal);
    for(let z=-depth/2+.38;z<depth/2;z+=.43)
      k.box(-side*(width/2+.07),3.1,z,.14,5.9,.097,metal,m.metal);
    for(const z of [-4.15,3.7]){
      k.box(-side*(width/2+.16),2.08,z,.095,3.94,3.35,0x626f70,m.metal);
      for(let i=0;i<22;i++)k.box(-side*(width/2+.23),.17+i*.17,z,.037,.035,3.32,0x84918e,m.metal);
      k.box(-side*(width/2+.65),4.18,z,1.2,.16,3.7,roof,m.metal);
    }
    k.finish();yield;
  }
  // The airport is an enclosed architectural sequence: departure canopy,
  // apron, aircraft and a terminal concourse continuous with the walking route.
  const apron=local(615,-21.8);
  apron.box(0,.011,0,27,.035,39,0x777f7f,m.plaster);
  for(const x of [-12.8,12.8])apron.box(x,.036,0,.13,.02,37,0xe4c277,m.enamel);
  for(const z of [-18,18])apron.box(0,.036,z,25.7,.02,.13,0xe4c277,m.enamel);
  for(let i=-7;i<=7;i++){
    apron.box(-10.8,.039,i*2.3,.17,.02,1.18,0xf0e9d3,m.enamel);
    apron.box(11.5,.039,i*2.3,.17,.02,1.18,0xf0e9d3,m.enamel);
  }
  for(const d of [-1,1])for(let i=0;i<4;i++){
    const z=15.2+i*.64;
    apron.box(d*2.67,.041,z,3.7,.019,.25,0xf3ede1,m.enamel);
  }
  const plane=local(615,-21.8,"Saudi aircraft");
  aircraft(plane,m,details);
  plane.finish();yield;
  // Service ground unit and passenger steps are placed outside the wings.
  const {box,beam,put}=apron;
  box(-9.7,.44,-10.2,2.35,.7,2.6,0xe5e2d5,m.metal);
  box(-9.7,1.19,-10.51,2.2,.8,1.75,0x838f96,m.metal);
  box(-9.7,1.41,-9.62,1.98,.48,.075,0x334b58,m.mirror);
  for(const x of [-10.45,-8.95])for(const z of [-11.12,-9.29])
    put(apron.cylinder,m.metal,0x31363a,x,.37,z,.37,.23,.37,0,0,Math.PI/2);
  for(let i=0;i<10;i++)box(-2.85,.27+i*.23,-6.9-i*.25,1.3,.19,.32,0xaab7b9,m.metal);
  for(const x of [-3.56,-2.14]){
    beam([x,.4,-6.7],[x,2.63,-9.33],.075,0xbec8ca,m.metal);
    beam([x,1.22,-6.7],[x,3.38,-9.33],.055,0xe6ded0,m.metal);
  }
  apron.finish();yield;

  // A modern open-span terminal concourse with curved standing-seam roof.
  // The aircraft apron is visible through the glazed facade.
  const terminal=local(616,-37.7,"Airport terminal");
  const span=43,depth=12.8,height=6.9;
  terminal.box(0,.08,0,depth,.16,span,0xcdc6b7,m.marble);
  terminal.box(-depth/2+.14,height/2,0,.18,height,span,0x7b9197,m.curtain);
  for(const z of [-span/2,span/2])terminal.box(0,height/2,z,depth,height,.16,0x7c959d,m.curtain);
  const roofShape = new T.PlaneGeometry(depth+1.65,span+2,24,60);
  const verts=roofShape.getAttribute("position");
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),z=verts.getY(i);
    verts.setZ(i,1.5*Math.cos(x/(depth+1.65)*Math.PI)+.25*Math.cos(z*.16));
  }
  roofShape.rotateX(-Math.PI/2);roofShape.computeVertexNormals();
  const copper=new T.MeshStandardMaterial({metalness:.62,roughness:.39,side:T.DoubleSide});
  terminal.put(roofShape,copper,0xb77844,0,height,0,1,1,1);
  terminal.put(roofShape,m.linen,0xe0b681,0,height-.16,0,1,1,1);
  for(let z=-21.8;z<=21.8;z+=.85){
    for(let j=0;j<14;j++){
      const x=-(depth+1.65)/2+j*(depth+1.65)/14,x2=x+(depth+1.65)/14;
      const y=(a:number)=>height+1.5*Math.cos(a/(depth+1.65)*Math.PI)+.25*Math.cos(z*.16);
      terminal.beam([x,y(x)+.02,z],[x2,y(x2)+.02,z],.037,0xc7946a,m.metal);
    }
  }
  for(let z=-20;z<=20;z+=2.5){
    terminal.box(5.9,height/2,z,.28,height,.25,0xadb9ba,m.metal);
    terminal.box(-5.9,height/2,z,.28,height,.25,0xadb9ba,m.metal);
    terminal.beam([-5.9,height-.25,z],[0,height+1.48,z],.22,0x929fa1,m.metal);
    terminal.beam([0,height+1.48,z],[5.9,height-.25,z],.22,0x929fa1,m.metal);
    terminal.box(0,height-.24,z,11.6,.045,.085,0xffecd6,m.warm);
    terminal.box(0,.58,z+1.14,3.3,.19,.82,0x627580,m.metal);
    for(const x of [-1.33,1.33])terminal.box(x,.31,z+1.14,.09,.62,.66,0x55686d,m.metal);
  }
  const glass=m.glass;
  for(let z=-20;z<20;z+=2.5)terminal.box(6.12,3.34,z+.7,.06,5.72,2.34,0xb1d5e3,glass);
  terminal.box(6.17,3.9,0,.1,.08,span,0xb0bfc2,m.metal);
  terminal.box(6.22,6.55,0,.26,.24,span,0xca9160,m.metal);
  // Airside articulated boarding bridge, anchored to terminal and its own
  // undercarriage. It ends beside the front left cabin door.
  terminal.box(10.15,3.42,6.8,8.5,2.31,2.45,0x9aa9ad,m.curtain);
  terminal.box(10.15,2.26,6.8,8.8,.23,2.67,0x829094,m.metal);
  terminal.box(10.15,4.61,6.8,8.8,.20,2.67,0xc6cfcc,m.metal);
  for(let x=6.25;x<=14.25;x+=.78)for(const z of [5.54,8.06])terminal.box(x,3.43,z,.085,2.32,.09,0xced6d3,m.metal);
  terminal.box(14.7,3.42,6.8,1.04,2.38,2.72,0x616c71,m.metal);
  for(let i=0;i<6;i++)terminal.box(14.77+i*.13,3.42,6.8,.062,2.45,2.78,0x3a4448,m.metal);
  terminal.box(12.7,1.22,6.8,.42,2.44,.52,0x526269,m.metal);
  terminal.box(12.7,.32,6.8,1.73,.45,.83,0x69777c,m.metal);
  for(const x of [12.1,13.3])terminal.put(terminal.cylinder,m.metal,0x333b3f,x,.39,6.8,.36,.32,.36,Math.PI/2);
  terminal.finish();yield;
  // Premium arrival forecourt with low seating and directional apron lines.
  for(const at of [604,610,627,633]){
    const k=local(at,0);
    for(const side of [-1,1]) {
      if(plots.some(p=>p.slug&&p.side===side&&Math.abs(p.at-at)<9.5))continue;
      k.box(side*7.6,.16,0,1.3,.32,2.25,0x99988e,m.marble);
      k.box(side*7.6,.39,0,1.3,.15,2.25,0x6f777a,m.metal);
      k.box(side*9.4,2.1,2.2,.13,4.2,.17,0x73858b,m.metal);
      k.box(side*8.87,4.15,2.2,1.15,.12,.34,0x929fa2,m.metal);
      k.box(side*8.52,4.07,2.2,.43,.04,.26,0xffe5c5,m.warm);
    }
    k.finish();yield;
  }
  // Low anonymous professional wings, stone cornices and rhythmically
  // recessed window bays frame the two principal legal pavilions.
  for(const [at,side,h] of [[642,-1,9],[647,1,10],[670,1,11],[681,-1,10],[700,1,11],[706,-1,9],[718,1,10]]){
    const k=local(at,side*20.8);
    const w=8.4,d=14.5,tone=side>0?0xd7c9b3:0xc8c1af,face=-side*(w/2+.04);
    k.box(0,h*.5,0,w,h,d,tone,m.stucco);
    k.box(0,.38,0,w+.27,.76,d+.25,0xdbceb8,m.marble);
    for(const y of [h-.33,h+.08,h+.32])k.box(0,y,0,w+.58,.19,d+.56,0xe2d5ba,m.marble);
    for(let z=-6.6;z<=6.6;z+=3.3){
      k.box(face-side*.10,h/2,z,.29,h-.84,.34,0xe9ddc9,m.marble);
      k.box(face-side*.15,.57,z,.46,.22,.53,0xd2bd9e,m.marble);
    }
    for(let y=2.6;y<h-1;y+=3.1){
      for(let z=-4.95;z<=4.95;z+=3.3){
        k.box(face,y,z,.08,2.21,1.44,0xb59d7a,m.marble);
        k.box(face-side*.06,y,z,.07,1.91,1.14,0x43525a,m.mirror);
        k.box(face-side*.10,y,z,.08,1.85,.048,0x9f8d68,m.metal);
        k.box(face-side*.12,y-.99,z,.23,.12,1.73,0xe8d9c2,m.marble);
        k.box(face-side*.12,y+1.13,z,.32,.18,1.69,0xe1d3b8,m.marble);
      }
      k.box(0,y-1.35,0,w+.13,.09,d+.15,tone,m.marble);
    }
    k.finish();yield;
  }
  for(const at of [650,672,706]){
    const k=local(at,0);
    for(const side of [-1,1]){
      if(plots.some(p=>p.slug&&p.side===side&&Math.abs(p.at-at)<15))continue;
      const x=side*13;
      k.box(x,.06,0,6.4,.12,7.1,0xbcb4a5,m.marble);
      k.box(x,.24,0,4.8,.36,5.5,0xd8cbb3,m.limestone);
      k.box(x,.43,0,4.4,.045,5.1,0x657057,m.stucco);
      for(const dz of [-1.6,0,1.6])for(const dx of [-1.45,0,1.45])
        k.shrub(x+dx,dz,.47,.64,at+dz+dx);
      for(const dz of [-3.2,3.2]){
        k.box(x,.45,dz,3.8,.23,.7,0xc1ac8e,m.marble);
        for(const dx of [-1.35,1.35])k.box(x+dx,.21,dz,.51,.42,.59,0xa69b88,m.limestone);
      }
    }
    k.finish();yield;
  }
  for(const at of [651,672,706]){
    const k=local(at,0);
    for(const side of [-1,1]){
      if(plots.some(p=>p.slug&&p.side===side&&Math.abs(p.at-at)<15))continue;
      const x=side*9.8;
      k.box(x,.2,0,1.4,.4,1.4,0xc8b9a6,m.marble);
      k.box(x,.43,0,1.16,.075,1.16,0x574e3d,m.limestone);
      k.shrub(x,0,.48,.58,at+side);
      k.box(x,.5,0,1.08,.12,1.08,0x49634b,m.stucco);
      k.box(side*10.4,.8,2,.085,1.6,.085,0x5a605f,m.metal);
      k.put(k.sphere,m.warm,0xffe2b2,side*10.4,1.63,2,.13,.13,.13);
    }
    k.finish();yield;
  }
}
