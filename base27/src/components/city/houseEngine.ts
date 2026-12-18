import * as T from "three";
import { kit, palette } from "./architecture";
import { detailing } from "./finishes4";
import { addHeritageGateway } from "./districtGateways";
import { createBrandDirectories, type DirectoryBrand } from "./brandDirectories";
import { oldTown } from "./streets3";
import { buildShop } from "./facades3";
import { makeSign } from "./signage5";
import { plots } from "./road3";
import { frontage } from "./lens3";
import { createCoast } from "./coast4";
import { addVilla, panel, plaque } from "./houseArchitecture";
import { houseCamera, HOUSE_X, HOUSE_Z, ROOM_STOPS, roomLabels, smooth, CLASSIC_X, type Destination, type HouseRoom } from "./houseRoute";
import { weatherSurfaces } from "./weatherSurfaces";
import { textureLoader } from "./textureLoader";
import { loadLighting } from "./pmremLighting";
import type { WeatherState } from "./seasonalWeather";
import plans from "./streetMaps.json";
import { warmHouseAssets, cancelHouseAssets } from "./startupAssets";

export type HouseFrame={s:number;destination:Destination;w:number;h:number;dpr:number;night:boolean;weather:WeatherState;lightning:number;reduced:boolean};
export type HouseTarget="house-sign"|"city-sign"|"classic-sign"|"house-building"|"city-building"|"classic-building"|HouseRoom;
export type HouseReply={initialized?:boolean;wake?:boolean;error?:string;ready?:boolean;pose?:ReturnType<typeof houseCamera>;targets?:Partial<Record<HouseTarget,number[]>>;sheltered?:boolean;weather?:WeatherState;stats?:{calls:number;triangles:number;textures:number;geometries:number;pixels:number};time?:number};
const targetRooms = Object.keys(ROOM_STOPS) as HouseRoom[];
const screenCorners=(box:T.Box3)=> {
  const points:T.Vector3[]=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push(new T.Vector3(x,y,z));
  return points;
};
export function createHouse(canvas:HTMLCanvasElement|OffscreenCanvas,brands:DirectoryBrand[],wake:()=>void){
  const start=performance.now();
  warmHouseAssets();
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(56,1,.07,420);
  const {sky,env}=createCoast(scene,false);
  camera.layers.enable(1);
  const outside=new T.Group(),inside=new T.Group();scene.add(outside,inside);
  const sun=new T.DirectionalLight(0xffe4ba,2.65),fill=new T.HemisphereLight(0xe4efff,0xe5be96,1.45);
  sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.033;sun.shadow.bias=-.00015;
  Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:.5,far:145});sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun,sun.target,fill);
  const lights=[new T.PointLight(0xffcb8d,0,24,1.4),new T.PointLight(0xffd49a,0,19,1.4),new T.PointLight(0xffd49a,0,19,1.4),new T.PointLight(0xffb979,0,20,1.4),new T.PointLight(0xffc181,0,20,1.4),new T.PointLight(0xffce8b,0,18,1.4)];
  lights[0].position.set(HOUSE_X,5.0,13+HOUSE_Z);lights[1].position.set(HOUSE_X,6.2,-1+HOUSE_Z);lights[2].position.set(HOUSE_X,6.0,-10+HOUSE_Z);lights[3].position.set(HOUSE_X-11,5.8,13+HOUSE_Z);lights[4].position.set(HOUSE_X+11,5.8,13+HOUSE_Z);lights[5].position.set(CLASSIC_X,4.0,12);scene.add(...lights);
  let stopped=false,loaded=false,compiling=false,prepared=false,first=true,broken="",width=0,height=0,lastNight:boolean|undefined,lastS=Infinity,lastCloud=Infinity;
  const manager=new T.LoadingManager(()=>{loaded=true;wake();},undefined,url=>{broken=url;wake();});
  const controller=new AbortController();
  const loader=textureLoader(manager,undefined,false);
  const m=detailing(palette(wake,true,manager,true),env.night,wake,manager,true);
  const k=kit(outside,m);
  // The arrival has its own architectural plaza paving. Real rectangular
  // flamed stone slabs and recessed joints mirror the approved forecourt.
  const pavingMap=loader.load("/walk/house/plaza-paving.webp");pavingMap.colorSpace=T.SRGBColorSpace;pavingMap.wrapS=pavingMap.wrapT=T.RepeatWrapping;pavingMap.repeat.set(36,56);pavingMap.anisotropy=8;
  const pavingNormal=loader.load("/walk/house/plaza-normal.webp");pavingNormal.wrapS=pavingNormal.wrapT=T.RepeatWrapping;pavingNormal.repeat.copy(pavingMap.repeat);pavingNormal.anisotropy=4;
  const plazaPaving=new T.MeshStandardMaterial({map:pavingMap,normalMap:pavingNormal,normalScale:new T.Vector2(.36,.36),roughness:.54,color:0xe3c4a3});
  const plazaGround=new T.Mesh(new T.BoxGeometry(158,.19,250),plazaPaving);plazaGround.position.set(-36,-.115,58);plazaGround.receiveShadow=true;outside.add(plazaGround);
  // The arrival plaza continues to the original city gate on the right. A
  // lower foundation keeps every edge grounded, even on the portrait rail.

  k.box(-36,-.23,58,160,.24,252,0xb3a18b,m.limestone);
  for(const x of [-113,42]){k.box(x,.6,28,.55,1.2,116,0xd5bda0,m.stucco);k.box(x,1.22,28,.72,.12,116,0xe2c9a4,m.marble);}
  for(const z of [30,49,69,89])for(const x of [-103,34]){k.palm(x,z,8.4+(z%3));k.box(x,.13,z,2.45,.26,3.0,0xc1aa89,m.limestone);for(let j=0;j<4;j++)k.shrub(x,z+(j-1.5)*.49,.28,.64,j);}
  k.box(0,-.009,20,32,.019,32,0xd1c3ad,m.pavement);
  // Garden pathways and atmospheric low lamps.
  for(const x of [HOUSE_X-4,HOUSE_X+4])k.box(x,.011,23,.14,.028,17.0,0xf3debc,m.marble);
  for(const x of [-24,-18,-8,8]){k.box(x,.19,29,.25,.38,.25,0xa28a6a,m.limestone);k.box(x,.67,29,.08,.92,.08,0x57452f,m.metal);k.put(k.sphere,m.warm,0xffdca4,x,1.13,29,.125,.125,.125);}
  const lawnTex=loader.load("/walk/house/grass.webp");lawnTex.colorSpace=T.SRGBColorSpace;lawnTex.wrapS=lawnTex.wrapT=T.RepeatWrapping;lawnTex.repeat.set(9,6);
  const lawnMaterial=new T.MeshStandardMaterial({map:lawnTex,roughness:.9,color:0xc2cc9c,emissive:0x587029,emissiveIntensity:.1,emissiveMap:lawnTex});
  for(const side of [-1,1]){
    const x=HOUSE_X+side*10.8,z=34.3;
    const lawn=new T.Mesh(new T.BoxGeometry(14.1,.03,10.3),lawnMaterial);lawn.position.set(x,.004,z);lawn.receiveShadow=true;outside.add(lawn);
    for(const xx of [x-7.1,x+7.1])k.box(xx,.027,z,.14,.038,10.45,0xc8b595,m.marble);
    k.box(x,.027,z+5.2,14.22,.038,.14,0xc8b595,m.marble);
  }
  // Three planted gardens and low path lights draw the eye toward each
  // physical destination, including taller planters at the portrait edges.
  for(const side of [-1,1]){
    const x=HOUSE_X+side*27.4;
    for(const z of [44,78,101]){
      k.box(x,.12,z,4.0,.24,3.65,0xd6bea0,m.marble);k.box(x,.251,z,3.75,.02,3.40,0x3d4f2b,m.stucco);
      k.palm(x,z,7.4+(z%4));
      for(let j=0;j<9;j++){const a=j*Math.PI*2/9;k.shrub(x+Math.cos(a)*1.36,z+Math.sin(a)*1.08,.28,.68,j);}
      for(const d of [-1,1]){k.box(x+d*1.64,.34,z,.12,.65,.12,0x534330,m.metal);k.box(x+d*1.64,.69,z,.18,.15,.18,0xffd199,m.warm);k.glow(x+d*1.64,.64,z+.14,1.5,1.5);}
    }
  }
  for(const side of [-1,1]){
    const x=HOUSE_X+side*20.8;
    const foreground=new T.Mesh(new T.BoxGeometry(14,.035,64),lawnMaterial);foreground.position.set(x,.005,70);foreground.receiveShadow=true;outside.add(foreground);
    for(const zz of [50,62,74,86]){
      k.box(x-side*6.7,.095,zz,.19,.19,.93,0xd8c7a9,m.marble);
      k.box(x-side*6.7,.35,zz,.12,.55,.12,0x685340,m.metal);k.box(x-side*6.7,.67,zz,.18,.16,.18,0xffd290,m.warm);
    }
  }
  const pool=new T.MeshBasicMaterial({map:m.aura.map,color:0xf9bb75,transparent:true,opacity:.48,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  const poolGeometry=new T.PlaneGeometry(1,1);
  for(const x of [HOUSE_X-13,HOUSE_X-7,HOUSE_X+7,HOUSE_X+13,CLASSIC_X,0]){
    k.put(poolGeometry,pool,0xffe1af,x,.033,x===CLASSIC_X?15:x===0?14:21+HOUSE_Z,4.3,5.0,1,-Math.PI/2);
  }
  for(const x of [HOUSE_X-15,HOUSE_X+15])for(const z of [48,69,90])k.put(poolGeometry,pool,0xffe1af,x,.047,z,4.2,5.4,1,-Math.PI/2);
  // Baked pools of warm path light, placed at the bases of actual landscape lamps.
  for(const side of [-1,1])for(const z of [32.0,40.2,48,56]){
    const x=HOUSE_X+side*(z<43?19.0:14.0);
    k.box(x,.18,z,.18,.36,.18,0x443829,m.metal);k.box(x,.38,z,.24,.14,.24,0xffdeab,m.warm);
    k.put(poolGeometry,pool,0xffbc71,x,.041,z,5.4,6.6,1,-Math.PI/2);
  }
  for(const x of [HOUSE_X-13.2,HOUSE_X+1.65,HOUSE_X+13.2])k.put(poolGeometry,pool,0xffd098,x,.045,36.0,5.6,7.1,1,-Math.PI/2);
  const signData=[
    {id:"classic-sign" as const,x:HOUSE_X-13.2,ar:"معرض الأعمال",en:"PORTFOLIO 26",arrow:"left" as const},
    {id:"house-sign" as const,x:HOUSE_X+1.65,ar:"دار طارق",en:"TARIK’S HOUSE",arrow:"up" as const},
    {id:"city-sign" as const,x:HOUSE_X+13.2,ar:"المدينة 27",en:"CITY 27 · 3D",arrow:"right" as const}];
  const targets:Partial<Record<HouseTarget,T.Box3>>={};
  for(const item of signData){
    const z=item.id==="house-sign"?34.4:32.0,face=panel(outside,k,m,item.x,1.26,z,4.8,1.65,plaque(item.ar,item.en,item.arrow));
    for(const sign of [-1,1]){k.box(item.x+sign*2.27,.66,z,.12,1.32,.14,0x354140,m.metal);k.box(item.x+sign*2.27,.12,z,.34,.24,.34,0xb6a28b,m.limestone);}
    targets[item.id]=new T.Box3(new T.Vector3(item.x-2.5,.1,z-.06),new T.Vector3(item.x+2.5,2.12,z+.15));
    face.name=item.id;
  }
  // Precisely the approved Al-Balad gateway and directory, with its nearby
  // traditional buildings. City-specific stores are prepared independently.
  const gateway=new T.Group();gateway.position.set(0,0,7);gateway.name="Al Balad entrance";outside.add(gateway);
  addHeritageGateway(gateway,m);
  createBrandDirectories(manager,brands,wake).mount(gateway,"al-balad",0,6.73,1.04,7.65,1.27);
  const heritage=new T.Group();outside.add(heritage);const old=kit(heritage,m);oldTown(heritage,old,m,true);old.finish();
  // Use the existing first five storefront models in the distant street so
  // looking through the city gate matches the approved city's first view.
  // Only the reduced, per-address atlas is used in this forecourt renderer.
  const shopLoader=textureLoader(manager,undefined,false);
  const roomAtlas=shopLoader.load("/walk/house/arrival-rooms.webp");roomAtlas.colorSpace=T.SRGBColorSpace;roomAtlas.anisotropy=4;
  const marksAtlas=shopLoader.load("/walk/house/arrival-marks.webp");marksAtlas.premultiplyAlpha=true;marksAtlas.anisotropy=4;
  const previewShops:T.Group[]=[];
  function tile(base:T.Texture,rect:number[]){
    const region={value:new T.Vector4(...rect as [number,number,number,number])};
    return {base,bind(mat:T.MeshBasicMaterial|T.MeshStandardMaterial){
      const hook=mat.onBeforeCompile,key=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>key+"-arrival";
      mat.onBeforeCompile=(shader,renderer)=>{hook.call(mat,shader,renderer);shader.uniforms.uHouseRegion=region;
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_pars_fragment>",`#include <map_pars_fragment>
          uniform vec4 uHouseRegion;
          vec4 detailSample(vec2 uv,float bias){return texture2D(map,uHouseRegion.xy+uv*uHouseRegion.zw,bias);}`);
      };
    },select(next:number[]){region.value.fromArray(next);}};
  }
  for(const plot of plots.filter(p=>p.slug&&p.at<94)){
    const slug=plot.slug!,stock=plans.bays[slug as keyof typeof plans.bays],site=frontage(plot.at,plot.side);
    const shop=buildShop(plot,m,roomAtlas,env.night,roomAtlas,shopLoader);
    const room=shop.group.getObjectByName("recess:"+slug) as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
    tile(roomAtlas,stock.room).bind(room.material);
    const side=tile(roomAtlas,stock.day);side.bind(shop.bayMat);
    const face=tile(marksAtlas,stock.rect);
    // The full city still uses the original baked raised lettering. This
    // distant preview uses the same original visible mark plane and shading.
    makeSign(shop,{slug},env.night,face as Parameters<typeof makeSign>[3],stock);
    shop.group.position.set(site.x,0,site.z);shop.group.rotation.y=site.rotation;outside.add(shop.group);previewShops.push(shop.group);
  }
  // A dedicated classic gallery with a deep, lit bronze lattice portal.
  const gallery=new T.Group();gallery.position.set(CLASSIC_X,0,10);outside.add(gallery);const g=kit(gallery,m);
  const dark=0x49372a,gold=0xb9965d;
  g.box(-5.4,3.45,-2.1,2.7,6.9,5.4,0xe5d6bd,m.marble);g.box(5.4,3.45,-2.1,2.7,6.9,5.4,0xe5d6bd,m.marble);
  g.box(0,6.68,-2.4,9.4,1.42,5.4,dark,m.wood);g.box(0,7.43,-2.4,13.7,.24,5.63,0xe9decb,m.marble);
  g.box(0,.20,-2.3,8.35,.4,7.22,0xd3b68d,m.marble);g.box(0,.08,1.68,8.85,.16,.78,0xe5cda7,m.marble);
  const brassLattice=loader.load("/walk/house/lattice.webp");brassLattice.colorSpace=T.SRGBColorSpace;
  const lattice=new T.MeshStandardMaterial({map:brassLattice,color:0xd9b27c,metalness:.47,roughness:.41,emissive:0xaf7031,emissiveIntensity:.20});
  g.box(0,6.08,.31,8.85,1.18,.27,0xffffff,lattice);
  for(const side of [-1,1]){
    g.box(side*3.98,3.32,.32,1.10,5.52,.25,0xffffff,lattice);g.box(side*3.37,3.24,.34,.15,5.75,.41,gold,m.metal);
    for(const z of [-.45,-2.2,-4.0])g.box(side*3.56,3.11,z,.24,5.6,.18,gold,m.metal);
    g.box(side*3.6,3.1,-2.76,.22,5.6,4.88,0x9a7b56,m.wood);
    g.box(side*5.33,2.31,.79,.24,1.25,.24,0xffc981,m.warm);g.glow(side*5.33,2.32,.92,1.2,2.0);
    g.shrub(side*6.0,1.55,.05,.84,side);
  }
  for(const z of [-.2,-1.9,-3.6]){g.box(0,5.65,z,7.25,.12,.12,0xffdda1,m.warm);}
  g.box(0,3.08,-5.15,7.35,5.38,.27,0x8c765d,m.stucco);
  const picture=loader.load("/walk/house/identity.webp");picture.colorSpace=T.SRGBColorSpace;
  for(const x of [-2.25,0,2.25]){g.box(x,2.85,-4.94,1.55,1.90,.12,gold,m.metal);const art=new T.Mesh(new T.PlaneGeometry(1.37,1.72),new T.MeshBasicMaterial({map:picture,toneMapped:false}));art.position.set(x,2.85,-4.85);gallery.add(art);}
  g.finish();targets["classic-building"]=new T.Box3(new T.Vector3(CLASSIC_X-6.7,0,9.52),new T.Vector3(CLASSIC_X+6.7,7.56,10.9));
  const villa=addVilla(outside,inside,m,loader);
  targets["house-building"]=new T.Box3(new T.Vector3(HOUSE_X-16.4,1,9.7+HOUSE_Z),new T.Vector3(HOUSE_X+16.4,9.8,11.9+HOUSE_Z));
  targets["city-building"]=new T.Box3(new T.Vector3(-6.3,0,6.18),new T.Vector3(6.3,9.2,8.05));
  const roomKit=kit(inside,m);
  for(const room of targetRooms){
    const left=room==="about"||room==="process",px=HOUSE_X+(left?-1:1)*11.85,zz=HOUSE_Z+(room==="about"?2.1:room==="services"?-2.5:room==="process"?-7.3:-12);
    const yaw=left?Math.PI/2:-Math.PI/2;
    const label=roomLabels[room];
    panel(inside,roomKit,m,px,3.47,zz,3.25,1.12,plaque(label[0],label[1]),yaw);
    for(const edge of [-1,1]){
      roomKit.box(px,2.05,zz+edge*1.46,.12,1.55,.10,0x8b6945,m.metal);
      roomKit.box(px,1.31,zz+edge*1.46,.44,.08,.24,0x78614a,m.metal);
    }
    targets[room]=new T.Box3(new T.Vector3(px-.12,2.90,zz-1.65),new T.Vector3(px+.12,4.04,zz+1.65));
  }
  roomKit.finish();k.finish();
  const surfaces=weatherSurfaces();
  // Do not let rain darken the interior's wood, floors and upholstery. Copy
  // material state while sharing the decoded physical maps with the outside.
  const interiorMats=new Map<T.Material,T.Material>();inside.traverse(o=>{
    if(!(o instanceof T.Mesh)||Array.isArray(o.material))return;
    const mat=o.material as T.Material;if(!interiorMats.has(mat)){const copy=mat.clone();copy.onBeforeCompile=mat.onBeforeCompile;copy.customProgramCacheKey=mat.customProgramCacheKey;interiorMats.set(mat,copy);}o.material=interiorMats.get(mat)!;
  });
  surfaces.cover(outside,new Set<T.Material>([m.rawshan,m.curtain,m.linen,m.glass,m.blossom,villa.window]));
  void loadLighting(manager,plans.sky,controller.signal,texture=>{scene.environment=texture;wake();});
  const corners=Object.fromEntries(Object.entries(targets).map(([id,box])=>[id,screenCorners(box)])) as Record<HouseTarget,T.Vector3[]>;
  const gl=renderer.getContext() as WebGL2RenderingContext;
  let fence:WebGLSync|null=null;
  let held:{frame:HouseFrame;reply:HouseReply}|undefined;
  let retry=0;
  function readyFrame(frame:HouseFrame):HouseReply|undefined {
    if(!held)return;
    if(fence){const signal=gl.clientWaitSync(fence,0,0);if(signal===gl.TIMEOUT_EXPIRED){wake();return {};}gl.deleteSync(fence);fence=null;if(signal===gl.WAIT_FAILED)throw Error("House GPU did not complete the first frame");}
    const result=held;held=undefined;
    if(result.frame.s===frame.s&&result.frame.night===frame.night&&result.frame.w===frame.w&&result.frame.h===frame.h&&result.frame.destination===frame.destination){first=false;result.reply.time=performance.now()-start;return result.reply;}
  }
  function render(frame:HouseFrame):HouseReply {
    if(stopped||!frame.w||!frame.h)return {};
    const prior=readyFrame(frame);if(prior)return prior;
    if(broken)throw Error("House asset unavailable: "+broken);
    const {s,destination,w,h,night,weather,lightning}=frame;
    const cityJourney=destination==="city",houseJourney=destination==="house";
    const sheltered=houseJourney&&s>=36.75;
    const pose=houseCamera(s,w,h,destination);
    if(width!==w||height!==h){width=w;height=h;const pixel=Math.min(frame.dpr||1,2.5,Math.sqrt((w<h?1.45e6:2.6e6)/(w*h)));renderer.setDrawingBufferSize(w,h,pixel);camera.aspect=w/h;camera.fov=2*Math.atan(h/(2*pose.focal))*180/Math.PI;camera.updateProjectionMatrix();}
    camera.position.set(pose.x,pose.eye,pose.z);camera.rotation.set(pose.pitch,-pose.yaw,0,"YXZ");camera.updateMatrixWorld();sky.position.copy(camera.position);
    env.night.value=night?1:0;env.time.value=frame.reduced?0:performance.now()/1000;env.clouds.value=weather.clouds;env.rain.value=weather.rain;env.flash.value=sheltered?0:lightning;
    env.sun.value.set(...weather.sun).normalize();env.moon.value.set(...weather.moon).normalize();env.moonPhase.value=weather.moonPhase;
    surfaces.update(weather);
    const cloud=weather.clouds,flash=sheltered?0:lightning;
    renderer.toneMappingExposure=night?1.13:1.05;
    fill.color.setHex(night?0xd1c4ae:0xe5f0fc);fill.intensity=(sheltered?.56:night?.86:1.10)*(1-cloud*.18)+flash*.20;
    sun.color.setHex(night?0xf2ca9d:0xffe1b7);sun.intensity=(sheltered?.10:night?.64:2.65)*(1-cloud*.78)+flash*.45;
    scene.environmentIntensity=night?.62:.73;
    lights[0].intensity=night?54:6;lights[1].intensity=night?50:31;lights[2].intensity=night?50:32;lights[3].intensity=night?67:5;lights[4].intensity=night?67:5;lights[5].intensity=night?75:22;
    m.aura.opacity=night?.66:.14;pool.opacity=night?.88:.055;villa.window.emissiveIntensity=night?.84:.18;
    if(lastNight!==night||Math.abs(lastS-s)>4||Math.abs(lastCloud-cloud)>.1){
      sun.target.position.set(pose.x,2,pose.z-9);sun.position.copy(sun.target.position).add(new T.Vector3(...(night?weather.moon:weather.sun)).normalize().multiplyScalar(64));renderer.shadowMap.needsUpdate=true;lastS=s;lastNight=night;lastCloud=cloud;
    }
    // The two wings remain behind the real doorway until the camera reaches it.
    // Shared interior geometry stays loaded while invisible; the city is not.
    // Doors open while approaching, and close naturally on the return rail.
    const door=smooth((s-24)/13);
    villa.doorWings.forEach(({hinge,leaf})=>{hinge.rotation.y=-leaf*1.48*(houseJourney?door:0);});
    inside.visible=houseJourney&&s>18;
    for(const group of previewShops)group.visible=cityJourney||s<15;
    if(!loaded)return {};
    if(!prepared){
      if(!compiling){compiling=true;inside.visible=true;scene.updateMatrixWorld(true);
        const finish=()=>{if(stopped)return;clearTimeout(retry);prepared=true;wake();};
        retry=self.setTimeout(()=>{if(!prepared){broken="Shader preparation timed out";wake();}},6500) as unknown as number;
        if(renderer.extensions.has("KHR_parallel_shader_compile"))void renderer.compileAsync(scene,camera).then(finish,()=>{broken="Shader compilation failed";wake();});else finish();
      }
      return {};
    }
    renderer.render(scene,camera);
    const screen:HouseReply["targets"]={};
    for(const [id,points] of Object.entries(corners) as [HouseTarget,T.Vector3[]][]){
      const room=targetRooms.includes(id as HouseRoom);
      if(room?(!houseJourney||Math.abs(s-ROOM_STOPS[id as HouseRoom])>6):!houseJourney||s>.7)continue;
      let l=w,t=h,r=0,b=0,valid=true;
      for(const p of points){const v=p.clone().project(camera);if(v.z>1||v.z< -1){valid=false;break;}const x=(v.x+1)*w/2,y=(1-v.y)*h/2;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
      l=Math.max(0,l);t=Math.max(0,t);r=Math.min(w,r);b=Math.min(h,b);
      if(valid&&r-l>10&&b-t>6){
        const bw=Math.max(44,r-l),bh=Math.max(44,b-t);
        screen[id]=[Math.max(0,Math.min(w-bw,(l+r-bw)*.5)),Math.max(0,Math.min(h-bh,(t+b-bh)*.5)),bw,bh];
      }
    }
    const {memory,render:info}=renderer.info;
    const response:HouseReply={ready:true,pose,targets:screen,sheltered,weather,stats:{calls:info.calls,triangles:info.triangles,textures:memory.textures,geometries:memory.geometries,pixels:renderer.domElement.width*renderer.domElement.height}};
    if(first){
      // Safari can present a cleared transferred canvas before its GPU has
      // consumed the first commands. Report readiness only after a real GPU
      // fence, and paint again once after presentation to avoid a blank frame.
      if(typeof gl.fenceSync==="function"){
        fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
        if(fence){gl.flush();held={frame:{...frame},reply:response};wake();return {};}
      }
      first=false;response.time=performance.now()-start;
    }
    return response;
  }
  function destroy(){
    stopped=true;clearTimeout(retry);if(fence)gl.deleteSync(fence);fence=null;held=undefined;controller.abort();manager.abort();cancelHouseAssets();surfaces.dispose();sun.shadow.dispose();
    const resources=new Set<{dispose:()=>void}>();if(scene.environment)resources.add(scene.environment);
    scene.traverse(o=>{if(!(o instanceof T.Mesh))return;resources.add(o.geometry);if(o instanceof T.InstancedMesh)resources.add(o);for(const mat of Array.isArray(o.material)?o.material:[o.material]){resources.add(mat);for(const val of Object.values(mat))if(val instanceof T.Texture)resources.add(val);}});
    resources.forEach(resource=>resource.dispose());renderer.dispose();renderer.forceContextLoss();
  }
  return {render,destroy};
}
