import * as T from "three";
import { kit } from "./architecture";
import type { Finishes } from "./finishes4";
import { point } from "./road3";
import { bearing } from "./lens3";

type Kit = ReturnType<typeof kit>;

function aircraft(k: Kit, m: Finishes) {
  const { box, put, beam, cylinder } = k;
  // A static, full-scale regional jet on a display apron, facing the road.
  // The tapered cross sections create a continuous aerodynamic fuselage.
  const sections = [[0,-9.8],[.37,-9.35],[.83,-8.55],[1.26,-7.25],[1.42,-5.8],[1.43,5.9],[1.24,7.1],[.76,8.24],[.19,9.45],[0,9.8]];
  const fuselage = new T.LatheGeometry(sections.map(([r,z]) => new T.Vector2(r,z)),48);
  put(fuselage,m.metal,0xe3e2d9,0,3.12,0,1,1,1,Math.PI/2);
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
    put(nacelle,m.metal,0xc4cac8,side*3.28,1.97,-.53,1,1,1,Math.PI/2);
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
  put(tail,m.metal,0x485d6c,0,3.66,0,1,1,1);
  put(cylinder,m.metal,0x737f83,0,1.3,-6.25,.08,1.8,.08);
  put(cylinder,m.metal,0x373b3e,0,.39,-6.25,.35,.24,.35,0,0,Math.PI/2);
  k.shadow(0,0,17.5,20);
}

export function addPublicRealm(stage: T.Group, m: Finishes) {
  function local(at: number,offset: number) {
    const p=point(at), yaw=bearing(at);
    const group=new T.Group();
    group.position.set(p.x+offset*Math.cos(yaw),0,p.z+offset*Math.sin(yaw));
    group.rotation.y=-yaw;
    stage.add(group);
    return kit(group,m);
  }
  // Service routes are behind the pedestrian path and clearly delineate the
  // three factory yards, without adding fictional branded project doors.
  for(const [at,side] of [[520,1],[550,-1],[580,1]]) {
    const k=local(at,side*9.1);
    const {box,beam}=k;
    box(side*4,-.025,0,12,.06,25,0x8b918e,m.limestone);
    for(const a of [-11.5,11.5]) {
      for(let i=0;i<8;i++) {
        const x=side*(2+i*1.28);
        box(x,.8,a,.065,1.6,.065,0x787f7e,m.metal);
        if(i<7)for(const y of [.48,1.22])beam([x,y,a],[x+side*1.28,y,a],.035,0x8e9797,m.metal);
      }
    }
    for(let i=-8;i<=8;i++)box(side*.65,.033,i*1.32,.09,.018,.76,0xe8c67c,m.enamel);
    for(const z of [-8,8]){
      box(-side*2.1,2.4,z,.12,4.8,.14,0x586366,m.metal);
      box(-side*1.51,4.68,z,1.27,.16,.28,0x53616b,m.metal);
      box(-side*1.06,4.57,z,.29,.075,.25,0xffecd0,m.warm);
    }
    k.finish();
  }
  // Unbranded neighbouring workshops and engineering service buildings.
  // Their recessed facades provide continuous street enclosure between lots.
  for(const [at,side,width,depth] of [[515,-1,13,19],[539,1,12,15],[560,1,14,13],[579,-1,13,16],[595,1,12,12]]){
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
    k.finish();
  }
  const apron=local(620,-15.8);
  apron.box(0,-.023,0,20,.06,27,0x87908e,m.limestone);
  for(const x of [-8.8,8.8]) apron.box(x,.025,0,.085,.018,23,0xd7af67,m.enamel);
  for(const z of [-11,11]) apron.box(0,.029,z,17.65,.018,.085,0xd7af67,m.enamel);
  aircraft(apron,m);
  apron.finish();
  const terminal=local(620,-32.5);
  terminal.box(0,2.78,0,8.4,5.56,29,0x6a8490,m.curtain);
  terminal.box(0,5.72,0,9.2,.32,30,0xb6bfc1,m.metal);
  for(let z=-14;z<=14;z+=1.4)terminal.box(4.3,2.83,z,.13,5.65,.09,0xc3c7c6,m.metal);
  terminal.box(5.1,4.48,0,1.68,.24,28.8,0xa3aeb0,m.metal);
  terminal.finish();
  // A quiet professional precinct with anonymous surrounding offices.
  for(const [at,side,h] of [[642,-1,10],[647,1,13],[670,1,15],[681,-1,12],[700,1,16],[706,-1,11],[718,1,13]]){
    const k=local(at,side*20);
    const w=8.4,d=14.5,tone=side>0?0xbbad9a:0x8c9b98;
    k.box(0,h*.5,0,w,h,d,tone,m.limestone);
    k.box(0,h+.17,0,w+.38,.34,d+.42,0xc7bdb0,m.marble);
    for(let y=2.5;y<h-1;y+=3){
      for(let z=-5.9;z<6;z+=2.35){
        k.box(-side*(w/2+.055),y,z,.12,2.05,1.78,0x49626b,m.curtain);
        k.box(-side*(w/2+.14),y-1.08,z,.33,.12,1.92,0xc0b5a4,m.marble);
      }
      k.box(0,y-1.25,0,w+.13,.13,d+.15,tone,m.marble);
    }
    k.finish();
  }
  for(const at of [644,655,671,691,704]){
    const k=local(at,0);
    for(const side of [-1,1]){
      const x=side*7.8;
      k.box(x,.2,0,1.4,.4,1.4,0xc8b9a6,m.marble);
      k.box(x,.43,0,1.16,.075,1.16,0x574e3d,m.limestone);
      k.palm(x,0,4.7);
      k.box(side*7.1,.8,2,.085,1.6,.085,0x5a605f,m.metal);
      k.put(k.sphere,m.warm,0xffe2b2,side*7.1,1.63,2,.13,.13,.13);
    }
    k.finish();
  }
}
