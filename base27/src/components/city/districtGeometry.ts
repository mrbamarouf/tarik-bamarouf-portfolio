// Build-only recipes. The player binds the original live signage and weather.
import * as T from "three";
import {DistrictKit} from "./DistrictKit";
import {palmMap} from "./bayTextures";
import {morePort,moreStage,venues,berth,plazaStart} from "./Blocks";
import {buildStage} from "./Stage3D";
import {buildArena} from "./Arena";
import {buildStadiumWalk} from "./StadiumWalk";
import {buildPier} from "./Pier";
import {buildTruck} from "./Truck3D";
import {buildOffice} from "./Office3D";
import {operators} from "./Blocks";
export function kits(){
 const pier=new DistrictKit(),walk=new DistrictKit(),d=new DistrictKit(),truck=new DistrictKit();
 buildPier(pier,morePort);
 buildTruck(truck);
 buildStage(d,venues[0].screen);buildArena(d);
      buildStadiumWalk(d);
      for(let j=-6;j<=6;j++)d.pool(j*2.4,.25,-15.1,4,7,j<0?0xfa2787:0x338cff,.39,true);
      for(let j=0;j<28;j++){
        const a=j*Math.PI/14;
        d.pool(Math.sin(a)*14.3,.175,-14.65+Math.cos(a)*15.9,6.8,7.4,j>14?0xf92b86:0x2255e8,.32,true);
      }

    // Solid ground, an axial approach and a ring of paths on the inland side.
    walk.box(moreStage/2,-1.085,58,108+moreStage,2.164,84,0x766c64);
    walk.box(moreStage/2,.016,54,98+moreStage,.046,78,0x645e60);
    walk.cyl(0,.05,54,39,.088,0xab927c);
    walk.cyl(0,.1,54,36,.062,0x5a4950);
    for(let i=-7;i<=7;i++){
      const x=i*1.18;
      for(let j=0;j<11;j++)walk.box(x,.057,5+j*1.53,1.165,.04,1.521,(j+i)%2?0x847469:0xa3917e);
    }
    for(const side of [-1,1]){
      for(let k=0;k<3;k++)walk.box((8.74+.26*k)*side,.089,12.5,.066,.024,17.33,k===0?0xf4bc6f:0x644830,k===0?'warm':'metal');
    }
    let seed=121;
    function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
    const texture=palmMap(rnd);
    const shape=new T.BufferGeometry(),pos:number[]=[],uv:number[]=[],tints:number[]=[],indices:number[]=[];
    const tint=new T.Color();
    function vertex(x:number,y:number,z:number,u:number,v:number,shade:number,level:number){
      pos.push(x,y,z);uv.push(u,1-v/512);
      tint.setHex(shade).multiplyScalar(level);tints.push(tint.r,tint.g,tint.b);
    }
    // Ring scars widen towards the crown. Golden highlights are baked
    // into the lower rings facing the recessed uplights in the planter.
    const rings=[[.31,.26],[.71,.211],[1.39,.169],[2.66,.14],[3.65,.15],[3.99,.256],[4.23,.122]];
    const bend=(y:number)=>.27*Math.sin(y*.43);
    rings.forEach(([y,r],j)=>{
      for(let i=0;i<=8;i++){
        const a=i*Math.PI/4,n=pos.length/3;
        vertex(bend(y)+r*Math.cos(a),y,r*Math.sin(a),i/8,504-y*29,j<3?0xffd6a1:0xffeacd,
          j<3 ? 1.1+(1.38-j*.58)*Math.pow(Math.abs(Math.cos(a)),3) : .96);
        if(i&&j)indices.push(n-10,n-1,n,n-10,n,n-9);
      }
    });
    // Vary inclination, droop and azimuth from old lower fronds to the
    // shorter, upright leaves at the centre of each canopy.
    for(let j=0;j<20;j++){
      const age=j/19,az=j*2.39996+rnd()*.21,dx=Math.cos(az),dz=Math.sin(az);
      const len=(2.41+1.08*Math.sin(Math.PI*age)+rnd()*.34)*(1-.78*age**4);
      const sweep=(rnd()-.5)*.86, rise=1.62+age*2.92,drop=3.35-age*1.53+rnd()*.28;
      const hue=j<3?0xdab96a:j<10?0xa1c3ad:j<15?0xbeddbd:0xdce2ae;
      for(let s=0;s<=4;s++){
        const t=s*.25,width=(.49+.105*Math.sin(t*Math.PI)-.26*t*t)*(1-.35*age*age);
        const y=3.91+age*.28+rise*t-drop*t*t;
        const n=pos.length/3;
        for(let k=-1;k<=1;k++){
          const side=k*width+sweep*t*t;
          vertex(bend(4)+dx*len*t-dz*side,y-Math.abs(k)*.255+side*.08,dz*len*t+dx*side,
            t,180+k*176,hue,(.62+t*.75)*(k===0?1.15:.84));
        }
        if(s)for(const a of [n,n+1])indices.push(a-3,a,a+1,a-3,a+1,a-2);
      }
    }
    shape.setIndex(indices);
    shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    shape.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    shape.computeVertexNormals();
    const palmMat=new T.MeshLambertMaterial({map:texture,vertexColors:true,side:T.DoubleSide,alphaTest:.36});
    const plantings:T.Matrix4[]=[];
    function tree(x:number,z:number){
      const radius=.83+rnd()*.19;
      plantings.push(new T.Matrix4().makeRotationY(rnd()*Math.PI*2)
        .scale(new T.Vector3(radius,.94+rnd()*.29,radius)).setPosition(x,0,z));
      walk.cyl(x,.231,z,.74,.43,0x584c3d);
      walk.cyl(x,.451,z,.69,.023,0x39291b);
      for(const side of [-1,1]){
        walk.box(x+.46*side,.47,z,.093,.023,.133,0xffd596,'warm');
        walk.glow(x+.46*side,.554,z,1,0xffbe75);
      }
      walk.pool(x,.144,z,3.6,3.6,0xffb262,.32,true);
    }
    function plant(){
      const grove=new T.InstancedMesh(shape,palmMat,plantings.length);
      plantings.forEach((m,i)=>grove.setMatrixAt(i,m));
      grove.computeBoundingSphere();walk.root.add(grove);plantings.length=0;
    }
    for(const side of [-1,1]){
      tree(berth-plazaStart+side*8.9,-8.8);
      tree(berth-plazaStart+side*16.3,-12.5);
    }
    plant();
    for(let j=0;j<40;j++){
      const a=j*Math.PI/20,dx=Math.sin(a),dz=Math.cos(a);
      if(Math.abs(dx)<.305&&dz<0)continue;
      if(j%2===0)tree(dx*38,54+dz*38);
      walk.cyl(dx*35,1,54+dz*35,.077,1.95,0x4c4238,'metal');
      walk.cyl(dx*35,1.95,54+dz*35,.082,.42,0xffdcaa,'warm');
      walk.glow(dx*35,2.14,54+dz*35,1.28,0xffd38c);
    }
    for(let j=0;j<9;j++){
      const x=-74+j*13;
      if(Math.abs(x)<11)continue;
      const z=Math.abs(x+59+morePort)<6?17.5:12.5;
      tree(x,z);
      walk.box(x+2.2,.287,z,2.7,.5,.73,0x614b38,'wood');
      walk.box(x+2.2,.114,z+.4,2.54,.044,.03,0xf7c182,'warm');
      walk.cyl(x+4.1,2.4,z,.068,4.8,0x373e46,'metal');
      walk.cyl(x+4.1,4.8,z,.18,.32,0xffdb9f,'warm');
      walk.glow(x+4.1,4.88,z,1.6,0xffce8b);
    }
    plant();

 const list:Record<string,DistrictKit>={pier,gardens:walk,arena:d,truck};
 operators.forEach((op,i)=>{
   const office=new DistrictKit();
   buildOffice(office,i+1,op.sign);
   list["office"+i]=office;
 });
 return list;
}
