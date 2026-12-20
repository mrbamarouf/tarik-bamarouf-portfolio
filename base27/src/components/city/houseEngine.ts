import {instanceVisibility} from "./instanceVisibility";
import * as T from "three";
import { buildHouse } from "./houseArchitecture";
import {
  houseCamera,
  ROOM_STOPS,
  type Excursion,
  type Destination,
  type HouseRoom,
} from "./houseRoute";
import { retryTexture, textureLoader, textureUpgrades } from "./textureLoader";
import type { WeatherState } from "./seasonalWeather";
import { warmHouseAssets, warmHallAssets, cancelHouseAssets } from "./startupAssets";

export type HouseFrame = {
  generation?:number;serial?:number;
  desktop?:boolean;
  interactive:boolean;
  s: number;
  plaza?: number;
  shortcut?: [number, number];
  cityReady?: boolean;
  visit?: Excursion;
  destination: Destination;
  w: number;
  h: number;
  dpr: number;
  night: boolean;
  weather: WeatherState;
  lightning: number;
  reduced: boolean;
};
export type HouseTarget =
  | "house-sign"
  | "city-sign"
  | "classic-sign"
  | "house-building"
  | "city-building"
  | "classic-building"
  | HouseRoom;
export type HouseReply = {
  generation?:number;serial?:number;context?:"lost"|"restored";
  progress?: boolean;
  initialized?: boolean;
  courtyardLoaded?: boolean;
  wake?: boolean;
  error?: string;
  ready?: boolean;
  visit?: HouseRoom;
  pose?: ReturnType<typeof houseCamera>;
  targets?: Partial<Record<HouseTarget, number[]>>;
  sheltered?: boolean;
  weather?: WeatherState;
  stats?: {
    calls: number;
    triangles: number;
    textures: number;
    geometries: number;
    pixels: number;
  };
  time?: number;
};
const targetRooms = Object.keys(ROOM_STOPS) as HouseRoom[];
const screenCorners = (box: T.Box3) => {
  const points: T.Vector3[] = [];
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) points.push(new T.Vector3(x, y, z));
  return points;
};
export function createHouse(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  wake: () => void,
  courtyardLoaded?: () => void,
) {
  let start = performance.now(),epoch=0;
  warmHouseAssets();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });

  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.032, 180);
  renderer.info.autoReset=false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  let stopped = false,
    loaded = false,
    compiling = false,
    prepared = false,
    first = true,
    broken = "",
    nativeDpr=0,width = 0,
    height = 0;
  const retries=new Set<string>();
  const manager:T.LoadingManager = new T.LoadingManager(
    () => {
      loaded = true;
      courtyardLoaded?.();
      wake();
    },
    undefined,
    (url) => {
      if(!retries.has(url) && retryTexture(manager,url)){retries.add(url);return}
      broken = url;
      wake();
    },
  );
  // The indoor stained glass is streamed separately from the first frame.
  let roomsReady = false,
    uploaded = false,
    reflectionPrepared = false;
  const rooms:T.LoadingManager = new T.LoadingManager(
    () => {
      roomsReady = true;
      wake();
    },
    undefined,
    (url) => {
      if(!retries.has(url) && retryTexture(rooms,url)){retries.add(url);return}
      broken = url;
      wake();
    },
  );
  const streetDetail = textureUpgrades(manager, wake);
  const suiteDetail = textureUpgrades(rooms, wake);
  // Process studies are optional and never block the first courtyard frame.
  const indoorQueue: (() => void)[] = [];
  const printQueue: (() => void)[] = [];
  const art = new T.LoadingManager(wake, wake);
  const villa = buildHouse(
    scene,
    textureLoader(manager, undefined, false),
    textureLoader(rooms, job => indoorQueue.push(job), false),
    textureLoader(art, (task) => printQueue.push(task), false),
  );
  const projected = new T.Vector3();
  const targets = villa.targets;
  const corners = Object.fromEntries(
    Object.entries(targets).map(([id, box]) => [id, screenCorners(box)]),
  ) as Record<HouseTarget, T.Vector3[]>;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null;
  let held: { frame: HouseFrame; reply: HouseReply } | undefined;
  let retry = 0;
  let batches:ReturnType<typeof instanceVisibility>|undefined;
  let lastPlaza: HouseFrame|undefined, lastDetail=-1;
  let submitted:WebGLSync|null=null, sent=0;
  function readyFrame(frame: HouseFrame): HouseReply | undefined {
    if (!held) return;
    if (fence) {
      const signal = gl.clientWaitSync(fence, 0, 0);
      if (signal === gl.TIMEOUT_EXPIRED) {
        if(performance.now()-sent>4500)throw Error("Plaza first frame stalled");
        wake();
        return {};
      }
      gl.deleteSync(fence);
      fence = null;
      if (signal === gl.WAIT_FAILED || gl.isContextLost()) throw Error("House GPU did not complete the first frame");
    }
    const result = held;
    held = undefined;
    if (
      result.frame.s === frame.s &&
      result.frame.plaza === frame.plaza &&
      result.frame.dpr===frame.dpr && result.frame.desktop===frame.desktop &&
      result.frame.visit?.room===frame.visit?.room && result.frame.visit?.progress===frame.visit?.progress &&
      result.frame.weather.kind===frame.weather.kind &&
      result.frame.night === frame.night &&
      result.frame.w === frame.w &&
      result.frame.h === frame.h &&
      result.frame.destination === frame.destination
    ) {
      first = false;
      result.reply.time = performance.now() - start;
      return result.reply;
    }
  }
  function render(frame: HouseFrame): HouseReply {
    if (stopped || gl.isContextLost() || !frame.w || !frame.h) return {};
    const prior = readyFrame(frame);
    if (prior) return prior;
    if(submitted){
      const state=gl.clientWaitSync(submitted,0,0);
      if(state===gl.TIMEOUT_EXPIRED) {
        if(performance.now()-sent>4500)throw Error("Plaza GPU queue stopped");
        wake();
        return {};
      }
      gl.deleteSync(submitted);submitted=null;
      if(gl.isContextLost())throw Error("House GPU context lost");
    }
    if (broken) throw Error("House asset unavailable: " + broken);
    const { s, destination, w, h, night, weather, lightning } = frame;

    const houseJourney = destination === "house";
    const sheltered = houseJourney && s >= 35;
    const pose = houseCamera(s, w, h, destination, frame.visit, frame.plaza, frame.shortcut, frame.desktop);
    const resized = width !== w || height !== h || nativeDpr!==frame.dpr;
    nativeDpr=frame.dpr;
    if (resized) {
      width = w;
      height = h;
      const pixel = Math.min(frame.dpr || 1, 2.5, Math.sqrt((w < h ? 1.8e6 : 3.6e6) / (w * h)));
      renderer.setDrawingBufferSize(w, h, pixel);
      camera.aspect = w / h;
    }
    const fov = (2 * Math.atan(h / (2 * pose.focal)) * 180) / Math.PI;
    if (resized || fov !== camera.fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.position.set(pose.x, pose.eye, pose.z);
    camera.rotation.set(pose.pitch, -pose.yaw, 0, "YXZ");
    camera.updateMatrixWorld();
    villa.light.night.value = Number(night);
    villa.light.wet.value = weather.wet;
    villa.light.clouds.value = weather.clouds;
    villa.light.flash.value = sheltered ? 0 : lightning;
    if (houseJourney && (s > 0 || frame.plaza === 2)) {
      if (villa.prepareInterior(s > 15)) wake();
    }
    villa.update(s, houseJourney, frame.cityReady, pose, destination === "city");
    // Reserve the initial transfer for the forecourt. On a direct room link,
    // begin immediately so both resource groups can complete in parallel.
    if (indoorQueue.length && (houseJourney && (s>0 || frame.plaza===2))) {
      warmHallAssets();
      for(const start of indoorQueue.splice(0)) start();
    }
    if (houseJourney && s > 0 && printQueue.length) {
      for (const start of printQueue.splice(0)) start();
    }

    if (houseJourney && s>7 && !first && !reflectionPrepared) {
      reflectionPrepared = true;
      void villa.warmReflection(renderer, camera)?.catch(()=>{ /* Compile on first reflected draw. */ });
    }
    if (houseJourney && roomsReady && !uploaded && prepared && !first) {
      uploaded = villa.prewarm(renderer);
      if (!uploaded) wake();
    }
    if(first && villa.stageExterior(renderer))wake();
    if (!prepared) {
      if (!compiling) {
        compiling = true;
        // Compile only the scene needed for this arrival.
        scene.updateMatrixWorld(true);
        const context=epoch;
        const finish = () => {
          if (stopped || context!==epoch) return;
          clearTimeout(retry);
          prepared = true;
          wake();
        };
        // Fall through to a verified first draw on a late driver notice.
        retry = self.setTimeout(finish, 6500) as unknown as number;
        if (renderer.extensions.has("KHR_parallel_shader_compile"))
          void renderer.compileAsync(scene, camera).then(finish, () => {
            if(stopped||prepared||context!==epoch)return;
            broken = "Shader compilation failed";
            wake();
          });
        else finish();
      }
      return {};
    }
    if (!loaded || (!roomsReady && houseJourney && s > 21)) return {};
    // Keep the first presentation independent of the optional full-resolution
    // downloads. Prioritise thresholds and doors while approaching the house.
    const plaza=houseJourney && !frame.visit && s===0 && !frame.cityReady;
    if (!first && plaza) {
      const stationary=lastPlaza?.plaza===frame.plaza;
      streetDetail.flush(stationary, stationary?2:1);
    }
    if (!first && roomsReady) {
      // Mip refinements are optional when the visitor is still choosing.
      // Do not compete with the entrance pack on the critical route.
      if ((houseJourney && s > 0) || destination === "classic")
        streetDetail.flush();
      if (houseJourney && s > 2) suiteDetail.flush();
    }
    const old=lastPlaza;
    if(!first && plaza && old && old.dpr===frame.dpr && old.w===w && old.h===h && old.desktop===frame.desktop &&
      old.plaza===frame.plaza && old.night===night && old.lightning===lightning &&
      old.weather.wet===weather.wet && old.weather.clouds===weather.clouds &&
      lastDetail===streetDetail.completed) return {};
    lastPlaza=plaza&&!first?frame:undefined;
    lastDetail=streetDetail.completed;
    renderer.info.reset();
    batches??=instanceVisibility(scene,camera);
    // Reflected indoor views and pending shadows need the complete batches.
    if(houseJourney && s>=17)batches.full();
    else {
      if(renderer.shadowMap.needsUpdate)scene.updateMatrixWorld(true);
      batches.cull(renderer,camera,villa.sun);
    }
    const depthUpdated=renderer.shadowMap.needsUpdate;
    renderer.render(scene, camera);
    if(depthUpdated)renderer.info.render.frame++;
    if(!first && gl.fenceSync){submitted=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);sent=performance.now()}
    const screen: HouseReply["targets"] = {};
    for (const [id, points] of Object.entries(corners) as [HouseTarget, T.Vector3[]][]) {
      const room = targetRooms.includes(id as HouseRoom);
      if (!houseJourney || frame.visit || (room ? s < 44 : s > (id === "house-building" ? 29 : 1)))
        continue;
      let l = w,
        t = h,
        r = 0,
        b = 0,
        valid = true;
      for (const p of points) {
        const v = projected.copy(p).project(camera);
        if (v.z > 1 || v.z < -1) {
          valid = false;
          break;
        }
        const x = ((v.x + 1) * w) / 2,
          y = ((1 - v.y) * h) / 2;
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }
      l = Math.max(0, l);
      t = Math.max(0, t);
      r = Math.min(w, r);
      b = Math.min(h, b);
      if (valid && r - l > 10 && b - t > 6) {
        const bw = Math.max(44, r - l),
          bh = Math.max(44, b - t);
        screen[id] = [
          Math.max(0, Math.min(w - bw, (l + r - bw) * 0.5)),
          Math.max(0, Math.min(h - bh, (t + b - bh) * 0.5)),
          bw,
          bh,
        ];
      }
    }
    const { memory, render: info } = renderer.info;
    const response: HouseReply = {
      ready: true,
      pose,
      visit: frame.visit?.room,
      targets: screen,
      sheltered,
      weather,
      stats: {
        calls: info.calls,
        triangles: info.triangles,
        textures: memory.textures,
        geometries: memory.geometries,
        pixels: renderer.domElement.width * renderer.domElement.height,
      },
    };
    if(gl.isContextLost())return {};
    if (first) {
      // Safari can present a cleared transferred canvas before its GPU has
      // consumed the first commands. Report readiness only after a real GPU
      // fence, and paint again once after presentation to avoid a blank frame.
      if (typeof gl.fenceSync === "function") {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          sent=performance.now();
          gl.flush();
          held = { frame: { ...frame }, reply: response };
          wake();
          return {};
        }
      }
      // A failed fence allocation is not proof of a painted frame.
      throw Error("House GPU did not complete the first frame");
    }
    return response;
  }
  function destroy() {
    stopped = true;
    if(submitted)gl.deleteSync(submitted);
    clearTimeout(retry);
    if (fence) gl.deleteSync(fence);
    fence = null;
    held = undefined;
    manager.abort();
    rooms.abort();
    art.abort();
    streetDetail.dispose();
    suiteDetail.dispose();
    cancelHouseAssets();
    villa.dispose();
    const resources = new Set<{ dispose: () => void }>();
    if (scene.environment) resources.add(scene.environment);
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      resources.add(o.geometry);
      if (o instanceof T.InstancedMesh) resources.add(o);
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        resources.add(mat);
        for (const val of Object.values(mat)) if (val instanceof T.Texture) resources.add(val);
      }
    });
    resources.forEach((resource) => resource.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  function restore(){
    epoch++;clearTimeout(retry);
    submitted=fence=null;
    held=lastPlaza=undefined;
    first=true;
    compiling=prepared=uploaded=reflectionPrepared=false;
    start=performance.now();
    width=height=0;
    renderer.info.autoReset=false;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    villa.resetUploads();
    wake();
  }
  return { render, destroy,restore, resume(){sent=performance.now()} };
}
