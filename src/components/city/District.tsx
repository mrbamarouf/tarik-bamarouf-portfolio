import { useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { camera, clamp, smooth, START, END, districts, tenants, mark, type Visit } from "./route";
import type { Language } from "@/lib/language";
import type { createWalk } from "./engine3";
import { SignatureEnd } from "./Reel";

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
export function District({ language, visit, live, active, tracing, night, dismiss, enter }: Props) {
  const road = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0, s: 0, cancel: false });
  const initial = useRef(visit),
    status = useRef({ night, active, tracing }),
    invalidate = useRef<() => void>(() => {});
  const [fallback, fallbackToList] = useState(false);
  const [backdrop] = useState(() =>
    visit.source === "/contact" ? "contact" : visit.source === "/about" ? "about" : "",
  );
  const ar = language === "ar";
  function jump(at: number) {
    dismiss();
    road.current?.scrollTo({
      top: (at - START) * stride,
      behavior: reduced() ? "instant" : "smooth",
    });
  }
  useLayoutEffect(() => {
    // Restore the last frame the visitor actually saw. An inert scroller can
    // still receive momentum from the gesture that preceded opening a shop.
    if (active && !status.current.active && road.current && live.current.top != null)
      road.current.scrollTo({ top: live.current.top, behavior: "instant" });
    status.current = { night, active, tracing };
    if (active) invalidate.current();
  }, [night, active, tracing, live]);
  useLayoutEffect(() => {
    if (fallback) return;
    const scroll = road.current!;
    const stage = scroll.querySelector<HTMLElement>(".viewport")!;
    const canvas = stage.querySelector("canvas")!;
    const end = stage.querySelector<HTMLElement>(".walk-finale")!;
    const doors = stage.querySelector<HTMLElement>(".shop-doors")!;
    const nav = Array.from(stage.querySelectorAll<HTMLButtonElement>(".miles button"));
    let boot: typeof createWalk | undefined,
      engine: ReturnType<typeof createWalk> | undefined,
      id = 0,
      disposed = false,
      focus = initial.current.focus;
    let w = 0,
      h = 0;
    function fail(error: unknown) {
      if (disposed) return;
      console.warn("City rendering unavailable", error);
      fallbackToList(true);
    }
    // Keep the directory usable even if a request stalls without an error.
    const deadline = window.setTimeout(() => {
      if (!disposed && !canvas.dataset.fitted) fail(new Error("Street loading timed out"));
    }, 8500);
    function render() {
      id = 0;
      if (disposed || !status.current.active || document.hidden || !w || !h) return;
      const s = Math.min(END, Math.max(START, scroll.scrollTop / stride + START));
      const p = camera(s, w, h);
      live.current = { distance: s, yaw: p.yaw, top: scroll.scrollTop };
      stage.dataset.distance = s.toFixed(4);
      stage.dataset.zone = p.zone;
      // The signature arrives in the same scroll gesture as the last turn.
      const fade = smooth((s - (END - 1.5)) / 1.5);
      if (fade || end.style.opacity) {
        end.style.opacity = fade ? String(fade) : "";
        end.style.visibility = fade ? "visible" : "";
        end.setAttribute("aria-hidden", String(fade < 0.6));
        stage.toggleAttribute("data-finale", fade >= 0.6);
        doors.inert = fade >= 0.6;
      }
      nav.forEach((node) =>
        node.setAttribute(
          "aria-current",
          s >= 0 && node.dataset.zone === p.zone ? "location" : "false",
        ),
      );
      // Fetch Three immediately, but keep shader compilation and geometry
      // construction off the critical path of the hand-written signature.
      if (!engine && boot && !status.current.tracing) {
        try {
          engine = boot(canvas, stage, queue);
          queue();
        } catch (e) {
          fail(e);
        }
        return;
      }
      if (engine) {
        try {
          engine.render(p, w, h, status.current.night);
        } catch (e) {
          fail(e);
          return;
        }
        stage.dataset.renderer = "webgl";
        if (canvas.dataset.fitted) window.clearTimeout(deadline);
        if (focus) {
          stage
            .querySelector<HTMLButtonElement>('[data-door="' + focus + '"]')
            ?.focus({ preventScroll: true });
          focus = undefined;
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
    scroll.scrollTop = ((initial.current.distance ?? START) - START) * stride;
    const obs = new ResizeObserver(size);
    obs.observe(stage);
    size();
    scroll.addEventListener("scroll", queue, { passive: true });
    document.addEventListener("visibilitychange", queue);
    canvas.addEventListener("webglcontextlost", fail);
    import("./engine3")
      .then(({ createWalk }) => {
        if (disposed) return;
        boot = createWalk;
        queue();
      })
      .catch(fail);
    return () => {
      disposed = true;
      window.clearTimeout(deadline);
      obs.disconnect();
      scroll.removeEventListener("scroll", queue);
      canvas.removeEventListener("webglcontextlost", fail);
      document.removeEventListener("visibilitychange", queue);
      cancelAnimationFrame(id);
      engine?.destroy();
    };
  }, [live, fallback]);
  if (fallback)
    return (
      <div className="walk accessible-city" dir={ar ? "rtl" : "ltr"} inert={!active}>
        {districts.map((d) => (
          <section key={d.key}>
            <h2>{d[language]}</h2>
            {tenants
              .filter((t) => t.zone === d.key)
              .map(({ entry, at }) => (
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
        ))}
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
          road.current!.scrollBy({ top: delta[e.key] });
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
          <span className="sr-only">{ar ? "جارٍ تجهيز المدينة" : "Preparing the city"}</span>
        </div>
        <canvas aria-hidden="true" />
        <div className="shop-doors">
          {tenants.map(({ entry, at }) => (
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
        <nav
          className="miles"
          aria-label={ar ? "أحياء المدينة" : "Districts"}
          dir={ar ? "rtl" : "ltr"}
        >
          {districts.map((d) => (
            <button key={d.key} data-zone={d.key} onClick={() => jump(d.at)}>
              {d[language]}
            </button>
          ))}
        </nav>
      </div>
      <div aria-hidden style={{ height: (END - START) * stride }} />
    </div>
  );
}
