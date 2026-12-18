import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { camera, clamp, smooth, START, END, tenants, mark, type Visit } from "./route";
import type { Language } from "@/lib/language";
import type { createWalk, WalkFrame, WalkReply, WalkSite } from "./engine3";
import { SignatureEnd } from "./Reel";
import { CityWeather } from "./CityWeather";
import { lightningAt, weatherNow } from "./seasonalWeather";
import { thunder, cancelThunder } from "./WeatherAudio";

export const stride = 64;
type Props = {
  language: Language;
  visit: Visit;
  live: MutableRefObject<Visit>;
  active: boolean;
  tracing: boolean;
  night: boolean;
  enter: (slug: string) => void;
  dismiss: () => void;
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function District({
  language,
  visit,
  live,
  active,
  tracing,
  night,
  dismiss,
  enter,
}: Props) {
  const road = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0, s: 0, cancel: false });
  const initial = useRef(visit),
    status = useRef({ night, active, tracing }),
    invalidate = useRef<() => void>(() => {});
  // The first navigation can compile the street in parallel with the signature.
  // Keep this decision stable when the signature finishes or a shop opens.
  const [startInWorker] = useState(tracing);
  const [showArrival, setShowArrival] = useState(false);
  const arrival = useRef<HTMLImageElement>(null);
  const [retry, retryOnMain] = useState(false);
  const [fallback, fallbackToList] = useState(false);
  const [backdrop] = useState(() =>
    visit.source === "/contact" ? "contact" : visit.source === "/about" ? "about" : "",
  );
  const ar = language === "ar";
  useLayoutEffect(() => {
    // Restore the last frame the visitor actually saw. An inert scroller can
    // still receive momentum from the gesture that preceded opening a shop.
    if (active && !status.current.active && road.current && live.current.top != null)
      road.current.scrollTo({ top: live.current.top, behavior: "instant" });
    status.current = { night, active, tracing };
    if (active) invalidate.current();
    else cancelThunder();
  }, [night, active, tracing, live]);
  useLayoutEffect(() => {
    // The head already preloads the correct scene. Wait for City to apply
    // the visitor's light preference before emitting an actual image URL.
    if (startInWorker && (initial.current.distance == null || initial.current.distance === START)) setShowArrival(true);
  }, [startInWorker]);
  useLayoutEffect(() => {
    const image = arrival.current;
    if (!image) return;
    // A cached picture can finish before React attaches its load listener.
    if (image.complete && image.naturalWidth > 0) {
      image.hidden = false;
      image.dataset.ready = "true";
    } else delete image.dataset.ready;
  }, [showArrival, night]);
  useLayoutEffect(() => {
    if (fallback) return;
    const scroll = road.current!;
    const stage = scroll.querySelector<HTMLElement>(".viewport")!;
    const canvas = stage.querySelector("canvas")!;
    const end = stage.querySelector<HTMLElement>(".walk-finale")!;
    const doors = stage.querySelector<HTMLElement>(".shop-doors")!;
    const started = performance.now();
    const touch = matchMedia("(pointer: coarse)").matches;
    // Exclude project studies and galleries from the transferable scene description.
    const sites: WalkSite[] = tenants.filter(isStorefront).map(({ entry: { slug, order }, ...plot }) => ({
      ...plot,
      entry: { slug, order },
    }));
    const brands=tenants.map(({entry,zone})=>({slug:entry.slug,zone,panel:entry.panel}));
    const controls = Array.from(doors.querySelectorAll<HTMLButtonElement>("[data-door]")).map(
      (button) => ({
        button,
        plaque: button.querySelector<HTMLElement>(".plaque")!,
        tin: button.querySelector<HTMLElement>(".tin"),
        previous: undefined as NonNullable<WalkReply["doors"]>[number] | undefined,
      }),
    );
    let worker: Worker | undefined,
      pending: WalkFrame | undefined,
      queued = false,
      boot: typeof createWalk | undefined,
      engine: ReturnType<typeof createWalk> | undefined,
      id = 0,
      disposed = false,
      focus = initial.current.focus;
    let w = 0,
      h = 0;
    let weather=weatherNow(status.current.night),lastNight=status.current.night;
    let flash=0, thundered=false;
    let nextWeather=0;
    function refreshWeather() {
      if(disposed || document.hidden || !status.current.active){cancelThunder();return;}
      const now=Date.now();
      if(now>=nextWeather || lastNight!==status.current.night){
        weather=weatherNow(status.current.night); lastNight=status.current.night;nextWeather=now+5000;
        queue();
      }
      const indoors=stage.dataset.sheltered==="true" || stage.hasAttribute("data-finale") || !canvas.dataset.fitted;
      if(indoors)cancelThunder();
      const pulse= reduced() || indoors ? 0 : lightningAt(now,weather.storm);
      if(pulse>.005 && !thundered){thundered=true;thunder(now);}
      else if(pulse===0)thundered=false;
      if(pulse!==flash){flash=pulse;queue();}
    }
    const weatherTimer=window.setInterval(refreshWeather,125);
    function fail(error: unknown) {
      if (disposed) return;
      console.warn("City rendering unavailable", error);
      fallbackToList(true);
    }
    // Keep the usual timeout for a stalled download. On slow graphics drivers
    // the worker can still be drawing the first frame after the picture is ready.
    // Give that draw a bounded grace period while the menu stays interactive.
    function timeout() {
      if (!disposed && !canvas.dataset.fitted) fail(new Error("Street loading timed out"));
    }
    let deadline = window.setTimeout(() => {
      if (disposed || canvas.dataset.fitted) return;
      const image = arrival.current;
      if (worker && image?.complete && image.naturalWidth > 0)
        deadline = window.setTimeout(timeout, 15000);
      else timeout();
    }, (initial.current.distance != null && initial.current.distance !== START ? 50000 : 17500));
    function present({ doors: visible, timings, pose, framing, stats }: WalkReply, frame: WalkFrame) {
      // Acknowledge the actual painted frame, not where the user has scrolled
      // in the meantime. This keeps the touch regions attached to their shops.
      if (!visible || disposed) return;
      if (timings) {
        for (const [name, { at, duration }] of Object.entries(timings)) {
          performance.measure("city:" + name, {
            start: Math.max(0, at - performance.timeOrigin),
            duration,
          });
        }
        performance.measure("city:ready", { start: started });
        stage.dataset.thread = worker ? "worker" : "main";
        stage.dataset.renderer = "webgl";
        canvas.dataset.fitted = "true";
        window.clearTimeout(deadline);
      }
      if (!status.current.active) return;
      const painted = pose ?? frame.p;
      stage.dataset.framing = framing ? JSON.stringify(framing) : "";
      stage.dataset.camera = JSON.stringify(painted);
      stage.dataset.sheltered=String(Boolean((painted as {inGallery?:boolean}).inGallery));
      stage.dataset.weather=frame.weather.kind;
      stage.dataset.weatherState=JSON.stringify(frame.weather);
      stage.dataset.lightning=String(frame.lightning);
      if(stats)stage.dataset.renderStats=JSON.stringify(stats);
      stage.dataset.distance = painted.s.toFixed(4);
      live.current = { districtPath:trip, distance:painted.s, yaw:painted.yaw, top:fromRoad(painted.s)*stride };
      // Reveal the approved closing content as the painted camera sees the
      // signature monument. No additional scroll or timed navigation lock.
      const fade = smooth((painted.s - (END - 6)) / 6);
      end.style.setProperty("--finale-progress", String(fade));
      end.style.setProperty("--finale-sign", String(smooth((painted.s-(END-4.8))/4.8)));
      end.style.opacity = fade ? String(fade) : "";
      end.style.visibility = fade ? "visible" : "";
      end.setAttribute("aria-hidden", String(fade < .6));
      end.inert = fade < .6;
      stage.toggleAttribute("data-finale", fade >= .6);
      doors.inert = fade >= .6;
      stage.dataset.zone = painted.zone;
      for (const [index, { button }] of controls.entries()) {
        if (!button.hidden && !visible.some((door) => door.index === index)) button.hidden = true;
      }
      for (const door of visible) {
        const { button, plaque, tin, previous } = controls[door.index];
        if (previous?.box !== door.box) button.style.cssText = door.box;
        if (previous?.plaque !== door.plaque) plaque.style.cssText = door.plaque;
        if (tin && door.tin && previous?.tin !== door.tin) tin.style.cssText = door.tin;
        if (button.hidden) button.hidden = false;
        controls[door.index].previous = door;
      }
      if (focus) {
        stage
          .querySelector<HTMLButtonElement>('[data-door="' + focus + '"]')
          ?.focus({ preventScroll: true });
        focus = undefined;
      }
    }
    function render() {
      id = 0;
      if (disposed || !status.current.active || document.hidden || !w || !h) return;
      const s = Math.min(END, Math.max(START, toRoad(scroll.scrollTop / stride)));
      const p = camera(s, w, h); survey(p,w,h);
      if(lastNight!==status.current.night || Date.now()>=nextWeather){weather=weatherNow(status.current.night);lastNight=status.current.night;nextWeather=Date.now()+5000;}
      const frame: WalkFrame = {
        p,
        w,
        h,
        night: status.current.night,
        dpr: devicePixelRatio,
        reduced: reduced(),
        weather,
        lightning: reduced() || (p as {inGallery?:boolean}).inGallery ? 0 : flash,
      };
      if (worker) {
        // Bound the message queue to a single outstanding render. Read the
        // latest scroll offset once it returns instead of replaying old input.
        if (pending) {
          queued = true;
          return;
        }
        pending = frame;
        worker.postMessage(frame);
      } else if (boot) {
        if (status.current.tracing) return;
        try {
          engine ??= boot(canvas, sites, touch, queue, brands);
          const result = engine.render(frame);
          if (result) present(result, frame);
        } catch (error) {
          fail(error);
          return;
        }
      }
      if (import.meta.env.DEV)
        (
          window as Window & {
            __walkAudit?: {
              sample: (s: number, z: string, inside: boolean) => void;
            };
          }
        ).__walkAudit?.sample(clamp(s / END), p.zone, !!document.querySelector(".showroom"));
    }
    function queue() {
      if (!disposed && !id) id = requestAnimationFrame(render);
    }
    function size() {
      w = stage.clientWidth;
      h = stage.clientHeight;
      queue();
    }
    invalidate.current = queue;
    restoreTrip(initial.current.distance ?? START, (initial.current as any).districtPath); scroll.scrollTop=fromRoad(initial.current.distance ?? START)*stride;
    const obs = new ResizeObserver(size);
    obs.observe(stage);
    size();
    scroll.addEventListener("scroll", queue, { passive: true });
    document.addEventListener("visibilitychange", queue);
    canvas.addEventListener("webglcontextlost", fail);
    function retryWithFreshCanvas() {
      if (disposed) return;
      worker?.terminate();
      worker = undefined;
      // A canvas transferred offscreen cannot be reused by the main thread.
      retryOnMain(true);
    }
    if (
      !retry &&
      typeof Worker !== "undefined" &&
      typeof createImageBitmap === "function" &&
      typeof canvas.transferControlToOffscreen === "function"
    ) {
      try {
        const early = window as Window & { __walkWorker?: Worker };
        worker =
          early.__walkWorker ??
          new Worker(new URL("./walk.worker.ts", import.meta.url), { type: "module" });
        delete early.__walkWorker;
        worker.onerror = (event) => {
          event.preventDefault();
          retryWithFreshCanvas();
        };
        worker.onmessage = ({ data }: MessageEvent<WalkReply>) => {
          if (disposed || !worker) return;
          if (data.error) {
            if (canvas.dataset.fitted) fail(data.error);
            else retryWithFreshCanvas();
            return;
          }
          if (data.wake) {
            queue();
            return;
          }
          if (pending) present(data, pending);
          pending = undefined;
          if (queued) {
            queued = false;
            queue();
          }
        };
        const offscreen = canvas.transferControlToOffscreen();
        worker.postMessage({ canvas: offscreen, sites, touch, brands }, [offscreen]);
      } catch {
        retryWithFreshCanvas();
      }
    } else {
      import("./engine3")
        .then(({ createWalk }) => {
          if (disposed) return;
          boot = createWalk;
          queue();
        })
        .catch(fail);
    }
    return () => {
      disposed = true;
      window.clearTimeout(deadline);
      obs.disconnect();
      scroll.removeEventListener("scroll", queue);
      window.clearInterval(weatherTimer);
      cancelThunder();
      canvas.removeEventListener("webglcontextlost", fail);
      document.removeEventListener("visibilitychange", queue);
      cancelAnimationFrame(id);
      worker?.terminate();
      engine?.destroy();
    };
  }, [live, fallback, startInWorker, retry]);
  if (fallback)
    return (
      <div className="walk accessible-city" dir={ar ? "rtl" : "ltr"} inert={!active}>
        <section aria-label={ar ? "الأعمال" : "Work"}>
          {tenants.map(({ entry, at }) => (
            <button
              key={entry.slug}
              onClick={() => {
                live.current = { distance: at - 9 };
                enter(entry.slug);
              }}
            >
              <img className={entry.panel} src={mark(entry.slug)} alt="" loading="lazy" />
              <bdi>{entry.name}</bdi>
            </button>
          ))}
        </section>
        <SignatureEnd ar={ar} />
      </div>
    );
  return (
    <div
      className="walk"
      ref={road}
      inert={!active}
      data-stride={stride}
      tabIndex={0}
      aria-label={ar ? "المدينة" : "City"}
      onWheel={dismiss}
      onTouchMove={dismiss}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        const delta: Record<string, number> = {
          ArrowUp: -95,
          ArrowDown: 95,
          PageDown: 510,
          PageUp: -510,
          Home: -1e6,
          End: 1e6,
        };
        if (e.key in delta) {
          e.preventDefault();
          dismiss();
          if (road.current?.querySelector("canvas[data-fitted]"))
            road.current.scrollBy({ top: delta[e.key] });
        }
      }}
      onPointerDownCapture={(e) => {
        pointer.current = {
          x: e.clientX,
          y: e.clientY,
          s: road.current!.scrollTop,
          cancel: !e.isPrimary,
        };
      }}
      onPointerMoveCapture={(e) => {
        const a = pointer.current;
        if (Math.hypot(a.x - e.clientX, a.y - e.clientY) > 9) a.cancel = true;
      }}
      onPointerCancelCapture={() => {
        pointer.current.cancel = true;
      }}
    >
      <div className="viewport" data-end={END}>
        <div className="street-arrival" data-from={backdrop} role="status">
          <span className="arrival-caption" dir={ar ? "rtl" : "ltr"}>
            {ar ? "جارٍ تجهيز المدينة" : "Preparing the city"}
          </span>
          {showArrival && (
            <picture>
              <source
                media="(aspect-ratio < 2/5)"
                srcSet={`/opening/first/gate-narrow-${night ? "night" : "day"}.webp`}
              />
              <source
                media="(aspect-ratio >= 3/5) and (aspect-ratio < 1/1)"
                srcSet={`/opening/first/gate-tablet-${night ? "night" : "day"}.webp`}
              />
              <source
                media="(aspect-ratio < 1/1)"
                srcSet={`/opening/first/gate-upright-${night ? "night" : "day"}.webp`}
              />
              <source
                media="(max-height: 504px)"
                srcSet={`/opening/first/gate-wide-${night ? "night" : "day"}.webp`}
              />
              <img
                ref={arrival}
                alt=""
                decoding="async"
                fetchPriority="high"
                src={`/opening/first/gate-landscape-${night ? "night" : "day"}.webp`}
                onLoad={(event) => {
                  event.currentTarget.hidden = false;
                  event.currentTarget.dataset.ready = "true";
                }}
                onError={(event) => {
                  event.currentTarget.hidden = true;
                  delete event.currentTarget.dataset.ready;
                  invalidate.current();
                }}
              />
            </picture>
          )}
        </div>
        <canvas key={retry ? "retry" : "first"} aria-hidden="true" />
        <CityWeather active={active && !tracing} night={night} />
        <Seafront {...{ar,enter,active}} />
        <div className="shop-doors">
          {tenants.filter(isStorefront).map(({ entry, at }) => (
            <button
              key={entry.slug}
              hidden
              data-door={entry.slug}
              data-at={at}
              aria-label={entry.name}
              onClick={(e) => {
                const a = pointer.current;
                if (e.detail && (a.cancel || Math.abs(road.current!.scrollTop - a.s) > 5)) return;
                enter(entry.slug);
              }}
            >
              <span className="plaque">
                <img src={mark(entry.slug)} loading="lazy" alt="" draggable={false} />
              </span>
              {entry.slug === "sip" && (
                <img className="tin" src="/walk/can.webp" alt="" loading="lazy" draggable={false} />
              )}
            </button>
          ))}
        </div>
        <SignatureEnd ar={ar} />
      </div>
      <div aria-hidden style={{ height: fromRoad(END)*stride }} />
    </div>
  );
}

import {Seafront} from "./Seafront";
import {isStorefront,survey,restoreTrip,trip,fromRoad,toRoad} from "./Blocks";
