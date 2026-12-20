import {currentFrame,sameView} from "./rendererPolicy";
import { workerGraphics, publishPose, setData } from "./graphicsSupport";
import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
} from "lucide-react";
import { useLanguage } from "@/lib/language";
import {
  houseRooms,
  HOUSE_END,
  ROOM_STOPS,
  nearestRoom,
  ATRIUM,
  plazaStops,
  nextStop,
  roomLabels,
  smooth,
  clamp,
  type HouseRoom,
  type Destination,
  type Excursion,
} from "./houseRoute";
import type { HouseFrame, HouseReply, HouseTarget, createHouse } from "./houseEngine";
import { weatherNow, lightningAt } from "./seasonalWeather";
import { thunder, cancelThunder } from "./WeatherAudio";
declare global {
  interface Window {
    __plazaWorker?: Worker;
  }
}
import { CityWeather } from "./CityWeather";
import { HouseContent } from "./HouseContent";
import "./house.css";

import { StorefrontHint, useStorefrontPointer } from "./Storefront";
import { waitForNetwork } from "./networkRecovery";
import { loadScene } from "./sceneLoader";
import { coldStall, reduced, retireRenderer } from "./rendererPolicy";
const destinationLabels = {
  "classic-sign": ["معرض الأعمال 26", "Portfolio 26"],
  "classic-building": ["دخول معرض الأعمال", "Enter Portfolio 26"],
  "house-sign": ["دار طارق", "TARIK’S HOUSE"],
  "city-sign": ["المدينة 27", "City 27"],
  "house-building": ["دخول دار طارق", "Enter Tarik’s House"],
  "city-building": ["دخول المدينة", "Enter the city"],
};
const destinations = Object.keys(destinationLabels) as (keyof typeof destinationLabels)[];
type Props = {
  night: boolean;
  opening: boolean;
  active: boolean;
  room?: HouseRoom;
  initialRoom?: HouseRoom;
  cityJourney: boolean;
  cityReady: boolean;
  cityFailed: boolean;
  retryCity: () => void;

  startCity: () => void;
  finishCity: () => void;
  cancelCity: () => void;
  startClassic: () => void;
  finishClassic: () => void;
  classicJourney: boolean;
  goRoom: (room: HouseRoom) => void;
  leaveRoom: () => void;
  arrival: () => void;
  dismiss: () => void;
  live: MutableRefObject<number>;
  plazaRequest: number;
};
export function HouseWalk(props: Props) {
  const { isArabic: ar } = useLanguage();
  const {
    room,
    initialRoom,
    cityJourney,
    cityReady,
    startCity,
    finishCity,
    cancelCity,
    goRoom,
    arrival,
    opening,
    night,
    active,
    dismiss,
    live,
    classicJourney,
    startClassic,
    finishClassic,
  } = props;
  const journey = cityJourney || classicJourney;
  const road = useRef<HTMLDivElement>(null),
    viewport = useRef<HTMLDivElement>(null),
    canvasRef = useRef<HTMLCanvasElement>(null);
  const [attempt, retry] = useState(0),
    [failed, setFailed] = useState(false),
    [loaded, setLoaded] = useState(false),
    [position, setPosition] = useState(initialRoom ? ROOM_STOPS[initialRoom] : live.current),
    [open, setOpen] = useState<HouseRoom | undefined>();
  const state = useRef(props);
  state.current = props;
  const anim = useRef(0),
    invalidate = useRef(() => {}),
    branch = useRef<Excursion | undefined>(
      initialRoom ? { room: initialRoom, progress: 1 } : undefined,
    );
  const [stop, park] = useState(0);
  const [walking, walk] = useState(false);
  const sweep = useRef(0);
  const hallway = useRef<number | undefined>(undefined);
  const steering = useRef<number | null>(null);
  const drag = useRef({id:-1, consumed:false});
  const paintPose = useRef(() => {});
  const shortcut = useRef<[number, number] | undefined>(undefined);
  const wheel = useRef({ time: -Infinity, distance: 0, consumed: false, peak:0 });
  const { pointer, handlers, dragged } = useStorefrontPointer();
  const [excursion, inRoom] = useState(!!initialRoom);
  const plazaAfterReturn = useRef(false);
  const travelMode = useRef<Destination>("house");
  const initial = useRef(initialRoom ? ROOM_STOPS[initialRoom] : live.current);
  const destination = useRef(0);
  // Only guided input advances the camera. Mobile browsers can scroll even
  // an overflow-hidden element to reveal a focused control after navigation.
  const distanceAlongWalk = useRef(initial.current);
  const lastPlazaRequest = useRef(props.plazaRequest);
  // Crosswalk travel is independent of the distance along each entry spur.
  // Keep the parked crosswalk coordinate during a spur for the reverse trip.
  function approach(index: number, initiated=performance.now()) {
    steering.current = index;
    cancelAnimationFrame(anim.current);
    window.dispatchEvent(new Event(index===3?"city-approach":"city-away"));
    if (index === 1) window.dispatchEvent(new Event("classic-approach"));
    const from = sweep.current;
    // Include the time a coalesced input already spent in the browser.
    const now=performance.now();
    const start=clamp(initiated,now-22,now);
    const duration = reduced() ? 0 : Math.max(700, Math.abs(index - from) * 1460);
    walk(true);
    function tick(now: number) {
      const f = duration ? clamp((now - start) / duration) : 1;
      // The route spline already eases at its ends. Move into its
      // first tangent on the first drag frame, without changing the path.
      const t = f + 1.55 * f * (1 - f) ** 4;
      sweep.current = from + (index - from) * t;
      paintPose.current();
      if (f < 1) anim.current = requestAnimationFrame(tick);
      else {
        steering.current = null;
        park(index);
        walk(false);
      }
    }
    anim.current = requestAnimationFrame(tick);
  }
  function seek(s: number, done?: () => void, direct = false) {
    cancelAnimationFrame(anim.current);
    steering.current = null;
    setOpen(undefined);
    // Only regular hallway steps can be redirected. A room spur or
    // return-to-plaza callback must never inherit an outstanding gesture.
    hallway.current = !done && !direct && s >= ATRIUM && distanceAlongWalk.current >= ATRIUM ? s : undefined;
    destination.current = s;
    const scroll = road.current;
    if (!scroll) {
      done?.();
      return;
    }
    walk(true);
    const from = distanceAlongWalk.current,
      distance = Math.abs(s - from),
      time = reduced()
        ? 0
        : direct
          ? 1320
          : Math.min(5500, Math.max(1050, distance * (travelMode.current === "house" ? 98 : 158)));
    shortcut.current = direct ? [Math.min(from, s), Math.max(from, s)] : undefined;
    const begin = performance.now();
    function tick(now: number) {
      const f = time ? clamp((now - begin) / time) : 1;
      distanceAlongWalk.current = f === 1 ? s : from + (s - from) * smooth(f);
      paintPose.current();
      if (f < 1) anim.current = requestAnimationFrame(tick);
      else {
        hallway.current = undefined;
        walk(false);
        done?.();
      }
    }
    anim.current = requestAnimationFrame(tick);
  }
  // Leave the guided walk parked at the exact departure point while following a
  // room spur. Reversing uses the same parameter, including interrupted trips.
  function visit(r?: HouseRoom) {
    cancelAnimationFrame(anim.current);
    setOpen(undefined);
    const scroll = road.current!;
    if (!branch.current && r) {
      if (distanceAlongWalk.current !== ROOM_STOPS[r]) {
        seek(
          ROOM_STOPS[r],
          () => {
            if (state.current.room === r) visit(r);
          },
          distanceAlongWalk.current >= ATRIUM,
        );
        return;
      }
      branch.current = { room: r, progress: 0 };
      inRoom(true);
    }
    const track = branch.current;
    if (!track) return;
    const start = track.progress,
      goal = track.room === r ? 1 : 0,
      begin = performance.now();
    const ms = reduced()
      ? 0
      : Math.abs(goal - start) * (distanceAlongWalk.current <= 51 ? 1850 : 1350);
    function advance(now: number) {
      const f = ms ? clamp((now - begin) / ms) : 1;
      track!.progress = start + (goal - start) * smooth(f);
      paintPose.current();
      if (f < 1) {
        anim.current = requestAnimationFrame(advance);
        return;
      }
      if (goal === 1) {
        setOpen(r);
        return;
      }
      branch.current = undefined;
      if (r) {
        visit(r);
        return;
      }

      inRoom(false);
      scroll.focus({ preventScroll: true });
      if (plazaAfterReturn.current) {
        plazaAfterReturn.current = false;
        returnToStart();
      }
    }
    anim.current = requestAnimationFrame(advance);
  }
  function leave() {
    if (room) props.leaveRoom();
    else visit();
  }
  function houseEntry() {
    window.dispatchEvent(new Event("city-away"));
    seek(ATRIUM);
    dismiss();
  }
  function returnToStart() {
    const reset = () => {
      arrival();
      if (sweep.current) approach(0);
    };
    if (distanceAlongWalk.current > ATRIUM) seek(ATRIUM, () => seek(0, reset), true);
    else if (distanceAlongWalk.current) seek(0, reset);
    else reset();
  }
  function backToPlaza() {
    setOpen(undefined);
    if (journey) {
      cancelCity();
      return;
    }
    if (branch.current) {
      plazaAfterReturn.current = true;
      leave();
      return;
    }
    returnToStart();
  }
  function pick(t: HouseTarget) {
    if (t === "house-sign" || t === "house-building") houseEntry();
    else if (t === "city-sign" || t === "city-building") startCity();
    else if (t === "classic-sign" || t === "classic-building") startClassic();
    else if (room === t) visit(t);
    else goRoom(t);
  }
  const actions = useRef({ backToPlaza, visit });
  actions.current = { backToPlaza, visit };
  useLayoutEffect(() => {
    if (lastPlazaRequest.current !== props.plazaRequest) {
      lastPlazaRequest.current = props.plazaRequest;
      actions.current.backToPlaza();
    }
  }, [props.plazaRequest]);
  useLayoutEffect(() => {
    if (loaded && (room || branch.current) && (!room || open!==room)) actions.current.visit(room);
  }, [room, loaded]);
  useLayoutEffect(() => {
    if (journey && loaded) {
      if (classicJourney) window.dispatchEvent(new Event("classic-approach"));
      travelMode.current = cityJourney ? "city" : "classic";
      seek(20);
    } else if (!journey && destination.current === 20 && loaded)
      seek(0, () => {
        travelMode.current = "house";
        invalidate.current();
      });
  }, [journey, loaded, cityJourney]);
  useLayoutEffect(() => {
    if (classicJourney && position >= 19.94) finishClassic();
  }, [classicJourney, position, finishClassic]);
  useLayoutEffect(() => {
    if (cityJourney && cityReady && position === 20 && loaded) finishCity();
  }, [cityJourney, cityReady, position, finishCity,loaded]);
  useLayoutEffect(() => {
    if (failed) return;
    const stage = viewport.current!,
      canvas = canvasRef.current!,
      scroll = road.current!;
    let worker: Worker | undefined,
      engine: ReturnType<typeof createHouse> | undefined,
      boot: typeof createHouse | undefined;
    let raf = 0,
      disposed = false,
      failing = false,
      pending:HouseFrame|undefined, lastShown:HouseFrame|undefined,
      generation=0,serial=0,suspended=false,
      dirty = false,
      ready = false,
      lastReply = performance.now(),
      lastTick = lastReply,
      activeMs = 0, idleMs = 0;
    let w = 0,
      h = 0,
      flash = 0,
      lastPublished = -1, lastWeather = 0,
      boomed = false,
      weather = weatherNow(state.current.night),
      previousNight = state.current.night,
      lastPaint = -100;
    // Escape must work even after a touch has left focus on the document.
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !branch.current || !state.current.active) return;
      e.preventDefault();
      e.stopPropagation();
      state.current.leaveRoom();
    };
    window.addEventListener("keydown", escape, true);
    const section=(s:number)=>s<.01?0:s<19.94?1:s<38?2:s<ATRIUM?3:4;
    let lastSection=-1,lastStats=-Infinity;
    const boxes=new WeakMap<HTMLElement,string>();
    const hit = new Map(
      Array.from(stage.querySelectorAll<HTMLButtonElement>("[data-house-target]")).map((b) => [
        b.dataset.houseTarget!,
        b,
      ]),
    );
    const fail = (e: unknown) => {
      if (failing || disposed) return;
      failing = true;
      console.warn("House renderer recovery", e);
      retireRenderer(worker);
      worker = undefined;
      if(lastShown){
        initial.current=lastShown.s;
        sweep.current=lastShown.plaza??0;
        branch.current=lastShown.visit;
        travelMode.current=lastShown.destination;
      }
      shortcut.current = lastShown?.shortcut;
      hallway.current = undefined;
      steering.current = null;
      park(Math.round(sweep.current));
      walk(false);
      setLoaded(false);
      if (attempt === 0 && (lastShown || !coldStall(e))) retry(1);
      else {
        setFailed(true);
      }
    };
    function present(reply: HouseReply, frame:HouseFrame) {
      if (!reply.ready || !reply.pose || disposed || suspended) return;
      if(!sameView(frame,w,h,state.current.night,devicePixelRatio) || frame.destination!==travelMode.current){
        queue();return;
      }
      idleMs=0;
      lastShown=frame;
      if (!ready) {
        ready = true;
        canvas.dataset.fitted = "true";
        stage.dataset.renderer = "webgl";
        stage.dataset.thread = worker ? "worker" : "main";
        setLoaded(true);

        if (document.activeElement === document.body) scroll.focus({ preventScroll: true });
        try {
          // Keep recent re-entry measurements without growing the timeline indefinitely.
          if (performance.getEntriesByName?.("house:ready").length >= 32) performance.clearMeasures("house:ready");
          performance.measure("house:ready", { start: started });
        } catch { /* Restricted User Timing must never block plaza-painted. */ }
        if(state.current.opening && !state.current.room)
          window.dispatchEvent(new Event("plaza-painted"));
        // Repaint after the compositing boundary; a stationary first scene
        // must remain visible in Safari even before the first visitor gesture.
        queue();
      }
      const pose = reply.pose;
      if (pose.z > -22 && travelMode.current === "city")
        window.dispatchEvent(new CustomEvent("plaza-view", { detail: pose }));
      setData(stage,"visit",reply.visit ?? "");
      publishPose(stage,pose,w,h);
      setData(stage,"sheltered",String(reply.sheltered));
      if (reply.weather && (reply.weather.kind!==stage.dataset.weather || lastPublished!==lastWeather)) {
        lastPublished=lastWeather;
        stage.dataset.weatherState=JSON.stringify(reply.weather);
        setData(stage,"weather",reply.weather.kind);
      }
      setData(stage,"distance",pose.s.toFixed(4));
      if (reply.stats && performance.now()-lastStats>=500) {lastStats=performance.now();stage.dataset.stats=JSON.stringify(reply.stats)}
      setData(stage,"lightning",String(flash));
      if (reply.time) stage.dataset.prepareMs = String(Math.round(reply.time));
      if (
        Math.abs(pose.s - lastPaint) > 0.045 ||
        (pose.s === destination.current && pose.s !== lastPaint)
      ) {
        lastPaint = pose.s;
        // UI changes only at a boundary or a settled destination.
        if (pose.s===destination.current || pose.s===0 || pose.s===ATRIUM ||
          nearestRoom(pose.s) || (lastSection!==section(pose.s))) setPosition(pose.s);
        lastSection=section(pose.s);
        if (travelMode.current === "house") live.current = pose.s;
      }
      for (const [key, b] of hit) {
        const rect = reply.targets?.[key as HouseTarget];
        if (b.hidden!==!rect) b.hidden = !rect;
        if (rect) {
          const [x, y, width, height] = rect;
          const box=`left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
          if (boxes.get(b)!==box) {boxes.set(b,box);b.style.cssText=box}
        }
      }
    }
    const finePointer = matchMedia("(hover:hover) and (pointer:fine)");
    function draw() {
      raf = 0;
      if (disposed || failing || suspended || document.hidden || !state.current.active || !w || !h) return;
      if (worker && pending) {dirty=true;return}
      dirty=false;
      const n = state.current.night;
      if (n !== previousNight || Date.now() - lastWeather > 5000) {
        weather = weatherNow(n);
        previousNight = n;
        lastWeather = Date.now();
      }
      const travel: Destination = travelMode.current;
      const frame: HouseFrame = {generation,serial:++serial,
        interactive: !state.current.opening,
        desktop: finePointer.matches && w > h,
        plaza: sweep.current,
        shortcut: shortcut.current,
        cityReady: state.current.cityReady,
        visit: branch.current && {...branch.current},
        s: clamp(distanceAlongWalk.current, 0, travel !== "house" ? 20 : HOUSE_END),
        destination: travel,
        w,
        h,
        dpr: devicePixelRatio,
        night: n,
        weather,
        lightning: flash,
        reduced: reduced(),
      };
      if (worker) {
        pending = frame;
        lastReply = performance.now();
        try {
          worker.postMessage(frame);
        } catch (error) {
          fail(error);
        }
      } else if (boot) {
        try {
          engine ??= boot(canvas, queue);
          present(engine.render(frame),frame);
        } catch (error) {
          fail(error);
        }
      }
    }
    function queue() {
      if (!disposed && !failing && !raf) raf = requestAnimationFrame(draw);
    }
    let started = performance.now();
    invalidate.current = queue;
    // Animation ticks already run on rAF. Avoid a second rAF just to
    // submit a pose. Only the latest pose can be pending.
    paintPose.current = () => {
      if (!worker) return queue();
      if (raf) cancelAnimationFrame(raf);
      draw();
    };
    const resize = new ResizeObserver(() => {
      if (w === stage.clientWidth && h === stage.clientHeight) return;
      w = stage.clientWidth;
      h = stage.clientHeight;
      queue();
    });
    resize.observe(stage);
    w = stage.clientWidth;
    h = stage.clientHeight;
    distanceAlongWalk.current = initial.current;
    function suspend(){
      suspended=true;
      pending=undefined;
      idleMs=activeMs=0;
      ready=false;
      delete canvas.dataset.fitted;
      delete stage.dataset.renderer;
      if(lastShown)initial.current=lastShown.s;
      setLoaded(false);
    }
    function resume(){
      suspended=false;
      idleMs=activeMs=0;
      lastTick=lastReply=started=performance.now();
      queue();
    }
    const lost = (ev: Event) => {
      ev.preventDefault();
      if(!engine)return;
      generation++;suspend();
    };
    const restored=()=>{if(engine){try{engine.restore();resume()}catch(error){fail(error)}}};
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    const visibility = () => {
      idleMs=0;lastReply = lastTick = performance.now();
      if (!document.hidden) {
        engine?.resume();worker?.postMessage({resume:true});queue();
      }
    };
    window.addEventListener("online",visibility);
    document.addEventListener("visibilitychange", visibility);
    const weatherTimer = window.setInterval(() => {
      if (document.hidden || !state.current.active) return;
      const now = performance.now();
      idleMs += Math.min(now - lastTick, 250);
      activeMs += Math.min(now - lastTick, 250);
      lastTick = now;
      if(suspended){if(activeMs>4500)fail("House context lost");return}
      if (ready && lastShown && (lastShown.s!==distanceAlongWalk.current ||
          lastShown.plaza!==sweep.current || lastShown.visit?.progress!==branch.current?.progress)){
        if(idleMs>12000 && navigator.onLine!==false)fail("House camera did not advance");
      }else if(ready)idleMs=0;
      if (
        !failing &&
        ((worker && pending && now - lastReply > (ready ? 5500 : 7500)) || (!ready && (idleMs > 12000 || activeMs > 30000)))
      ) {
        fail("House preparation timed out");
        return;
      }
      if (Date.now() - lastWeather > 5000 || previousNight !== state.current.night) {
        queue();
      }
      const pulse =
        reduced() ||
        stage.dataset.sheltered === "true" ||
        !ready ||
        state.current.cityJourney ||
        state.current.classicJourney
          ? 0
          : lightningAt(Date.now(), weather.storm);
      if (pulse > 0.005 && !boomed) {
        boomed = true;
        thunder(Date.now());
      } else if (!pulse) boomed = false;
      if (pulse !== flash) {
        flash = pulse;
        queue();
      }
    }, 125);
    const eligible = (
      attempt === 0 &&
      typeof Worker !== "undefined" &&
      typeof createImageBitmap === "function" &&
      typeof canvas.transferControlToOffscreen === "function"
    );
    async function connect(){
      const supported=eligible && await workerGraphics();
      const reconnect = waitForNetwork();
      if (reconnect) await reconnect;
      if(disposed)return;
      if(supported){
      try {
        worker =
          window.__plazaWorker ??
          new Worker(new URL("./house.worker.ts", import.meta.url), { type: "module" });
        delete window.__plazaWorker;
        worker.onerror = (e) => {
          e.preventDefault();
          fail(e.message);
        };
        worker.onmessage = ({ data }: MessageEvent<HouseReply>) => {
          if (disposed || failing) return;
          if(data.context==="lost" && data.generation!=null && data.generation>generation){
            generation=data.generation;suspend();return;
          }
          if(data.generation!==generation)return;
          if(data.context==="restored" && suspended){resume();return}
          if (data.error) {
            fail(data.error);
            return;
          }
          if (data.progress) { idleMs=0; if (!ready) lastReply=performance.now(); return; }
          if (data.courtyardLoaded) return;
          if (data.initialized || data.wake) {
            queue();
            return;
          }
          if(suspended||!pending||!currentFrame(data,generation,pending.serial))return;
          const frame=pending;
          pending = undefined;
          lastReply = performance.now();
          present(data,frame);
          if (dirty) queue();
        };
        const off = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: off }, [off]);
        queue();
      } catch (error) {
        fail(error);
      }
    } else {
      retireRenderer(window.__plazaWorker);delete window.__plazaWorker;
      loadScene("houseEngine","createHouse", () => import("./houseEngine"))
        .then((m) => {
          if (!disposed) {
            boot = m.createHouse;
            queue();
          }
        })
        .catch(fail);
    }
    }
    void connect().catch(fail);
    window.addEventListener("plaza-sync",queue);
    return () => {
      window.removeEventListener("plaza-sync",queue);
      window.removeEventListener("keydown", escape, true);
      disposed = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(anim.current);
      clearInterval(weatherTimer);
      resize.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("online",visibility);
      canvas.removeEventListener("webglcontextrestored",restored);
      canvas.removeEventListener("webglcontextlost", lost);
      retireRenderer(worker);
      engine?.destroy();
      cancelThunder();
    };
  }, [attempt, failed, live]);
  useLayoutEffect(() => {
    invalidate.current();
  }, [
    night,
    opening,
    cityReady,
    cityJourney,
    classicJourney,
    active,
    loaded,
    room,
  ]);
  const atPlaza = position < 0.01;
  const current = atPlaza ? plazaStops[stop - 1] : nearestRoom(position);
  const labels = (t: HouseTarget) =>
    t in destinationLabels
      ? destinationLabels[t as keyof typeof destinationLabels][ar ? 0 : 1]
      : roomLabels[t as HouseRoom][ar ? 0 : 1];
  const rooms = ar ? "غرف الدار" : "House rooms";
  function step(direction: number, initiated?:number) {
    if (!loaded || branch.current || room || journey || !direction) return;
    const targetStop = steering.current;
    if (targetStop !== null) {
      const reversing=(targetStop-sweep.current)*direction<0;
      const from=reversing ? (direction<0?Math.ceil(sweep.current):Math.floor(sweep.current)) : targetStop;
      const next = clamp(from + direction, 0, plazaStops.length);
      if (next !== targetStop) approach(next, initiated);
      return;
    }
    if (walking) {
      const target = hallway.current;
      if (target !== undefined) {
        const next = nextStop((target-distanceAlongWalk.current)*direction<0?distanceAlongWalk.current:target, direction);
        if (next !== undefined && next >= ATRIUM) seek(next);
      }
      return;
    }
    dismiss();
    if (atPlaza) {
      const target = clamp(stop + direction, 0, plazaStops.length);
      if (target !== stop) approach(target,initiated);
      return;
    }
    const target = nextStop(position, direction);
    if (target !== undefined) seek(target);
  }
  function gesture(dx: number, dy: number) {
    if (branch.current || room) return;
    if (journey) {
      if (dy > 56) cancelCity();
      return;
    }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      if (atPlaza && !stop && !walking) pick(dx < 0 ? "classic-sign" : "city-sign");
      else step(Math.sign(dx));
    } else if (Math.abs(dy) > 35) step(-Math.sign(dy));
  }
  const approachingRoom = room ?? nearestRoom(position);
  useLayoutEffect(() => {
    const r = approachingRoom;
    if (r !== "services" && r !== "process") return;
    const image = new Image();
    image.src = "/walk/v3/" + (r === "services" ? "site" : "idea") + ".webp";
  }, [approachingRoom]);
  const overview = atPlaza && !stop;
  const canChoose = current && !walking && !excursion && !room && !journey;
  if (failed) return (
    <div className="walk scene-recovery" dir={ar?"rtl":"ltr"}>
      <p>{ar?"تعذّر تشغيل الدار ثلاثية الأبعاد":"Unable to start the 3D house"}</p>
      <button className="retry-city" onClick={()=>{retry(0);setFailed(false)}}>
        {ar?"إعادة المحاولة":"Try again"}
      </button>
    </div>
  );
  return (
    <div
      className="house-walk walk"
      data-house-walk=""
      ref={road}
      style={{ overflowY: "hidden" }}
      data-approach={walking ? "moving" : (current ?? (atPlaza ? "plaza" : "atrium"))}
      inert={!active}
      tabIndex={0}
      aria-label={ar ? "جولة في دار طارق" : "Walk through Tarik’s House"}
      {...handlers}
      onPointerDownCapture={e=>{
        handlers.onPointerDownCapture(e);
        drag.current = {id:e.isPrimary ? e.pointerId : -1, consumed:false};
      }}
      onPointerCancelCapture={()=>{
        drag.current.id = -1;
        handlers.onPointerCancelCapture();
      }}
      onPointerMoveCapture={(e)=>{
        handlers.onPointerMoveCapture(e);
        if (e.pointerType==="mouse" && e.isPrimary && e.buttons===1 && pointer.current.cancel &&
            !room && !branch.current && !e.currentTarget.hasPointerCapture(e.pointerId)){
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const gestureState = drag.current;
        if (gestureState.id !== e.pointerId || gestureState.consumed || !e.isPrimary ||
            !e.buttons || room || branch.current || journey || !loaded ||
            (e.target as Element).closest(".house-reader")) return;
        const dx=e.clientX-pointer.current.x, dy=e.clientY-pointer.current.y;
        // Resolve vertical intent before release. Leave taps, diagonals and
        // the direct left/right shortcuts to their existing handlers.
        if (Math.abs(dy) >= 14 && Math.abs(dy) > Math.abs(dx)*1.35) {
          gestureState.consumed=true;
          step(-Math.sign(dy),e.timeStamp);
        }
      }}
      onDragStart={e=>{if(!room)e.preventDefault()}}
      onWheel={(e) => {
        if ((e.target as Element).closest(".house-reader") || branch.current || room || e.ctrlKey)
          return;
        const burst = wheel.current,
          now = performance.now();
        const delta = Math.abs(e.deltaX)>Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        const fresh=now-burst.time>85 || delta*burst.distance<0 ||
          (burst.consumed && (Math.abs(delta)>Math.max(9,burst.peak*1.8) ||
            (now-burst.time>34 && (e.deltaMode!==0||Math.abs(delta)>=80))));
        burst.peak=Math.abs(delta);
        if (fresh) {
          burst.distance = 0;
          burst.consumed = false;
        }
        burst.time = now;
        burst.distance += delta * (e.deltaMode ? 30 : 1);
        if (burst.consumed || Math.abs(burst.distance) < 12) return;
        burst.consumed = true;
        if (journey) {
          if (burst.distance < 0) cancelCity();
          return;
        }
        step(Math.sign(burst.distance),e.timeStamp);
      }}
      onPointerUpCapture={(e) => {
        if (!e.isPrimary || (e.target as Element).closest(".house-reader")) return;
        if (drag.current.id !== e.pointerId || drag.current.consumed) return;
        drag.current.id = -1;
        const a = pointer.current;
        if(e.pointerType==="mouse") {
          if(e.button!==0 || !a.cancel || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const dx=e.clientX-a.x, dy=e.clientY-a.y;
          if(journey){ if(dy>56)cancelCity();return }
          // One intentional drag = one stop, never a click on release.
          if(Math.max(Math.abs(dx),Math.abs(dy))>35)
            step(Math.sign(Math.abs(dx)>Math.abs(dy)?dx:-dy));
          return;
        }
        if (a.cancel) gesture(e.clientX - a.x, e.clientY - a.y);
      }}
      onKeyDown={(e) => {
        if (
          e.altKey ||
          e.metaKey ||
          e.ctrlKey ||
          room ||
          branch.current ||
          (e.target as Element).closest(".house-reader")
        )
          return;
        const key = e.key;
        if (journey) {
          if (key === "Escape" || key === "ArrowDown" || key === "s") cancelCity();
          return;
        }
        if (key === "Enter" && e.target === road.current) {
          e.preventDefault();
          if (canChoose) pick(current);
          return;
        }
        if (key === "Home") {
          e.preventDefault();
          backToPlaza();
          return;
        }
        const dir: Record<string, number> = {
          w: 1,
          s: -1,
          ArrowUp: 1,
          ArrowDown: -1,
          PageDown: 1,
          PageUp: -1,
          ArrowLeft: -1,
          ArrowRight: 1,
          a: -1,
          d: 1,
        };
        if (key in dir) {
          e.preventDefault();
          // A held key advances again only on a settled stop. Reversals
          // from a fresh keydown retarget the interpolated pose immediately.
          if (!loaded || (e.repeat && (walking || steering.current!==null || hallway.current!==undefined))) return;
          if (overview && !walking && ["ArrowLeft", "ArrowRight", "a", "d"].includes(key))
            pick(dir[key] < 0 ? "classic-sign" : "city-sign");
          else step(dir[key]);
        }
      }}
    >
      <div
        className="viewport house-viewport"
        ref={viewport}
        data-storefront-hint={canChoose ? "" : undefined}
        data-house-phase={
          atPlaza
            ? "arrival"
            : journey
              ? "destination-approach"
              : position < 38
                ? "garden"
                : "interior"
        }
      >
        <div className="street-arrival" role="status">
          <span className="arrival-caption">
            {ar ? "جارٍ تجهيز الدار" : "Preparing the arrival"}
          </span>
        </div>
        <canvas key={attempt} ref={canvasRef} aria-hidden="true" />
        <CityWeather active={active} />
        <div
          className="house-hit-regions"
          aria-hidden={opening || journey}
          inert={opening || journey || excursion || walking || !!room}
        >
          {[...destinations, ...houseRooms].map((t) => (
            <button
              className="house-target"
              data-house-target={t}
              key={t}
              hidden
              aria-label={labels(t)}
              onClick={(e) => {
                if (dragged(e.detail, road.current!.scrollTop)) return;
                pick(t);
              }}
            />
          ))}
        </div>
        {loaded && !opening && (
          <>
            {position === ATRIUM && !walking && !journey && !excursion && !room && (
              <nav className="atrium-choices" dir="ltr" aria-label={rooms}>
                {houseRooms.map((r) => (
                  <button key={r} onClick={() => pick(r)}>
                    {roomLabels[r][ar ? 0 : 1]}
                  </button>
                ))}
              </nav>
            )}
            {excursion || (walking && !journey) || room ? null : overview && !journey ? (
              <>
                <div className="house-arrival-controls" dir="ltr">
                  <button onClick={startClassic}>
                    <ArrowLeft />
                    <span dir={ar ? "rtl" : "ltr"}>{ar ? "معرض 26" : "Portfolio 26"}</span>
                  </button>
                  <button onClick={houseEntry}>
                    <ArrowUp />
                    <span dir={ar ? "rtl" : "ltr"}>{ar ? "دار طارق" : "Tarik’s House"}</span>
                  </button>
                  <button onClick={startCity}>
                    <span dir={ar ? "rtl" : "ltr"}>{ar ? "المدينة" : "The city"}</span>
                    <ArrowRight />
                  </button>
                </div>
                <button
                  className="plaza-forward"
                  data-walk-next=""
                  aria-label={ar ? "متابعة" : "Walk forward"}
                  onClick={() => step(1)}
                >
                  <ChevronUp />
                </button>
              </>
            ) : !journey ? (
              <>
                {canChoose && (
                  <StorefrontHint ar={ar} label={ar ? "اضغط للدخول" : "Select to enter"} />
                )}
                <div className="house-rail" data-focused={!!current} dir={ar ? "rtl" : "ltr"}>
                  <button className="house-back" onClick={backToPlaza}>
                    <CornerDownLeft />
                    {ar ? "الساحة" : "Arrival"}
                  </button>
                  <div
                    className="house-room-navigation"
                    aria-live="polite"
                    aria-label={atPlaza ? (ar ? "الساحة" : "Arrival plaza") : rooms}
                  >
                    <button
                      data-walk-previous=""
                      aria-label={ar ? "رجوع" : "Walk back"}
                      onClick={() => step(-1)}
                    >
                      <ChevronDown />
                    </button>
                    {current ? (
                      <button
                        data-enter={current}
                        className="house-read"
                        onClick={() => pick(current)}
                      >
                        {labels(current)}
                      </button>
                    ) : (
                      <span>
                        {position < 38
                          ? ar
                            ? "دار طارق"
                            : "Tarik’s House"
                          : ar
                            ? "البهو"
                            : "The atrium"}
                      </span>
                    )}
                    <button
                      aria-label={ar ? "متابعة" : "Walk forward"}
                      data-walk-next=""
                      disabled={atPlaza ? stop === plazaStops.length : position >= HOUSE_END}
                      onClick={() => step(1)}
                    >
                      <ChevronUp />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="house-transition" role="status">
                {cityJourney && position >= 19.94 && !cityReady
                  ? props.cityFailed ? (ar ? "تعذّر تشغيل المدينة" : "The city could not start") : ar
                    ? "جارٍ تجهيز المدينة"
                    : "Preparing the city"
                  : ""}
                {cityJourney && position >= 19.94 && props.cityFailed && <button onClick={props.retryCity}>{ar?"إعادة تشغيل المدينة":"Retry the city"}</button>}
                <button onClick={cancelCity}>{ar ? "رجوع" : "Back"}</button>
              </div>
            )}
            {open && !journey && (
              <HouseContent
                key={open}
                room={open}
                close={leave}
                next={(r) => {
                  goRoom(r);
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
