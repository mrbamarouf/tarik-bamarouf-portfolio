import type {createBrandDirectories} from "./brandDirectories";
import {buildJewel} from './Jewel';
import {buildPortal} from './Portal';
import {buildPier} from './Pier';
import {morePort,moreStage} from './Blocks';
import {buildArena,arenaSky} from './Arena';
import {buildStadiumWalk} from './StadiumWalk';
import * as T from 'three';
import {point} from './road3';
import {DistrictKit} from './DistrictKit';
import {buildTruck} from './Truck3D';
import {buildOffice} from './Office3D';
import {buildHarbor} from './Harbor3D';
import {buildStage,stageSky} from './Stage3D';
import {operators,venues,berth,bayPitch,plazaStart,extension,stadiumScreenMix} from './Blocks';

export function createQuarters(scene:T.Scene,weather:ReturnType<typeof import("./weatherSurfaces").weatherSurfaces>,directories:ReturnType<typeof createBrandDirectories>){
  const excluded=new Set<T.Material>();
  const parts:{kit:DistrictKit;center:number;range:number}[]=[];
  let tone:boolean|undefined;
  const views:{mesh:T.Object3D,box:T.Box3,stadium:boolean}[]=[];
  const frustum=new T.Frustum(), clip=new T.Matrix4();
  const bowlCenter=point(plazaStart);
  const stadiumCenter=new T.Vector3(bowlCenter.x+54*Math.cos(38*Math.PI/180),0,bowlCenter.z+54*Math.sin(38*Math.PI/180));
  const indoor=new T.Group();
  const skin=new DistrictKit(),portal=new DistrictKit();
  let updateScreen=(s:number)=>{};
  const freeze=(root:T.Group,isBowl=false)=>{
    root.updateMatrixWorld(true);
    root.traverse(node=>{
      node.matrixAutoUpdate=false;node.matrixWorldAutoUpdate=false;
      if(!(node instanceof T.Mesh || node instanceof T.Points))return;
      const bounds=new T.Box3().setFromObject(node).expandByScalar(node instanceof T.Points?5:2);
      views.push({mesh:node,box:bounds,stadium:isBowl||root===skin.root||root===portal.root});
    });
  };
  
  let shell:(night:boolean)=>void=()=>{},districtLight:(night:boolean)=>void=()=>{};
  function mount(d:DistrictKit,at:number,range:number,title:string,shift=0,reverse=false){
    const a=point(at),root=d.finish();root.name=title;
    root.rotation.y=Math.PI/2-38*Math.PI/180+(reverse?Math.PI:0);
    root.position.set(a.x+shift*Math.cos(38*Math.PI/180),0,a.z+shift*Math.sin(38*Math.PI/180));
    scene.add(root);
    if(d!==skin)weather.cover(root,excluded,title==='Events gate'?'portal':title==='harbour'||title==='pier'||title==='Jeddah inland'||title==='event plaza'?'outdoor':'office');
    freeze(root);
    parts.push({kit:d,center:at,range});
  }
  function buildPort(){

    const pier=new DistrictKit();buildPier(pier,morePort);
    directories.mount(pier.root,"port",4.82,1.14,-5.08,2.25,1.05,-.82);
    mount(pier,berth,250,"pier");


    for(let i=0;i<operators.length;i++){
      const operator=operators[i],d=new DistrictKit();
      buildOffice(d,i+1,operator.sign);
      for(const x of [-8.2,9.55]){
        for(let n=0;n<9;n++)d.box(x,.054,-4.36-n*.62,1.15,.018,.123,0xf4b540,'matte',-.48);
      }
      d.pool(1.5,.048,-11,25,8,0x000008,.98);
      d.pool(-2,.055,-9.5,11,8,0xffaa42,.52,true);
      d.pool(5.53,.055,-9.45,7.5,6,0xffca7a,.42,true);
      if(operator.truck){
        const truck=new DistrictKit();
        buildTruck(truck);
        const truckGroup=truck.finish();
        truckGroup.position.set(-3.1,.045,-6.45);truckGroup.rotation.y=.36;
        d.root.add(truckGroup);parts.push({kit:truck,center:berth+i*bayPitch,range:68});
        const shadow=new T.Mesh(new T.PlaneGeometry(9.6,4.6),new T.MeshBasicMaterial({map:d.texture('falloff'),transparent:true,opacity:.91,depthWrite:false,color:0x09090c}));
        shadow.position.set(0,.014,0);shadow.rotation.x=-Math.PI/2;truckGroup.add(shadow);
        for(const x of [-5.55,-1])d.pool(x,.053,-6.45-(x+3)*.36,5.5,3.9,0x04060c,.94);
      }
      mount(d,berth+i*bayPitch,175,operator.slug,-66);
    }
    tone=undefined;
  }
  function assemble(){
    const quay=new DistrictKit();
    const length=50+(operators.length-1)*bayPitch;
    quay.box(length/2-30,-.59,-14.1,length,1.216,23.8,0x747670);
    for(let x=-29;x<length-30;x+=2){
      quay.box(x,.033,-2.74,1.67,.024,.085,0xeec17e);
      quay.box(x,.033,-8.98,1.52,.02,.053,0xe0d2b2);
      quay.box(x,.07,-25.6,1.92,.136,.38,x%4===-1?0xefad38:0x171a22);
      if((x+29)%6===0){
        quay.cyl(x,.25,-25.05,.24,.44,0x343c46,'metal');
        quay.cyl(x,.5,-25.05,.31,.105,0xcd8221,'metal');
      }
    }
    // Keep the existing berth and logistics office. Add mooring hardware
    // and safety equipment on the open outer strip, clear of the guided path.
    for(let x=-26;x<length-30;x+=8){
      for(const dx of [-.48,.48]){
        quay.box(x+dx,.13,-22.8,.38,.24,.58,0x555a5c,'metal');
        quay.cyl(x+dx,.41,-22.8,.135,.48,0x393e41,'metal');
        quay.cyl(x+dx,.69,-22.8,.18,.085,0xe4ad4b,'metal');
      }
      quay.box(x,.69,-22.8,1.25,.095,.20,0x42484b,'metal');
      quay.box(x,.105,-24.7,1.48,.11,.26,0x434948);
      quay.box(x,.172,-24.68,1.45,.031,.22,0xe4be70);
    }
    buildHarbor(quay,(operators.length-1)*bayPitch);

    mount(quay,berth,260,'harbour',-66);
    shell=buildJewel(skin);
    stageSky(skin);arenaSky(skin);
    weather.cover(skin.root,excluded);
    skin.root.add(indoor);
    mount(skin,plazaStart,260,"Jewel",39.35,true);
    buildPortal(portal);
    directories.mount(portal.root,"events",5.46,2.84,.30,2.20,1.42);
    mount(portal,plazaStart,185,"Events gate",17,true);
    const blocks=new DistrictKit();
    districtLight=inlandBlocks(blocks,moreStage);
    mount(blocks,plazaStart,440,"Jeddah inland");
  }
  function buildBowl(){
    {const i=0;
      const d=new DistrictKit();
      const main=buildStage(d,venues[i].screen);buildArena(d);
      // Prepare registered screen artwork once. A single physical screen then
      // follows the walking position, including when walking backwards.
      const material=main.material as T.MeshBasicMaterial;
      const screens=new Map(venues.map(v=>[v.slug,d.texture(v.screen)]));
      if(venues.length>1){
        const second={value:material.map},mix={value:1};
        material.onBeforeCompile=shader=>{
          shader.uniforms.nextScreen=second;shader.uniforms.screenMix=mix;
          shader.fragmentShader="uniform sampler2D nextScreen; uniform float screenMix;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
          diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(nextScreen,vMapUv).rgb,screenMix);`);
        };
        material.customProgramCacheKey=()=>"stadium-project-crossfade";
        updateScreen=s=>{const next=stadiumScreenMix(s);material.map=screens.get(next.from.slug)!;second.value=screens.get(next.to.slug)!;mix.value=next.mix;};
      }
      buildStadiumWalk(d);
      for(let j=-6;j<=6;j++)d.pool(j*2.4,.25,-15.1,4,7,j<0?0xfa2787:0x338cff,.39,true);
      for(let j=0;j<28;j++){
        const a=j*Math.PI/14;
        d.pool(Math.sin(a)*14.3,.175,-14.65+Math.cos(a)*15.9,6.8,7.4,j>14?0xf92b86:0x2255e8,.32,true);
      }

      const house=d.finish();
      indoor.add(house);
      indoor.traverse(o=>o.layers.set(1));
      weather.cover(house,excluded,"stage");
      indoor.updateMatrixWorld(true);
      freeze(house,true);
      parts.push({kit:d,center:plazaStart,range:120});
      tone=undefined;
      return house;
    }
  }
  function buildGardens(){
    tone=undefined;
    const walk=new DistrictKit();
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
    // All the date palms share one cut-out leaf and bark atlas. The folded
    // leaves and curved trunk are opaque at render time, including their edges.
    const palmCanvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,512):document.createElement('canvas');
    palmCanvas.width=1024;palmCanvas.height=512;
    const leaf=palmCanvas.getContext('2d') as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
    for(const sign of [-1,1]){
      for(let i=0;i<50;i++){
        const t=i/50,u=57+786*t+rnd()*5,length=42+135*Math.pow(Math.sin(Math.PI*t),.46);
        const v=length*(.8+.2*rnd())*(1-.58*t*t)*sign,dx=49+t*98+rnd()*26;
        leaf.beginPath();leaf.moveTo(u,180);leaf.quadraticCurveTo(u+dx*.27,180+v*.81,u+dx,180+v);
        leaf.quadraticCurveTo(u+dx*.404,180+v*.84,u+12,180);leaf.closePath();
        leaf.fillStyle=['#95af67','#b0bd79','#799955','#b1c984','#799954'][Math.floor(rnd()*5)];
        leaf.fill();
      }
    }
    leaf.beginPath();leaf.moveTo(0,171);leaf.lineTo(1024,180);leaf.lineTo(0,189);
    leaf.fillStyle='#e0c78e';leaf.fill();
    leaf.fillStyle='#5a4029';leaf.fillRect(0,372,1024,140);
    for(let row=0;row<24;row++)for(let i=-1;i<10;i++){
      const x=(i+row%2*.5)*102.4,y=372+row*6;
      leaf.beginPath();leaf.moveTo(x-49,y);leaf.lineTo(x,y-5.3);leaf.lineTo(x+49,y);leaf.lineTo(x,y+5.5);
      leaf.fillStyle=['#997657','#8d6847','#795237','#b68d63'][Math.floor(rnd()*4)];leaf.fill();
      leaf.fillStyle='#50351c88';leaf.fillRect(x-19,y+1,38,2);
    }
    const texture=new T.CanvasTexture(palmCanvas as any);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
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
    mount(walk,plazaStart,280,"event plaza");
  }
  assemble();
  function cull(_s:number,lens:T.Camera,shadows=false){
    // Test the real view, never progress thresholds. Keep the entire opaque
    // shell and its raised light shafts live even from the far side of the bay.
    {
      frustum.setFromProjectionMatrix(clip.multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
      const pos=lens.position;
      const dx=pos.x-stadiumCenter.x,dz=pos.z-stadiumCenter.z;
      // The bowl now stays present throughout the real entrance and exit.
      // No alternate shopping hall or shell visibility substitution.
      const near=dx*dx+dz*dz<110*110;
      skin.root.visible=true;
      indoor.visible=near||(_s>=295+morePort&&_s<=385+morePort+moreStage);
      for(const {kit} of parts) kit.root.visible=true;
      const approach=_s>=295+morePort&&_s<=385+morePort+moreStage;
      // Street-level harbour fittings cannot be seen through the
      // old-town facades. Keep the stadium and skyline silhouettes.
      const horizon=185+240*T.MathUtils.smoothstep(-pos.z,55,125);
      for(const {mesh,box,stadium} of views)
        mesh.visible=(shadows&&mesh.castShadow)||(stadium&&approach)||(frustum.intersectsBox(box)&&
          (pos.y>=8||stadium||box.max.y>16||box.distanceToPoint(pos)<horizon));
    }
  }
  function update(_s:number,night:boolean,lens?:T.PerspectiveCamera,ready=true){
    if(!ready && lens)cull(_s,lens);
    updateScreen(_s);
    if(tone===night)return;
    for(const {kit} of parts)kit.light(night);
    shell(night);districtLight(night);tone=night;
  }
  return Object.assign(update,{cull,buildPort,buildBowl,buildGardens});
}

// A low-rise inland horizon, laid out by street rather than as an image.
// The buildings share a single window atlas. Their positions never track the lens.
function inlandBlocks(d:DistrictKit,extension:number) {
 let seed=591;
 const rnd=()=>{seed=seed*48271%2147483647;return seed/2147483647};
 const y0=-.13;
 d.box(80,y0-.85,165,435+extension,1.7,297,0x827769);
 const map=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(512,768):document.createElement('canvas');
 map.width=512;map.height=768;
 const g=map.getContext('2d') as any;
 g.fillStyle='#526475';g.fillRect(0,0,512,768);
 for(let row=0;row<24;row++)for(let col=0;col<24;col++){
  const x=col*512/24,y=row*32;
  g.fillStyle=rnd()>.7?'#354965':'#243349';g.fillRect(x,y,20,26);
  if(rnd()<.22){
   const q=rnd();
   g.fillStyle=q<.35?'#b6cfe8':q<.78?'#ffca87':'#ffeacc';
   g.fillRect(x+2,y+4,16,16+rnd()*3);
   g.fillStyle='#33294684';g.fillRect(x+7,y,1.3,25);
   if(rnd()>.36)g.fillRect(x+2,y+3,17,7);
  }else{
   g.fillStyle='#263042';g.fillRect(x,y+7,20,3);
  }
 }
 const win=new T.CanvasTexture(map as any);
 win.wrapS=win.wrapT=T.RepeatWrapping;win.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshStandardMaterial({map:win,roughness:.46,emissiveMap:win,emissive:0xffffff,emissiveIntensity:.64,vertexColors:true,side:T.DoubleSide});
 const pos:number[]=[],uv:number[]=[],col:number[]=[];
 const pane=(x:number,z:number,x1:number,z1:number,h:number,tint:number)=>{
   const u=rnd(),v=rnd(),du=Math.hypot(x1-x,z1-z)/38,dv=h/69;
   const c=new T.Color(tint);
   for(const i of [0,1,2,2,3,0]){
    const high=i>1,right=i===1||i===2;
    pos.push(right?x1:x,high?h:-.15,right?z1:z);
    uv.push(u+(right?du:0),v+(high?dv:0));col.push(c.r,c.g,c.b);
   }
 };
 function tower(x:number,z:number,w:number,h:number,t:number){
  const u=w*.5,v=t*.5,tint=[0xc9dcef,0xebe4d1,0x92a1b8,0xb4c4df][Math.floor(rnd()*4)];
  pane(x-u,z-v,x+u,z-v,h,tint);pane(x+u,z-v,x+u,z+v,h,tint);
  pane(x+u,z+v,x-u,z+v,h,tint);pane(x-u,z+v,x-u,z-v,h,tint);
  d.box(x,h,z,w+.3,.27,t+.3,0x96908d);
  d.box(x-.4,h+.48,z-.52,w*.65,.84,t*.58,0x685f5a);
  if(h>19){
   const k=2+5*rnd();
   d.box(x,h+k/2,z,.135,k,.135,0x838993);
   d.glow(x,h+k,z,1.33,0xff6c59);
   d.box(x,h-.3,z-v-.08,w,.08,.095,0xd6bd92,'warm');
  }
 }
 for(let j=0;j<4;j++){
  for(let x=-111;x<238+extension;x+=15+rnd()*9){
   const z=123+j*27+rnd()*7;
   const h=(j===0?5:8+j*2)+rnd()*(j<2?7:11)+Math.pow(rnd(),4)*(j>1?29:7);
   tower(x,z,10+6*rnd(),h,10+4*rnd());
  }
 }
 for(let j=0;j<5;j++)for(const side of [-1,1]){
  for(let i=0;i<3;i++){
   const x=side*(72+21*i)+(side===1?extension:0);
   tower(x,39+j*16,10+rnd()*5,5+8*rnd(),11);
  }
 }
 d.box(26,-.042,101,275+extension,.096,11,0x373c41);
 d.box(26,.08,101,275+extension,.16,.9,0x8a8276);
 for(let j=0;j<49;j++){
  const x=-99+j*5.35;
  for(const s of [-1,1])d.box(x,.011,101+s*2.82,2.05,.012,.08,0xdccab2);
  if(j%2===0){
   d.cyl(x,2.83,101,.063,5.66,0x615750,'metal');
   d.box(x,5.69,101,.23,.12,2.25,0x665f5c,'metal');
   for(const s of [1,-1]){
    d.glow(x,5.6,101+s,1.66,0xffce83);
    d.pool(x,.022,101+2.7*s,11,8,0xf5ac59,.65,true);
   }
  }
 }
 const walls=new T.BufferGeometry();
 walls.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 walls.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 walls.setAttribute('color',new T.Float32BufferAttribute(col,3));
 walls.computeVertexNormals();
 d.root.add(new T.Mesh(walls,mat));
 return (dark:boolean)=>{mat.emissiveIntensity=dark?.69:.075};
}
