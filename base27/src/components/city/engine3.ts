import {canvasResidency} from "./memoryResidency";
import spatial from "./spatial.json";
import contours from "./contours.json";
import {instanceVisibility} from "./instanceVisibility";
import {streetKiosk} from "./streetKiosk";
import * as T from "three";
import { decodeRelief } from "./decodeRelief";
import {streamHorizon,startupAsset,cancelStartupAssets,warmStartupAssets} from "./startupAssets";
import { textureLoader, textureUpgrades } from "./textureLoader";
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
import { addStreet } from "./streets3";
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
export type WalkResult = { weather?: WeatherState; stats?: RenderStats; doors: DoorPlacement[]; timings?: Timings; pose: CameraPose; framing?: {slug:string;bounds?:ReturnType<typeof screenBounds>} };
export type WalkReply = Partial<WalkResult> & { progress?: boolean; wake?: boolean; initialized?: boolean; error?: string };

export function createWalk(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  sites: WalkSite[],
  touch: boolean,
  dirty: () => void,
  brands: DirectoryBrand[],
  initialDistance = START,
  progress?:()=>void,
) {
  const start = performance.now();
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
  let lit = false,
    missingFinish: string | undefined;
  const finishes = new T.LoadingManager(
    () => {
      timings.sharedAssets = interval(start);
      lit = true;
      wake();
    },
    undefined,
    (url) => {
      missingFinish = url;
      wake();
    },
  );
  const refinements = initialDistance === START ? textureUpgrades(finishes, () => wake()) : undefined;
  const m = detailing(
    palette(() => wake(), true, finishes),
    env.night,
    () => wake(),
    finishes,
  );

  const directories=createBrandDirectories(finishes,brands,()=>wake());
  const controller = new AbortController();
  const opening = initialDistance === START;
  let contoursReady = false;
  type Region = typeof contours.gate;
  async function metal(part: Region, required: boolean, subset?: string[]): Promise<void> {
    const {url,slugs} = part;
    if (required) finishes.itemStart(url);
    const offsets = new Map<string,number>();
    let expected=0;
    const bays=slugs.map(slug=>{
      const {count}=plans.bays[slug as keyof typeof plans.bays];
      const offset=expected;
      expected+=count*20;
      offsets.set(slug,offset);
      return {count,offset};
    });
    try {
      const packed = await startupAsset(url, async response=>{
        const bytes = gunzipSync(new Uint8Array(await response.arrayBuffer()));
        if(bytes.length!==expected)throw Error("Incomplete relief");
        return bytes;
      },controller.signal);
      if (stopped) return;
      const data = decodeRelief(packed, bays);
      for (const store of stores) {
        const at=offsets.get(sites[store.index].entry.slug);
        if(at===undefined || (subset && !subset.includes(sites[store.index].entry.slug)))continue;
        store.relief(data,at);
        store.shop.group.updateMatrixWorld(true);
      }
      if(required) contoursReady=true;
      wake();
    } catch {
      // The immutable original is an independent backup for either chunk.
      if (!stopped && url!==plans.metal) {
        await metal({url:plans.metal,slugs:Object.keys(plans.bays)},required,slugs);
      } else if (!stopped && required) finishes.itemError(url);
    } finally {
      if(required) finishes.itemEnd(url);
    }
  }
  let stopped = false;
  let shaderDeadline=0;
  const wake = () => {
    if (!stopped) dirty();
  };
  // Begin both independent transfers before building thousands of rigid parts.
  void loadLighting(finishes, plans.sky, controller.signal, (tex) => {
    scene.environment = tex;
    wake();
  });
  void metal(opening ? contours.gate : {url:plans.metal,slugs:Object.keys(plans.bays)},true);
  // Shared materials, marks and relief are the initial scene barrier.
  // Unique far-away assets are transferred only as their region approaches.
  const regionalJobs: {at:number;end?:number;load:()=>void}[]=[];
  let regionalLoading=false;
  const regional=new T.LoadingManager(()=>{regionalLoading=false;wake();},undefined,()=>{wake();});
  regional.onStart=()=>{regionalLoading=true;};
  const regionalLoader=(at:number)=>textureLoader(regional,load=>regionalJobs.push({at,load}));
  // Work in road coordinates, including the extended stadium route. A region
  // is keyed by every store, so a deep link to its far end also primes it.
  const bounds = (slugs:string[]) => sites.filter(s=>slugs.includes(s.entry.slug)).map(s=>s.at);
  function schedule(positions:number[],load:()=>void){
    if(positions.length)regionalJobs.push({at:Math.min(...positions),end:Math.max(...positions),load});
  }
  const cache=residency(renderer,finishes,limited||touch,wake,slugs=>{
    if(slugs.includes("opal-stones") && opening)return textureLoader(finishes);
    return textureLoader(regional,load=>schedule(bounds(slugs),load));
  });
  if(opening) for(const region of spatial.regions.slice(1)){
    schedule(bounds(region.slugs),()=>void metal(region,false));
  }
  function prefetchRegion(s:number){
    for(let i=regionalJobs.length-1;i>=0;i--){
      const job=regionalJobs[i];
      // A generous horizon keeps these small assets ready before the model
      // is in view; direct deep links start their own region immediately.
      const delta=T.MathUtils.clamp(s,job.at,job.end??job.at)-s;
      const lead=delta*velocity>0?Math.min(130,Math.abs(velocity)*(.8+streamHorizon())):0;
      // Extended sight lines behind the stadium. Keep a reverse buffer even
      // at zero speed, but no seafront transfer at the arrival kiosk.
      const horizon=delta<0 ? 86 : job.at>=240 ? 210 : 155;
      if(Math.abs(delta)>horizon+lead)continue;
      regionalJobs.splice(i,1);
      job.load();
    }
  }
  const street = new T.Group();
  scene.add(street);
  addStreet(street, m, regionalLoader(615));
  directories.addStreetDirectories(street);
  const updateQuarters=createQuarters(scene,surfaceWeather,directories);
  const updateKiosk=streetKiosk(scene,m.limestone);
  const updateFinale = addFinaleLandmark(street,m,regionalLoader(END+8));
  const weatherExclusions = new Set<T.Material>([m.signage,m.mirror,m.curtain,m.rawshan,m.linen,m.glass,m.blossom]);
  surfaceWeather.cover(street,weatherExclusions);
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
  const stores = sites.map((plot, index) => {
    const { entry, at, side } = plot;
    const pos = frontage(at, side);
    const maps = cache.address(entry.slug, entry.order, roomUrl(entry), at);
    const shop = buildShop(plot, m, maps.recess.base, env.night, maps.side.base, regionalLoader(at));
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
    return { index, at, shop, sign, maps, relief, spill, frame };
  });
  const frames = stores.map(s=>s.frame);
  const landmarks=measureLandmarks(scene);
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
  function canDraw(moving: boolean, now: number) {
    while (submitted.length) {
      const { sync, at } = submitted[0];
      const state = gl.clientWaitSync(sync, 0, 0);
      if(firstPaint && state===gl.TIMEOUT_EXPIRED && now-at>4500)throw Error("First GPU frame did not complete");
      if (state === gl.TIMEOUT_EXPIRED && (firstPaint || now - at < 2400))
        return submitted.length < (moving ? 2 : 1);
      if (state===gl.TIMEOUT_EXPIRED && now-at>=2400 && !firstPaint) {
        if(gl.isContextLost() || now-at>4500) throw Error("GPU stopped completing frames");
        return false;
      }
      if (state === gl.WAIT_FAILED) {
        if (gl.isContextLost()) throw Error("City graphics context lost");
        track = false;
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
  scene.traverse(node=>{
    const material=(node as T.Mesh).material;
    if(!material)return;
    for(const mat of Array.isArray(material)?material:[material])
      for(const value of Object.values(mat))if(value instanceof T.Texture && !(value instanceof T.CanvasTexture))startupTextures.add(value);
  });
  const uploadPrepared = () => {
    const deadline = performance.now() + 2;
    let issued = 0;
    for(const texture of startupTextures){
      if(!texture.image)continue;
      renderer.initTexture(texture);
      startupTextures.delete(texture);
      if (++issued === 3 || performance.now() >= deadline) {
        if (startupTextures.size) wake();
        break;
      }
    }
  };
  let firstFrame = true;
  let firstPaint:{result:WalkResult;frame:WalkFrame}|undefined;
  const pixels = limited ? 3100000 : touch ? 5400000 : 3840 * 2160;

  let width = 0,
    height = 0, lastFocal = 0;
  const sunOffset = new T.Vector3(-47, 30, -23), celestial=new T.Vector3();
  const cloudAmbient=new T.Color(0xbac6d3),cloudSun=new T.Color(0xcbd4df),stormDay=new T.Color(0x78858c),stormNight=new T.Color(0x14223b);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3();
  function render({
    p,
    w,
    h,
    night,
    dpr: devicePixelRatio,
    reduced,
    weather,
    lightning,portal,
  }: WalkFrame): WalkResult | undefined {
    if (stopped || !w || !h) return;
    if(firstPaint){
      if(!canDraw(false,performance.now())){wake();return;}
      const completed=firstPaint;firstPaint=undefined;
      const actual=completed.frame;
      if(actual.p.s===p.s && actual.w===w && actual.h===h &&
        actual.night===night && actual.weather.kind===weather.kind &&
        Math.abs(actual.weather.wet-weather.wet)<.005) {
        timings.prepare=interval(start);
        if (refinements) wake();
        return completed.result;
      }
      // The preference or viewport changed before the first frame was
      // presented. Render the new state before marking the street fitted.
      firstFrame=true;
    }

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
    const now = performance.now(),
      elapsed = now - lastFrame;
    const delta = p.s - previousS;
    const moving = Number.isFinite(delta) && delta !== 0;
    if (!canDraw(moving, now)) {
      wake();
      return;
    }
    velocity =
      moving && elapsed < 110 && Math.abs(delta) < 14
        ? 0.64 * velocity + (0.36 * delta * 1000) / Math.max(8, elapsed)
        : 0;
    
    // Full native resting resolution throughout the gesture. Pressure only
    // schedules optional uploads, never changes the canvas or geometry.
    if(moving && prepared && elapsed>0 && elapsed<165)
      pressure=Math.max(0,Math.min(20,pressure+(elapsed>38?2.5:elapsed>21?1.35:-.55)));
    if((moving || portal) && refinements?.pending) {
      lastMotion=now;
      if(!settle) settle=self.setTimeout(resumeUploads,120);
    }
    lastFrame = now;
    previousS = p.s;
    prefetchRegion(p.s);
    if (width !== w || height !== h) {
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
    updateFinale(p.s);
    cache.begin();
    for (const store of stores) store.maps.update(p.s, velocity, night, now);
    if (!lit || !prepared || (firstFrame && regionalLoading)) {
      // Upload one nearby detail per tick during lighting and program setup,
      // so the first swipe doesn't have to upload the storefront from scratch.
      if(lit)cache.flush(false, true);
      uploadPrepared();
      // The lamp environment and metal establish the last shader variants.
      // Remaining bitmap bytes do not affect shader keys. The first draw
      // still waits for every shared finish and the nearby regional jobs.
      if (contoursReady && scene.environment && !compiling) {
        compiling = true;
        // The geometry is rigid. Freeze its transforms once. Only warm
        // off-screen materials when the driver can compile in parallel.
        scene.updateMatrixWorld(true);
        for (const group of [street, ...stores.map((s) => s.shop.group)]) {
          group.traverse((o) => {
            o.matrixAutoUpdate = false;
            o.matrixWorldAutoUpdate = false;
          });
        }
        cullStaticBatches(scene, [street, ...stores.map((s) => s.shop.group)]);
        const batches=instanceVisibility(scene,lens);
        const previous=scene.onBeforeRender;
        scene.onBeforeRender=function(...args) {
          previous.apply(this,args);
          batches.cull(args[0],args[2]);
        };
        progress?.();
        const compileStart = performance.now();
        if (!parallelShaders) {
          prepared = true;
          wake();
          return;
        }
        shaderDeadline=self.setTimeout(()=>{
          // A late parallel-link notification is not a failed context.
          // Reuse the programs already submitted; the first fence verifies draw.
          if(!prepared&&!stopped){prepared=true;progress?.();wake();}
        },5000);
        // Sequential promises: Three polls material.currentProgram, so do
        // not change targets until its first compile has finished.
        void renderer.compileAsync(scene, lens).then(async () => {
          if (stopped || prepared || !opening || lit) return;
          progress?.();
          const mirrorStart=performance.now();
          await stone.compile(lens);
          timings.mirrorLink=interval(mirrorStart);
        }).then(
          () => {
            self.clearTimeout(shaderDeadline);
            if(stopped)return;
            progress?.();
            timings.compile = interval(compileStart);
            prepared = true;
            wake();
          },
          () => {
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
      const entries=performance.getEntriesByName("city:asset-decode");
      const transfers=performance.getEntriesByName("city:asset-transfer");
      const total=(list:PerformanceEntry[])=>list.reduce((sum,e)=>sum+e.duration,0);
      if(entries.length)timings.decodeTotal={at:performance.timeOrigin+start,duration:total(entries)};
      if(transfers.length)timings.transferTotal={at:performance.timeOrigin+start,duration:total(transfers)};
      performance.clearMeasures("city:asset-decode");performance.clearMeasures("city:asset-transfer");
      startupTextures.clear();
    }
    // Through the plaza gate the whole street occupies a small aperture.
    // Fetch close-up mip levels when the visitor approaches it, so the
    // background city cannot saturate the connection for either other route.
    if (!firstFrame && (!portal || (portal.x > 5 && portal.z < -5))) {
      // Network and decoding can work ahead while the camera moves.
      // Keep replacements off the critical frame when the GPU is busy.
      const slack = !portal && (now-lastMotion>=100 || (moving && pressure<1 && submitted.length===0 && elapsed<19));
      refinements?.flush(!cache.pendingUpload && slack && performance.now()-renderStart<2, moving ? 1 : 2);
    }
    const doors: DoorPlacement[] = [];
    cache.flush(moving && (pressure > 4 || submitted.length>0));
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
      shop.group.visible = gap > (at >= 505 ? -21 : -12) && gap < (at >= 240 ? 185 : 104);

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
    const captureStart=firstFrame?performance.now():0;
    if (!(p as any).inGallery && !(p.s>264 && p.s<289 && p.eye<4.95 && Math.cos(p.yaw-.663225115)<.63 && Math.sin(p.yaw-.663225115)<-.8)) stone.update(lens, night, moving,weather.wet);
    if(firstFrame)timings.firstReflection=interval(captureStart);
    renderer.render(scene, lens);
    sweepCanvases();
    if (track && !gl.isContextLost()) {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        submitted.push({ sync, at: performance.now() });
        gl.flush();
      } else track = false;
    }
    const statsAt=performance.now();
    let stats:RenderStats|undefined;
    if(statsAt-lastStatsAt>=1000){
      lastStatsAt=statsAt;
      const {memory,render,programs}=renderer.info;
      stats={refinedTextures:refinements?.completed,geometries:memory.geometries,textures:memory.textures,programs:programs?.length??0,calls:render.calls,triangles:render.triangles,pixels:gl.drawingBufferWidth*gl.drawingBufferHeight};
    }
    if (firstFrame) {
      firstFrame = false;
      timings.firstRender = interval(renderStart);
      timings.prepare = interval(start);
      const result={ doors, timings, pose:p, framing:framed.framing,stats,weather };
      if(track&&submitted.length){firstPaint={result,frame:{p,w,h,night,dpr:devicePixelRatio,reduced,weather,lightning}};wake();return;}
      if (refinements) wake();
      return result;
    }
    return { doors, pose:p, framing:framed.framing,stats };
  }
  function destroy() {
    stopped = true;
    self.clearTimeout(settle);
    self.clearTimeout(shaderDeadline);
    controller.abort();
    cancelStartupAssets();
    finishes.abort();
    regional.abort();
    regionalJobs.length=0;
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
  return { render, destroy };
}

import {createQuarters} from "./PortDistrict";
