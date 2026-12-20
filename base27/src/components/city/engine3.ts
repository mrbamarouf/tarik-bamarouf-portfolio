import {canvasResidency} from "./memoryResidency";
import spatial from "./spatial.json";
import {envelope,resourceScope,streamQueue,programSet} from "./sectorStream";
import {addPublicRealm} from "./masterPublicRealm";
import {instanceVisibility} from "./instanceVisibility";
import {streetKiosk} from "./streetKiosk";
import * as T from "three";
import { decodeRelief } from "./decodeRelief";
import {startupAsset,cancelStartupAssets,warmStartupAssets} from "./startupAssets";
import { retryTexture, textureLoader, textureUpgrades } from "./textureLoader";
import { START, END } from "./road3";
import {createBrandDirectories,type DirectoryBrand} from "./brandDirectories";
import { loadLighting } from "./pmremLighting";
import { cullStaticBatches } from "./staticCulling";
import { createCoast } from "./coast4";
import { weatherSurfaces } from "./weatherSurfaces";
import type { WeatherState } from "./seasonalWeather";
import { detailing } from "./finishes4";
import { polish } from "./reflection4";
import { palette } from "./architecture";
import { streetStages } from "./streets3";
import { addFinaleLandmark } from "./finaleLandmark";
import { buildShop } from "./facades3";
import { makeSign } from "./signage5";
import { roomUrl } from "./exposures5";
import { frontage } from "./lens3";
import { frameStorefronts, measureStorefront, type CameraPose, screenBounds } from "./framing";
import { measureLandmarks, frameLandmarks } from "./landmarkFraming";
import plans from "./streetMaps.json";
import { residency } from "./streetDetail";
import type { Tenant, camera } from "./route";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

// Only send the rendering data across the worker boundary. The full project
// entries include gallery metadata and the rest of the page's UI content.
export type WalkSite = Omit<Tenant, "entry"> & {
  entry: Pick<Tenant["entry"], "slug" | "order">;
};
import {gateX,gateExit,type HousePose} from './houseRoute';
export type WalkFrame = {
  generation?:number; retry?:boolean; atGate?:boolean;
  serial?:number;
  portal?:HousePose;
  p: ReturnType<typeof camera>;
  w: number;
  h: number;
  night: boolean;
  dpr: number;
  reduced: boolean;
  weather: WeatherState;
  lightning: number;
};
type DoorPlacement = { index: number; box: string; plaque: string; tin?: string };
type Timings = Record<string, { at: number; duration: number }>;
type RenderStats = { refinedTextures?: number; geometries:number; textures:number; programs:number; calls:number; triangles:number; pixels:number };
type PaintedView = { weather?: WeatherState; stats?: RenderStats; doors: DoorPlacement[]; timings?: Timings; pose: CameraPose; framing?: {slug:string;bounds?:ReturnType<typeof screenBounds>} };
export type WalkResult = PaintedView & { ready: true; held?:boolean; unavailable?:boolean };
export type WalkReply = Partial<WalkResult> & { serial?:number; generation?:number; context?: "lost" | "restored"; phase?: "link" | "reflection" | "draw" | "submitted"; progress?: boolean; wake?: boolean; initialized?: boolean; error?: string };

export function createWalk(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  sites: WalkSite[],
  touch: boolean,
  dirty: () => void,
  brands: DirectoryBrand[],
  initialDistance = START,
  progress?:()=>void,
  milestone?:(phase:NonNullable<WalkReply["phase"]>)=>void,
) {
  let start = performance.now(),epoch=0;
  const timings: Timings = {};
  const interval = (at: number) => ({
    at: performance.timeOrigin + at,
    duration: performance.now() - at,
  });
  let lastStatsAt=-Infinity;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !touch,
    alpha: false,
    powerPreference: "high-performance",
  });
  timings.webgl = interval(start);
  if(initialDistance===START)warmStartupAssets();
  // Pressure limits speculative work, never camera resolution.
  const parallelShaders = renderer.extensions.has("KHR_parallel_shader_compile");
  const mainThread = typeof document !== "undefined";
  const limited =
    renderer.capabilities.maxTextureSize < 8192 ||
    navigator.hardwareConcurrency <= 4 ||
    (mainThread && touch);
  const surfaceWeather = weatherSurfaces();
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(56, 1, 0.075, 520);
  lens.layers.enable(1);
  const { sky, env } = createCoast(scene);
  // A fresh street needs its shared finishes and HDR lighting before reveal.
  // Streaming other blocks later must never put the curtain back.
  let stopped=false;
  function wake(){ if(!stopped)dirty(); }
  const environment=resourceScope(wake), segment=resourceScope(wake);
  const zones=spatial.regions.map(()=>resourceScope(wake));
  const distant=resourceScope(wake),optional=resourceScope(wake);
  const finishes=environment.manager;
  const opening=initialDistance===START;
  const refinements=opening?textureUpgrades(finishes,wake,optional.manager):undefined;
  const transfers=streamQueue(), builds=streamQueue();
  const signage=resourceScope(wake),airport=resourceScope(wake),ending=resourceScope(wake),beverage=resourceScope(wake);
  const regionalLoader=(at:number,begin:number,scope=distant)=>textureLoader(scope.manager,load=>transfers.add(begin,at+36,load),false);
  const m = detailing(
    palette(() => wake(), true, finishes),
    env.night,
    () => wake(),
    finishes,
  );

  const directories=createBrandDirectories(segment.manager,brands,wake,regionalLoader(695,45,signage));
  const controller = new AbortController();
  const metalPages=new Map<string,{data:ReturnType<typeof decodeRelief>,offset:number}>();
  const installed=new Map<number,ReturnType<typeof buildStore>>();
  const ranges=spatial.regions.map((region,index)=>{
    const spans=region.slugs.flatMap(slug=>sites.some(s=>s.entry.slug===slug)?[envelope(slug)]:[]);
    return {begin:Math.min(...spans.map(p=>p.begin)),end:Math.max(...spans.map(p=>p.end)),scope:zones[index]};
  });
  async function metal(part:{url:string;slugs:string[]}, manager:T.LoadingManager, subset?:string[]){
    const {url,slugs}=part;
    manager.itemStart(url);
    let length=0;
    const bays=slugs.map(slug=>{
      const {count}=plans.bays[slug as keyof typeof plans.bays],offset=length;
      length+=count*20;
      return {count,offset};
    });
    try{
      const packed=await startupAsset(url, async response=>{
        const bytes=gunzipSync(new Uint8Array(await response.arrayBuffer()));
        if(bytes.length!==length)throw Error("Incomplete relief");
        return bytes;
      },controller.signal);
      if(stopped)return;
      const data=decodeRelief(packed,bays);
      slugs.forEach((slug,i)=>{
        if(subset && !subset.includes(slug))return;
        const offset=bays[i].offset;
        metalPages.set(slug,{data,offset});
        const store=installed.get(sites.findIndex(p=>p.entry.slug===slug));
        if(!store)return;
        store.relief(data,offset);
        store.shop.group.updateMatrixWorld(true);
      });
    }catch{
      if(!stopped && url!==plans.metal)await metal({url:plans.metal,slugs:Object.keys(plans.bays)},manager,slugs);
      else if(!stopped)manager.itemError(url);
    }finally{manager.itemEnd(url)}
  }
  let shaderDeadline=0;
  void loadLighting(finishes,plans.sky,controller.signal,tex=>{scene.environment=tex;wake()});
  const cache=residency(renderer,finishes,limited||touch,wake,(slugs)=>{
    const index=spatial.regions.findIndex(r=>r.slugs[0]===slugs[0]);
    const {begin,end,scope}=ranges[index];
    return textureLoader(scope.manager,load=>transfers.add(begin,end,load),false);
  });
  for(const [i,part] of spatial.regions.entries()){
    const {begin,end,scope}=ranges[i];
    transfers.add(begin,end,()=>void metal(part,scope.manager));
  }
  let missingFinish:string|undefined;
  const street = new T.Group();
  scene.add(street);
  const streetWork=streetStages(street,m);
  let streetReady=false;
  const updateQuarters=createQuarters(scene,surfaceWeather,directories);
  const updateKiosk=streetKiosk(scene,m.limestone);
  let updateFinale:ReturnType<typeof addFinaleLandmark>|undefined;
  const weatherExclusions = new Set<T.Material>([m.signage,m.mirror,m.curtain,m.rawshan,m.linen,m.glass,m.blossom]);

  const stone = polish(renderer, scene, m.pavement, limited || touch);
  const fog = new T.FogExp2(0xc5d7eb, 0.0066);
  scene.fog = fog;
  const sun = new T.DirectionalLight(0xffedce, 2.3);
  const ambient = new T.HemisphereLight(0xe0f3ff, 0xf5c399, 1.14);
  const lamps = Array.from({ length: 3 }, () => new T.PointLight(0xffdfb8, 0, 11, 2));
  scene.add(ambient, sun, sun.target, ...lamps);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  sun.castShadow = renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.shadow.mapSize.setScalar(limited ? 1024 : touch ? 1280 : 1792);
  sun.shadow.radius = 1.45;
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
    near: 0.5,
    far: 126,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.033;
  sun.shadow.bias = -0.00015;

  let shadowAt = Infinity,
    prevLight: boolean | undefined;
  function buildStore(plot:WalkSite,index:number){
    const { entry, at, side } = plot;
    const pos = frontage(at, side);
    const maps = cache.address(entry.slug, entry.order, roomUrl(entry), at);
    const shop = buildShop(plot, m, maps.recess.base, env.night, maps.side.base, regionalLoader(at,envelope(entry.slug).begin,entry.slug==="sip"?beverage:distant));
    const room = shop.group.getObjectByName("recess:" + entry.slug) as T.Mesh<
      T.BufferGeometry,
      T.MeshBasicMaterial
    >;
    maps.recess.bind(room.material);
    maps.side.bind(shop.bayMat);
    shop.group.position.set(pos.x, 0, pos.z);
    shop.group.rotation.y = pos.rotation;
    scene.add(shop.group);
    // The exterior uses the same weather field, with a sheltered storefront recess.
    surfaceWeather.cover(shop.group,weatherExclusions,"shop");
    const { sign, relief } = makeSign(shop, entry, env.night, maps.front, maps.stock);
    shop.group.updateMatrixWorld(true);
    const spill = new T.Vector3(0, 3.54, 2.19).applyMatrix4(shop.group.matrixWorld);
    const frame = measureStorefront(shop.group, at, entry.slug, plot.zone === "towers");
    const metal=metalPages.get(entry.slug);
    if(metal)relief(metal.data,metal.offset);
    return { index, at, shop, sign, maps, relief, spill, frame };
  }
  const stores:ReturnType<typeof buildStore>[]=[];
  const frames:ReturnType<typeof measureStorefront>[]=[];
  let landmarks:ReturnType<typeof measureLandmarks>=[];
  let register:((root:T.Group)=>void)|undefined;
  const programs:T.Object3D[]=[];
  function attach(root:T.Group){
    root.updateMatrixWorld(true);
    if(register){register(root);programs.push(root);}else indexTextures(root);
    shadowAt=Infinity;
  }
  sites.forEach((plot,index)=>{
    const bounds=envelope(plot.entry.slug);
    // Keep the original visibility limits as a safety envelope for aspect
    // ratios outside the surveyed set and long shadow/reflection sightlines.
    const begin=Math.min(bounds.begin,plot.at-(plot.at>=240?185:104));
    builds.add(begin,bounds.end,()=>{
      const store=buildStore(plot,index);
      installed.set(index,store);stores.push(store);
      stores.sort((a,b)=>a.index-b.index);
      frames.push(store.frame);
      frames.sort((a,b)=>a.at-b.at);
      attach(store.shop.group);
    });
  });
  builds.add(42,435,()=>{
    const n=scene.children.length;
    updateQuarters.buildPort();
    for(const child of scene.children.slice(n))if(child instanceof T.Group)attach(child);
  });
  builds.add(48,550,()=>{
    const n=scene.children.length;
    updateQuarters.buildGardens();
    for(const child of scene.children.slice(n))if(child instanceof T.Group)attach(child);
  });
  builds.add(145,545,()=>attach(updateQuarters.buildBowl()));
  builds.add(212,END,()=>{
    const east=new T.Group();
    addPublicRealm(east,m,regionalLoader(615,310,airport));street.add(east);
    surfaceWeather.cover(east,weatherExclusions);
    attach(east);landmarks=measureLandmarks(scene);
  });
  builds.add(292,END,()=>{
    const wall=new T.Group();
    updateFinale=addFinaleLandmark(wall,m,regionalLoader(END+8,300,ending));
    street.add(wall);surfaceWeather.cover(wall,weatherExclusions);attach(wall);
  });

  renderer.info.autoReset=false;
  let compiling = false,
    prepared = false;
  let lastFrame = 0,
    previousS = NaN,
    velocity = 0,
    pressure = 0;
  // The worker reply means commands were submitted, not that the GPU
  // finished. Keep one slot for an immediate swipe during background uploads.
  // On an overloaded GPU, sample the latest scroll again on the next rAF
  // instead of queuing stale positions. clientWaitSync never waits here.
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const submitted: { sync: WebGLSync; at: number }[] = [];
  let track = typeof gl.fenceSync === "function";
  // Keep a second slot only for a GPU that has recently kept up.
  // A slow context must drain before another expensive pass is submitted.
  let allowOverlap = false;
  function canDraw(moving: boolean, now: number) {
    while (submitted.length) {
      const { sync, at } = submitted[0];
      const state = gl.clientWaitSync(sync, 0, 0);
      const age=now-at;
      if (state===gl.TIMEOUT_EXPIRED) {
        if(gl.isContextLost())return false;
        if(age>10000) throw Error(firstPaint ? "First GPU frame did not complete" : "GPU stopped completing frames");
        if(age>34) allowOverlap=false;
        return !firstPaint && moving && allowOverlap && submitted.length===1;
      }
      allowOverlap=age<=34 && state!==gl.WAIT_FAILED;
      if (state === gl.WAIT_FAILED) {
        if (gl.isContextLost()) throw Error("City graphics context lost");
        throw Error("First GPU frame did not complete");
      }
      gl.deleteSync(sync);
      submitted.shift();
    }
    return true;
  }
  let settle = 0, lastMotion = -Infinity;
  function resumeUploads(){
    if(stopped)return;
    if(performance.now()-lastMotion<100)settle=self.setTimeout(resumeUploads,115);
    else {settle=0;wake()}
  }
  timings.geometry = interval(start);
  // Initialize textures already decoded while the remaining shared assets
  // are downloading. This moves large mip uploads away from the first draw.
  const sweepCanvases = canvasResidency(scene,renderer);
  const startupTextures = new Set<T.Texture>();
  const indexTextures=(root:T.Object3D)=>root.traverse(node=>{
    const material=(node as T.Mesh).material;
    if(!material)return;
    for(const mat of Array.isArray(material)?material:[material])
      for(const value of Object.values(mat))if(value instanceof T.Texture && !(value instanceof T.CanvasTexture))startupTextures.add(value);
  });
  indexTextures(scene);
  const uploadPrepared = () => {
    const deadline = performance.now() + 2;
    let issued = 0;
    for(const texture of startupTextures){
      if(!texture.image||texture.isRenderTargetTexture)continue;
      renderer.initTexture(texture);
      startupTextures.delete(texture);
      if (++issued === 3 || performance.now() >= deadline) {
        if (startupTextures.size) wake();
        break;
      }
    }
  };
  // Readiness belongs to this GL context, never to a particular request or
  // its one-shot performance measurements. Every painted reply carries it.
  let gpuReady = false;
  let firstPaint:{result:PaintedView;frame:WalkFrame}|undefined;
  const pixels = limited ? 3100000 : touch ? 5400000 : 3840 * 2160;

  let nativeDpr=0,width = 0,
    height = 0, lastFocal = 0;
  const sunOffset = new T.Vector3(-47, 30, -23), celestial=new T.Vector3();
  const cloudAmbient=new T.Color(0xbac6d3),cloudSun=new T.Color(0xcbd4df),stormDay=new T.Color(0x78858c),stormNight=new T.Color(0x14223b);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3();
  const attempted=new Set<string>();
  let displayed:WalkFrame["p"]|undefined, wanted=initialDistance;
  let blocked=false, gateChecked=false;
  function recover(scope:ReturnType<typeof resourceScope>){
    for(const url of scope.failed){
      if(attempted.has(url))continue;
      attempted.add(url);
      if(retryTexture(scope.manager,url))continue;
      if(url===plans.sky)void loadLighting(scope.manager,plans.sky,controller.signal,tex=>{scene.environment=tex;wake()});
      else if(url===plans.metal)void metal({url,slugs:Object.keys(plans.bays)},scope.manager);
    }
  }
  function render({
    p,
    w,
    h,
    night,
    dpr: devicePixelRatio,
    reduced,
    weather,
    lightning,portal,retry,atGate,
  }: WalkFrame): WalkResult | undefined {
    if (stopped || !w || !h || gl.isContextLost()) return;
    // A speculative approach can finish before the visitor arrives.
    // Drain all submissions once at the threshold; this reply must itself
    // carry proof of completion, even on a warm context.
    if(!portal||!atGate)gateChecked=false;
    if(gpuReady && portal && ((atGate && !gateChecked)||width!==w||height!==h||prevLight!==night||nativeDpr!==devicePixelRatio))
      gpuReady=false;
    if(firstPaint){
      if(!canDraw(false,performance.now())){wake();return;}
      if(gl.isContextLost())return;
      const completed=firstPaint;firstPaint=undefined;
      const actual=completed.frame;
      if(actual.p.s===p.s && actual.w===w && actual.h===h &&
        actual.dpr===devicePixelRatio && actual.portal?.s===portal?.s &&
        actual.portal?.focal===portal?.focal && actual.lightning===lightning &&
        actual.night===night && actual.weather.kind===weather.kind &&
        Math.abs(actual.weather.wet-weather.wet)<.005) {
        gateChecked=!!portal && !!atGate;
        gpuReady=true;displayed=actual.p;
        timings.prepare=interval(start);
        if (refinements) wake();
        // The plaza can move while the street address stays at START.
        // Repaint its current transform instead of publishing the old view.
        return { ...completed.result, ready: gpuReady };
      }
    }
    const firstFrame = !gpuReady;

    const now=performance.now();
    if(!canDraw(p.s!==previousS,now)){wake();return}
    const sought=p.s;
    wanted=sought;
    if(retry){attempted.clear();refinements?.retry()}
    // Only launch transfers here. Geometry gets a separate slot after GPU
    // backpressure, and a single slice even on a cross-city directory jump.
    const more=transfers.run(sought,velocity,firstFrame,true);
    if(more)wake();
    if(scene.environment && firstFrame && !timings.environment){
      const before=performance.now();
      renderer.initTexture(scene.environment);
      timings.environment=interval(before);
    }
    if(!streetReady){
      if(!streetWork.next().done){uploadPrepared();wake();return}
      directories.addStreetDirectories(street);
      surfaceWeather.cover(street,weatherExclusions);
      sweepCanvases.index(street);indexTextures(street);
      streetReady=true;progress?.();
      wake();return;
    }
    if(builds.required(sought) && !submitted.length){
      builds.run(sought,velocity,true,false);
      progress?.();wake();
      if(firstFrame){uploadPrepared();return}
    }
    const scopes=[environment,segment];
    for(const r of ranges)if(sought>=r.begin&&sought<=r.end)scopes.push(r.scope);
    if(sought>=150)scopes.push(signage);
    if(sought>=418)scopes.push(airport);
    if(sought>=475)scopes.push(ending);
    if(sought>=106 && sought<226)scopes.push(beverage);
    for(const scope of scopes)if(scope.error)recover(scope);
    const remote=sought>=36;
    const full=(!firstFrame || remote) ?
      (refinements?.promote(remote,!submitted.length && Math.abs(sought-previousS)<.001)??true) : true;
    if(refinements?.failed && !attempted.has(plans.windows)){
      attempted.add(plans.windows);refinements.retry();wake();
    }
    const unavailable=!!((remote&&refinements?.failed)||scopes.some(scope=>scope.error));
    const pendingGeometry=builds.required(sought)||transfers.required(sought);
    const complete=!pendingGeometry&&!unavailable&&(!remote||full)&&!scopes.some(scope=>!scope.ready);
    if(!complete && firstFrame){
      if(unavailable)throw Error("Initial material unavailable");
      if(pendingGeometry)wake();
      uploadPrepared();
      return;
    }
    // Commit complete sectors only. During a missed prediction retain the
    // previous camera and its targets, with live weather and immediate reversal.
    blocked=!complete;
    if(blocked){
      if(pendingGeometry)wake();
      if(!displayed)return;
      p=displayed;
    }
    const requested=p;
    if(!timings.sharedAssets)timings.sharedAssets=interval(start);
    const storefront=frameStorefronts(p,frames,w,h);
    const landmark=frameLandmarks(storefront.pose,landmarks,w,h,p);
    const framed={pose:landmark.pose,framing:landmark.framing??storefront.framing};
    p=framed.pose;
    // Share the actual street scene with the forecourt. The two ground
    // frames coincide exactly at the threshold; no substitute city plate.
    if(portal){
      const a=p.yaw,u=portal.x-gateX,v=portal.z-gateExit;
      p={...p,x:p.x+u*Math.cos(a)-v*Math.sin(a),z:p.z+u*Math.sin(a)+v*Math.cos(a),
        yaw:a+portal.yaw,eye:portal.eye,pitch:p.pitch+portal.pitch-.095,focal:portal.focal};
    }
    if (missingFinish) throw Error("City material unavailable: "+missingFinish);
    const elapsed=now-lastFrame;
    const delta = p.s - previousS;
    const moving = Number.isFinite(delta) && delta !== 0;
    velocity =
      moving && elapsed < 110 && Math.abs(delta) < 14
        ? 0.64 * velocity + (0.36 * delta * 1000) / Math.max(8, elapsed)
        : 0;
    
    // Full native resting resolution throughout the gesture. Pressure only
    // schedules optional uploads, never changes the canvas or geometry.
    if(moving && prepared && elapsed>0 && elapsed<165)
      pressure=Math.max(0,Math.min(20,pressure+(elapsed>38?2.5:elapsed>21?1.35:-.55)));
    if(moving) {
      lastMotion=now;
      if(!settle) settle=self.setTimeout(resumeUploads,120);
    }
    lastFrame = now;
    previousS = p.s;

    if (width !== w || height !== h || nativeDpr!==devicePixelRatio) {
      nativeDpr=devicePixelRatio;
      width = w;
      height = h;

      const native = Math.min(devicePixelRatio || 1, 3);
      const dpr = Math.max(0.75, Math.min(native, Math.sqrt(pixels / (w * h))));
      renderer.setDrawingBufferSize(w,h,Math.max(dpr, touch && w*h<680000 ? 1.275 : 0.85));
    }
    if (lastFocal !== p.focal || lens.aspect !== w/h) {
      lastFocal = p.focal;
      lens.aspect = w / h;
      lens.fov = (2 * Math.atan(h / (2 * p.focal)) * 180) / Math.PI;
      lens.updateProjectionMatrix();
    }
    lens.position.set(p.x, p.eye, p.z);
    lens.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
    lens.updateMatrixWorld();
    updateKiosk(p.s,w,h,night);
    sky.position.copy(lens.position);
    env.time.value = reduced ? 0 : performance.now() / 1000;
    if (prevLight !== night) {
      prevLight = night;
      env.night.value = night ? 1 : 0;

      m.blossom.color.setHex(night ? 0xccbaba : 0xfffcf6);

      m.aura.opacity = night ? 0.69 : 0.18;
      m.contact.opacity = night ? 0.92 : 0.75;
      shadowAt = Infinity;
    }
    surfaceWeather.update(weather);
    env.clouds.value=weather.clouds;
    env.rain.value=weather.rain;
    env.flash.value=lightning;
    env.sun.value.set(...weather.sun).normalize();
    env.moon.value.set(...weather.moon).normalize();
    env.moonPhase.value=weather.moonPhase;
    const overcast=weather.clouds;
    ambient.color.setHex(night ? 0x9db8e5 : 0xe0efff).lerp(cloudAmbient,overcast*.53);
    ambient.intensity=(night ? .83 : 1.38)*(1-overcast*.17)+lightning*.15;
    sun.color.setHex(night ? 0xabbfea : 0xffe1b7).lerp(cloudSun,overcast*.78);
    sun.intensity=(night ? .59*(.65+.35*Math.sin(weather.moonPhase*Math.PI)) : 2.73)*(1-overcast*.78)+lightning*.32;
    fog.color.setHex(night ? 0x223454 : 0xbacada).lerp(night ? stormNight : stormDay,overcast*.75);
    fog.density=((night ? .0059 : .0051)+weather.rain*.012) * (1-.55*T.MathUtils.smoothstep(p.eye,20,75));
    scene.environmentIntensity=(night ? .32 : .7)*(1-overcast*.28);
    celestial.set(...(night ? weather.moon : weather.sun)).normalize().multiplyScalar(61);
    if(sunOffset.distanceToSquared(celestial)>.16){sunOffset.copy(celestial);shadowAt=Infinity;}
    updateQuarters(p.s,night,lens,prepared);
    updateFinale?.(p.s);
    cache.begin();
    for (const store of stores) store.maps.update(p.s, velocity, night, now);
    if (!prepared) {
      uploadPrepared();
      // Only the active material scopes can delay this frame.
      if (scene.environment && !compiling) {
        const current=epoch;
        compiling = true;
        // The geometry is rigid. Freeze its transforms once. Only warm
        // off-screen materials when the driver can compile in parallel.
        if(!register){
        scene.updateMatrixWorld(true);
        function freeze(group:T.Group){
          group.traverse((o) => {
            o.matrixAutoUpdate = false;
            o.matrixWorldAutoUpdate = false;
          });
        }
        const roots=[street,...stores.map(s=>s.shop.group)];
        roots.forEach(freeze);
        const addBounds=cullStaticBatches(scene,roots);
        const batches=instanceVisibility(scene,lens);
        register=root=>{freeze(root);addBounds(root);batches.index(root);sweepCanvases.index(root);indexTextures(root)};
        const previous=scene.onBeforeRender;
        scene.onBeforeRender=function(...args) {
          updateQuarters.cull(previousS,args[2],args[0].shadowMap.needsUpdate);
          previous.apply(this,args);
          batches.cull(args[0],args[2],sun);
        };
        }
        progress?.();
        milestone?.("link");
        const compileStart = performance.now();
        if (!parallelShaders) {
          prepared = true;
          wake();
          return;
        }
        shaderDeadline=self.setTimeout(()=>{
          // A late parallel-link notification is not a failed context.
          // Reuse the programs already submitted; the first fence verifies draw.
          if(current===epoch&&!prepared&&!stopped){prepared=true;progress?.();wake();}
        },5000);
        // Sequential promises: Three polls material.currentProgram, so do
        // not change targets until its first compile has finished.
        const sector=programSet(scene,true);
        void renderer.compileAsync(sector,lens,scene).then(async () => {
          if (current!==epoch || stopped || prepared) return;
          progress?.();
          const mirrorStart=performance.now();
          await stone.compile(lens,sector);
          timings.mirrorLink=interval(mirrorStart);
        }).then(
          () => {
            if(current!==epoch)return;
            self.clearTimeout(shaderDeadline);
            if(stopped)return;
            progress?.();
            timings.compile = interval(compileStart);
            prepared = true;
            wake();
          },
          () => {
            if(current!==epoch)return;
            self.clearTimeout(shaderDeadline);
            if(stopped||prepared)return;
            missingFinish = "Shader compilation failed";
            wake();
          },
        );
      }
      return;
    }
    const renderStart = performance.now();
    if(firstFrame){
      try {
        const entries=performance.getEntriesByName("city:asset-decode");
        const transfers=performance.getEntriesByName("city:asset-transfer");
        const total=(list:PerformanceEntry[])=>list.reduce((sum,e)=>sum+e.duration,0);
        if(entries.length)timings.decodeTotal={at:performance.timeOrigin+start,duration:total(entries)};
        if(transfers.length)timings.transferTotal={at:performance.timeOrigin+start,duration:total(transfers)};
        performance.clearMeasures("city:asset-decode");performance.clearMeasures("city:asset-transfer");
      } catch { /* Optional diagnostics in restricted webviews. */ }
      startupTextures.clear();
    }
    // Through the plaza gate the whole street occupies a small aperture.
    // Fetch close-up mip levels when the visitor approaches it, so the
    // background city cannot saturate the connection for either other route.
    if (!firstFrame && !portal) {
      // Network and decoding can work ahead while the camera moves.
      // Keep replacements off the critical frame when the GPU is busy.
      const slack = !portal && !moving && now-lastMotion>=100 && !submitted.length;
      refinements?.flush(!cache.pendingUpload && slack && performance.now()-renderStart<2, moving ? 1 : 2);
    }
    const doors: DoorPlacement[] = [];
    cache.flush(moving || !!portal || submitted.length>0);
    const fx = Math.sin(p.yaw),
      fz = -Math.cos(p.yaw);
    // The light stays at each entrance as the viewer passes. Fade only
    // outside its useful range and reuse a fixed set of scene lights.
    let lampIndex = 0;
    for (const { at, spill } of stores) {
      const gap = Math.abs(at - p.s);
      if (gap >= 15 || lampIndex === lamps.length) continue;
      const lamp = lamps[lampIndex++];
      lamp.position.copy(spill);
      lamp.intensity = (night ? 22 : 4.2) * (1 - T.MathUtils.smoothstep(gap, 10, 15));
    }
    for (; lampIndex < lamps.length; lampIndex++) lamps[lampIndex].intensity = 0;
    if (Math.abs(shadowAt-p.s) > (moving && pressure>4 ? 10 : 7)) {
      shadowAt = p.s;
      sun.target.position.set(p.x + fx * 8, 2, p.z + fz * 8);
      sun.position.copy(sun.target.position).add(sunOffset);
      renderer.shadowMap.needsUpdate = true;
    }
    for (const { index, at, shop, sign } of stores) {
      const gap = at - p.s;
      const visible=gap > (at >= 505 ? -21 : -12) && gap < (at >= 240 ? 185 : 104);
      if(shop.group.visible!==visible)renderer.shadowMap.needsUpdate=true;
      shop.group.visible=visible;

      if (gap < 1 || gap > 26 || p.s < -0.5) {
        continue;
      }
      const pos = shop.anchor;
      a.copy(pos).applyMatrix4(shop.group.matrixWorld).project(lens);
      if (a.z < 0 || a.z > 1 || Math.abs(a.x) > 1.05 || Math.abs(a.y) > 1) {
        continue;
      }
      b.set(-3.7, 2.3, pos.z).applyMatrix4(shop.group.matrixWorld).project(lens);
      c.set(3.7, 2.3, pos.z).applyMatrix4(shop.group.matrixWorld).project(lens);
      d.set(0, 0.07, pos.z).applyMatrix4(shop.group.matrixWorld).project(lens);
      const x = (a.x + 1) * w * 0.5,
        y = (1 - a.y) * h * 0.5;
      const scale = ((d.y - a.y) * h * -0.5) / pos.y;
      if (scale <= 0) {
        continue;
      }
      const bw = Math.max(46, Math.min(w, Math.abs(b.x - c.x) * w * 0.5));
      const rise = shop.logoHeight * 0.5 + 0.15;
      const bh = Math.max(46, scale * (pos.y + rise));
      const top = y - rise * scale;
      const box =
        "left:0;top:0;transform:translate3d(" +
        (x - bw * 0.5) +
        "px," +
        top +
        "px,0);width:" +
        bw +
        "px;height:" +
        bh +
        "px;z-index:" +
        Math.round(34 - gap);
      const pw = Math.min(bw, Math.max(15, (sign.scale.x * bw) / 7.4));
      const ph = scale * sign.scale.y;
      const plaque =
        "left:" +
        (bw - pw) / 2 +
        "px;top:" +
        (y - top - ph / 2) +
        "px;width:" +
        pw +
        "px;height:" +
        ph +
        "px";
      const door: DoorPlacement = { index, box, plaque };
      if (shop.can) {
        a.copy(shop.can.position).applyMatrix4(shop.group.matrixWorld).project(lens);
        door.tin =
          "left:" +
          (((a.x + 1) * w) / 2 - x + bw / 2 - scale * 0.76) +
          "px;top:" +
          (((1 - a.y) * h) / 2 - top - scale * 1.14) +
          "px;width:" +
          scale * 1.52 +
          "px;height:" +
          scale * 2.28 +
          "px";
      }
      doors.push(door);
    }
    // Build both variants (offscreen reflection and canvas) before accepting input.
    renderer.info.reset();
    if(firstFrame)milestone?.("reflection");
    const captureStart=firstFrame?performance.now():0;
    if (!(p as any).inGallery && !(p.s>264 && p.s<289 && p.eye<4.95 && Math.cos(p.yaw-.663225115)<.63 && Math.sin(p.yaw-.663225115)<-.8)) stone.update(lens, night, moving,weather.wet);
    if(firstFrame)timings.firstReflection=interval(captureStart);
    if(firstFrame)milestone?.("draw");
    renderer.render(scene, lens);
    sweepCanvases();
    if (gl.isContextLost()) return;
    if (track) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        submitted.push({ sync, at: performance.now() });
        gl.flush();
      } else track = false;
    }
    if(firstFrame)milestone?.("submitted");
    const statsAt=performance.now();
    let stats:RenderStats|undefined;
    if(statsAt-lastStatsAt>=1000){
      lastStatsAt=statsAt;
      const {memory,render,programs}=renderer.info;
      stats={refinedTextures:refinements?.completed,geometries:memory.geometries,textures:memory.textures,programs:programs?.length??0,calls:render.calls,triangles:render.triangles,pixels:gl.drawingBufferWidth*gl.drawingBufferHeight};
    }
    if (!gpuReady) {
      timings.firstRender = interval(renderStart);
      timings.prepare = interval(start);
      const result={ doors, timings, pose:p, framing:framed.framing,stats,weather };
      if(track&&submitted.length){firstPaint={result,frame:{p:requested,w,h,night,dpr:devicePixelRatio,reduced,weather,lightning,portal}};wake();return;}
      throw Error("First GPU frame did not complete");
    }
    if(!blocked)displayed=requested;
    scheduleAhead(sought,velocity);
    return { doors, pose:p, framing:framed.framing,stats, ready: gpuReady,held:blocked,unavailable };
  }
  let background=0, linking=false;
  function scheduleAhead(s:number,speed:number){
    if(background || stopped)return;
    if(!builds.rank(s,speed,false,false)&&(!programs.length||linking||!parallelShaders)&&!startupTextures.size)return;
    const context=epoch;
    background=self.setTimeout(()=>{
      background=0;
      if(stopped||epoch!==context||gl.isContextLost())return;
      // Re-score instead of dropping the job when the visitor advances.
      const next=builds.rank(wanted,velocity,false,false);
      if(submitted.length && gl.clientWaitSync(submitted[submitted.length-1].sync,0,0)===gl.TIMEOUT_EXPIRED){
        if(performance.now()-submitted[0].at>10000){wake();return}
        // Retry the task itself, not a fresh full-screen draw which would
        // continually occupy the GPU slot we are waiting for.
        background=self.setTimeout(()=>{
          background=0;
          if(!stopped && context===epoch && !gl.isContextLost())scheduleAhead(wanted,velocity);
        },16);
        return;
      }
      if(next){
        builds.prepare(next);
        transfers.run(wanted,velocity,false,true);
        wake();
      }else if(!linking && programs.length && parallelShaders){
        const sector=programSet(programs.shift()!,false);
        linking=true;
        void renderer.compileAsync(sector,lens,scene)
          .then(()=>{if(!stopped && epoch===context && performance.now()-lastMotion>100)return stone.compile(lens,sector)})
          .catch(()=>{/* Visible meshes still compile on demand. */})
          .finally(()=>{if(context===epoch){linking=false;wake()}});
      }else if(performance.now()-lastMotion>85)uploadPrepared();
    },0);
  }
  function destroy() {
    stopped = true;
    self.clearTimeout(settle);
    self.clearTimeout(shaderDeadline);
    controller.abort();
    cancelStartupAssets();
    self.clearTimeout(background);
    for(const scope of [environment,segment,...zones,optional,distant,airport,signage,ending,beverage])scope.manager.abort();
    builds.clear();transfers.clear();programs.length=0;metalPages.clear();
    for (const { sync } of submitted) gl.deleteSync(sync);
    cache.dispose();
    stone.dispose();
    surfaceWeather.dispose();
    const resources = new Set<{ dispose(): void }>();
    if (scene.environment) resources.add(scene.environment);
    scene.traverse((o) => {
      const mesh = o as T.Mesh;
      if ((mesh as T.InstancedMesh).isInstancedMesh) resources.add(mesh as T.InstancedMesh);
      if (mesh.geometry) resources.add(mesh.geometry);
      if (!mesh.material) return;
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (resources.has(mat)) continue;
        resources.add(mat);
        for (const value of Object.values(mat))
          if (value instanceof T.Texture) resources.add(value);
      }
    });
    resources.forEach((o) => o.dispose());
    refinements?.dispose();
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function restore(){
    // Three restores the GL backend before this callback. Reuse CPU scene
    // objects and decoded images. Sync objects belong to the lost context.
    epoch++;start=performance.now();
    for(const name of Object.keys(timings))delete timings[name];
    clearTimeout(shaderDeadline);clearTimeout(background);
    background=0;linking=compiling=prepared=false;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    width=height=0;
    indexTextures(scene);
    submitted.length=0;
    allowOverlap=false;
    firstPaint=undefined;
    gateChecked=false;
    gpuReady=false;
    track=typeof gl.fenceSync==="function";
    renderer.info.autoReset=false;
    shadowAt=Infinity;
    renderer.shadowMap.needsUpdate=true;
    stone.invalidate();
    wake();
  }
  return { render, destroy, restore, resume(){
    for(const slot of submitted)slot.at=performance.now();
  } };
}

import {createQuarters} from "./PortDistrict";
