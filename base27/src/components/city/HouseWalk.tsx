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

import { stride } from "./District";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const destinationLabels = {
  "classic-sign": ["معرض الأعمال", "Portfolio 26"],
  "classic-building": ["دخول معرض الأعمال", "Enter Portfolio 26"],
  "house-sign": ["دار طارق", "TARIK’S HOUSE"],
  "city-sign": ["المدينة", "THE CITY"],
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
    [fallback, setFallback] = useState(false),
    [loaded, setLoaded] = useState(false),
    [position, setPosition] = useState(initialRoom ? 48 : live.current),
    [open, setOpen] = useState<HouseRoom | undefined>();
  const state = useRef(props);
  state.current = props;
  const anim = useRef(0),
    invalidate = useRef(() => {}),
    branch = useRef<Excursion | undefined>(
      initialRoom ? { room: initialRoom, progress: 1 } : undefined,
    );
  const [facing, face] = useState(0);
  const [excursion, inRoom] = useState(!!initialRoom);
  const plazaAfterReturn = useRef(false);
  const pointer = useRef({ x: 0, y: 0, top: 0, moved: false });
  const lateral = useRef(0),
    aim = useRef(0);
  const travelMode = useRef<Destination>("house");
  const initial = useRef(initialRoom ? 48 : live.current);
  const destination = useRef(0);
  // The compositor may round a programmatic scroll by one CSS pixel when
  // a touch fling has just ended. Park only an explicitly completed seek.
  const settled = useRef<number | undefined>(undefined);
  const lastPlazaRequest = useRef(props.plazaRequest);
  function seek(s: number, done?: () => void) {
    cancelAnimationFrame(anim.current);
    setOpen(undefined);
    settled.current = undefined;
    destination.current = s;
    const scroll = road.current;
    if (!scroll) {
      done?.();
      return;
    }
    const from = scroll.scrollTop / stride,
      distance = Math.abs(s - from),
      time = reduced()
        ? 0
        : Math.min(5500, Math.max(650, distance * (travelMode.current === "house" ? 98 : 158)));
    const begin = performance.now();
    function tick(now: number) {
      const f = time ? clamp((now - begin) / time) : 1;
      if (f === 1) settled.current = s;
      scroll!.scrollTop = (f === 1 ? s : from + (s - from) * smooth(f)) * stride;
      invalidate.current();
      if (f < 1) anim.current = requestAnimationFrame(tick);
      else done?.();
    }
    anim.current = requestAnimationFrame(tick);
  }
  // Leave native scroll parked at the exact departure point while following a
  // room spur. Reversing uses the same parameter, including interrupted trips.
  function visit(r?: HouseRoom) {
    cancelAnimationFrame(anim.current);
    setOpen(undefined);
    const scroll = road.current!;
    if (!branch.current && r) {
      const parked = scroll.scrollTop;
      scroll.style.overflowY = "hidden";
      scroll.scrollTop = parked;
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
      : Math.abs(goal - start) * (scroll.scrollTop <= stride * 51 ? 1850 : 1350);
    function advance(now: number) {
      const f = ms ? clamp((now - begin) / ms) : 1;
      track!.progress = start + (goal - start) * smooth(f);
      invalidate.current();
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
      scroll.style.removeProperty("overflow-y");
      inRoom(false);
      scroll.focus({ preventScroll: true });
      if (plazaAfterReturn.current) {
        plazaAfterReturn.current = false;
        seek(0, arrival);
      }
    }
    anim.current = requestAnimationFrame(advance);
  }
  function leave() {
    if (room) props.leaveRoom();
    else visit();
  }
  function houseEntry() {
    seek(48);
    dismiss();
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
    seek(0, arrival);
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
    if (loaded && (room || branch.current)) actions.current.visit(room);
  }, [room, loaded]);
  useLayoutEffect(() => {
    if (journey && loaded) {
      aim.current = 0;
      face(0);
      travelMode.current = cityJourney ? "city" : "classic";
      road.current!.scrollTop = 0;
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
    if (cityJourney && cityReady && position >= 19.94) finishCity();
  }, [cityJourney, cityReady, position, finishCity]);
  useLayoutEffect(() => {
    if (fallback) return;
    const stage = viewport.current!,
      canvas = canvasRef.current!,
      scroll = road.current!;
    let worker: Worker | undefined,
      engine: ReturnType<typeof createHouse> | undefined,
      boot: typeof createHouse | undefined;
    let raf = 0,
      disposed = false,
      failing = false,
      pending = false,
      dirty = false,
      ready = false,
      lastReply = performance.now(),
      lastTick = lastReply,
      activeMs = 0;
    let w = 0,
      h = 0,
      flash = 0,
      lastWeather = 0,
      boomed = false,
      weather = weatherNow(state.current.night),
      previousNight = state.current.night,
      lastPaint = -100;
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Escape must work even after a touch has left focus on the document.
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !branch.current || !state.current.active) return;
      e.preventDefault();
      e.stopPropagation();
      state.current.leaveRoom();
    };
    window.addEventListener("keydown", escape, true);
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
      worker?.terminate();
      worker = undefined;
      initial.current = scroll.scrollTop / stride;
      setLoaded(false);
      if (attempt === 0) retry(1);
      else {
        setFallback(true);
        if (state.current.room) setOpen(state.current.room);
      }
    };
    function present(reply: HouseReply) {
      if (!reply.ready || !reply.pose || disposed) return;
      if (!ready) {
        ready = true;
        canvas.dataset.fitted = "true";
        stage.dataset.renderer = "webgl";
        stage.dataset.thread = worker ? "worker" : "main";
        setLoaded(true);
        if (document.activeElement === document.body) scroll.focus({ preventScroll: true });
        performance.measure("house:ready", { start: started });
        // Repaint after the compositing boundary; a stationary first scene
        // must remain visible in Safari even before the first visitor gesture.
        queue();
        timers.push(setTimeout(queue, 150), setTimeout(queue, 450));
      }
      const pose = reply.pose;
      if (pose.z > -22 && (travelMode.current === "city" || pose.s < 14))
        window.dispatchEvent(new CustomEvent("plaza-view", { detail: pose }));
      stage.dataset.visit = reply.visit ?? "";
      stage.dataset.camera = JSON.stringify(pose);
      stage.dataset.sheltered = String(reply.sheltered);
      stage.dataset.weatherState = JSON.stringify(reply.weather);
      stage.dataset.weather = reply.weather?.kind;
      stage.dataset.distance = pose.s.toFixed(4);
      stage.dataset.stats = JSON.stringify(reply.stats);
      stage.dataset.lightning = String(flash);
      if (reply.time) stage.dataset.prepareMs = String(Math.round(reply.time));
      if (
        Math.abs(pose.s - lastPaint) > 0.045 ||
        (pose.s === settled.current && pose.s !== lastPaint)
      ) {
        lastPaint = pose.s;
        setPosition(pose.s);
        if (travelMode.current === "house") live.current = pose.s;
      }
      for (const [key, b] of hit) {
        const rect = reply.targets?.[key as HouseTarget];
        b.hidden = !rect;
        if (rect) {
          const [x, y, width, height] = rect;
          b.style.cssText = `left:${x}px;top:${y}px;width:${width}px;height:${height}px`;
        }
      }
    }
    function draw() {
      raf = 0;
      if (disposed || failing || document.hidden || !state.current.active || !w || !h) return;
      const n = state.current.night;
      if (n !== previousNight || Date.now() - lastWeather > 5000) {
        weather = weatherNow(n);
        previousNight = n;
        lastWeather = Date.now();
      }
      const travel: Destination = travelMode.current;
      const top = scroll.scrollTop;
      if (top / stride > 20 && top / stride < 38 && aim.current !== 0) {
        aim.current = 0;
        face(0);
      }
      if (settled.current !== undefined && Math.abs(top - settled.current * stride) > 1)
        settled.current = undefined;
      const drift = aim.current - lateral.current;
      lateral.current += Math.abs(drift) < 0.002 ? drift : drift * 0.19;
      if (Math.abs(drift) > 0.002) queue();
      const frame: HouseFrame = {
        lateral: lateral.current,
        cityReady: state.current.cityReady,
        visit: branch.current,
        s: clamp(settled.current ?? top / stride, 0, travel !== "house" ? 20 : HOUSE_END),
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
        if (pending) {
          dirty = true;
          return;
        }
        pending = true;
        lastReply = performance.now();
        try {
          worker.postMessage(frame);
        } catch (error) {
          fail(error);
        }
      } else if (boot) {
        if (state.current.opening && attempt > 0) return;
        try {
          engine ??= boot(canvas, queue);
          present(engine.render(frame));
        } catch (error) {
          fail(error);
        }
      }
    }
    function queue() {
      if (!disposed && !failing && !raf) raf = requestAnimationFrame(draw);
    }
    const started = performance.now();
    invalidate.current = queue;
    const resize = new ResizeObserver(() => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      queue();
    });
    resize.observe(stage);
    w = stage.clientWidth;
    h = stage.clientHeight;
    scroll.scrollTop = initial.current * stride;
    scroll.addEventListener("scroll", queue, { passive: true });
    const lost = (ev: Event) => {
      ev.preventDefault();
      fail("WebGL context lost");
    };
    canvas.addEventListener("webglcontextlost", lost);
    const visibility = () => {
      lastReply = lastTick = performance.now();
      if (!document.hidden) queue();
    };
    document.addEventListener("visibilitychange", visibility);
    const weatherTimer = window.setInterval(() => {
      if (document.hidden || !state.current.active) return;
      const now = performance.now();
      activeMs += Math.min(now - lastTick, 250);
      lastTick = now;
      if (
        !failing &&
        ((worker && pending && now - lastReply > 5500) || (!ready && activeMs > 16000))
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
    if (
      attempt === 0 &&
      typeof Worker !== "undefined" &&
      typeof createImageBitmap === "function" &&
      typeof canvas.transferControlToOffscreen === "function"
    ) {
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
          if (data.error) {
            fail(data.error);
            return;
          }
          if (data.initialized || data.wake) {
            queue();
            return;
          }
          pending = false;
          lastReply = performance.now();
          present(data);
          if (dirty) {
            dirty = false;
            queue();
          }
        };
        const off = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: off }, [off]);
        queue();
      } catch (error) {
        fail(error);
      }
    } else
      import("./houseEngine")
        .then((m) => {
          if (!disposed) {
            boot = m.createHouse;
            queue();
          }
        })
        .catch(fail);
    return () => {
      window.removeEventListener("keydown", escape, true);
      disposed = true;
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(anim.current);
      clearInterval(weatherTimer);
      resize.disconnect();
      scroll.removeEventListener("scroll", queue);
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("webglcontextlost", lost);
      worker?.terminate();
      engine?.destroy();
      cancelThunder();
    };
  }, [attempt, fallback, live]);
  useLayoutEffect(() => {
    invalidate.current();
  }, [night, opening, cityReady, cityJourney, classicJourney, active]);
  const current = nearestRoom(position, facing);
  const atPlaza = position < 0.85;
  const labels = (t: HouseTarget) =>
    t in destinationLabels
      ? destinationLabels[t as keyof typeof destinationLabels][ar ? 0 : 1]
      : roomLabels[t as HouseRoom][ar ? 0 : 1];
  const rooms = ar ? "غرف الدار" : "House rooms";
  function turn(direction: number) {
    if (atPlaza) {
      if (direction < 0) startClassic();
      else startCity();
      return;
    }
    if (position > 42 || position < 16) {
      aim.current = clamp(aim.current + direction * 0.5, -1, 1);
      face(aim.current);
      invalidate.current();
    }
  }
  function step(direction: number) {
    const stops = [0, 26, 48, HOUSE_END];
    const s =
      direction > 0
        ? stops.find((s) => s > position + 1)
        : [...stops].reverse().find((s) => s < position - 1);
    if (s != null) seek(s);
  }
  if (fallback)
    return (
      <div className="house-fallback accessible-city" dir={ar ? "rtl" : "ltr"}>
        <h1>{ar ? "دار طارق" : "Tarik’s House"}</h1>
        <button
          onClick={() => {
            initial.current = live.current;
            setFallback(false);
            retry(0);
          }}
        >
          {ar ? "إعادة تشغيل الدار" : "Retry the house"}
        </button>
        <button onClick={finishClassic}>{ar ? "معرض الأعمال 26" : "Portfolio 26"}</button>
        <button onClick={startCity}>{ar ? "دخول المدينة" : "Enter the city"}</button>
        {houseRooms.map((r) => (
          <button key={r} onClick={() => setOpen(r)}>
            {roomLabels[r][ar ? 0 : 1]}
          </button>
        ))}
        {open && (
          <HouseContent key={open} room={open} close={() => setOpen(undefined)} next={setOpen} />
        )}
        {cityJourney && cityReady && (
          <button onClick={finishCity}>{ar ? "متابعة" : "Continue"}</button>
        )}
      </div>
    );
  return (
    <div
      className="house-walk walk"
      data-house-walk=""
      data-stride={stride}
      ref={road}
      style={{ overflowY: excursion || journey ? "hidden" : undefined }}
      inert={!active}
      tabIndex={0}
      aria-label={ar ? "جولة في دار طارق" : "Walk through Tarik’s House"}
      onWheel={(e) => {
        if ((e.target as Element).closest(".house-reader")) return;
        if (journey || branch.current) {
          if (e.deltaY < -12) {
            if (journey) cancelCity();
            else if (room) leave();
          }
          return;
        }
        dismiss();
        cancelAnimationFrame(anim.current);
        if (open) setOpen(undefined);
      }}
      onTouchEnd={(e) => {
        if (!e.changedTouches.length || (e.target as Element).closest(".house-reader")) return;
        if (branch.current || journey) {
          if (e.changedTouches[0].clientY - pointer.current.y > 56) {
            if (journey) cancelCity();
            else if (room) leave();
          }
          return;
        }
        const t = e.changedTouches[0],
          a = pointer.current,
          dx = t.clientX - a.x,
          dy = t.clientY - a.y;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          turn(Math.sign(dx));
        }
      }}
      onTouchStart={(e) => {
        if (e.touches.length === 1) {
          const t = e.touches[0];
          pointer.current = {
            x: t.clientX,
            y: t.clientY,
            top: road.current!.scrollTop,
            moved: false,
          };
        }
      }}
      onTouchMove={(e) => {
        if (journey || branch.current || (e.target as Element).closest(".house-reader")) return;
        dismiss();
        cancelAnimationFrame(anim.current);
      }}
      onPointerCancelCapture={() => {
        pointer.current.moved = true;
      }}
      onPointerDownCapture={(e) => {
        pointer.current = {
          x: e.clientX,
          y: e.clientY,
          top: road.current!.scrollTop,
          moved: !e.isPrimary,
        };
      }}
      onPointerUpCapture={(e) => {
        if (e.pointerType !== "touch" && !branch.current && !journey && pointer.current.moved) {
          const dx = e.clientX - pointer.current.x,
            dy = e.clientY - pointer.current.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.35) {
            turn(Math.sign(dx));
          }
        }
      }}
      onPointerMoveCapture={(e) => {
        if (Math.hypot(e.clientX - pointer.current.x, e.clientY - pointer.current.y) > 9)
          pointer.current.moved = true;
      }}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        if (branch.current || journey) {
          if (e.key === "ArrowDown" || e.key === "s") {
            e.preventDefault();
            if (journey) cancelCity();
            else leave();
          }
          return;
        }
        if (e.key === "ArrowLeft" || e.key === "a") {
          e.preventDefault();
          turn(-1);
          return;
        }
        if (e.key === "ArrowRight" || e.key === "d") {
          e.preventDefault();
          turn(1);
          return;
        }
        if (e.key === "Enter" && e.target === road.current) {
          if (current) goRoom(current);
          else if (position < 44) houseEntry();
          return;
        }
        const delta: Record<string, number> = {
          w: 150,
          s: -150,
          ArrowUp: 150,
          ArrowDown: -150,
          PageDown: 510,
          PageUp: -510,
          Home: -1e6,
          End: 1e6,
        };
        if (e.key in delta) {
          e.preventDefault();
          dismiss();
          cancelAnimationFrame(anim.current);
          road.current?.scrollBy({ top: delta[e.key] });
        }
      }}
    >
      <div
        className="viewport house-viewport"
        ref={viewport}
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
          inert={opening || journey || excursion}
        >
          {[...destinations, ...houseRooms].map((t) => (
            <button
              className="house-target"
              data-house-target={t}
              key={t}
              hidden
              aria-label={labels(t)}
              onClick={(e) => {
                if (
                  e.detail &&
                  (pointer.current.moved ||
                    Math.abs(road.current!.scrollTop - pointer.current.top) > 5)
                )
                  return;
                pick(t);
              }}
            />
          ))}
        </div>
        {loaded && !opening && (
          <>
            {position >= 44 && !journey && !excursion && (
              <nav className="atrium-choices" dir="ltr" aria-label={rooms}>
                {houseRooms.map((r) => (
                  <button key={r} onClick={() => pick(r)}>
                    {roomLabels[r][ar ? 0 : 1]}
                  </button>
                ))}
              </nav>
            )}
            {excursion ? null : atPlaza && !journey ? (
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
            ) : !journey ? (
              <div className="house-rail" dir={ar ? "rtl" : "ltr"}>
                <button className="house-back" onClick={backToPlaza}>
                  <CornerDownLeft />
                  {ar ? "الساحة" : "Arrival"}
                </button>
                <div className="house-room-navigation" aria-label={rooms}>
                  <button aria-label={ar ? "رجوع" : "Walk back"} onClick={() => step(-1)}>
                    <ChevronDown />
                  </button>
                  {current ? (
                    <button className="house-read" onClick={() => pick(current)}>
                      {roomLabels[current][ar ? 0 : 1]}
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
                    disabled={position >= HOUSE_END - 0.5}
                    onClick={() => step(1)}
                  >
                    <ChevronUp />
                  </button>
                </div>
                <button
                  onClick={() => {
                    seek(0, () => {
                      arrival();
                    });
                  }}
                  aria-label={ar ? "العودة للمدخل" : "Return to entrance"}
                >
                  <ArrowUp />
                </button>
              </div>
            ) : (
              <div className="house-transition" role="status">
                {cityJourney && position >= 19.94 && !cityReady
                  ? ar
                    ? "جارٍ تجهيز المدينة"
                    : "Preparing the city"
                  : ""}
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
      <div aria-hidden="true" style={{ height: (journey ? 20 : HOUSE_END) * stride }} />
    </div>
  );
}
