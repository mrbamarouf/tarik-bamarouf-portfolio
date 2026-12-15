import { useLayoutEffect, useRef, type MutableRefObject } from "react";
import { ChevronDown } from "lucide-react";
import {
  camera,
  clamp,
  project,
  START,
  END,
  districts,
  plots,
  bySlug,
  mark,
  facade,
  zoneAt,
  slope,
  type Visit,
} from "./route";
import type { Language } from "@/lib/language";

export const stride = 78;
const range = (n: number, start: number, gap: number) =>
  Array.from({ length: n }, (_, i) => start + i * gap);
const props = [
  ...range(12, 44, 4.2).map((at, i) => ({ at, side: -3.8, face: i % 3 === 2 ? "lamp" : "palm" })),
  ...[48, 65, 82].map((at) => ({ at, side: -3.1, face: "sail" })),
  ...range(7, 111.4, 9).flatMap((at) => [-1, 1].map((s) => ({ at, side: s * 3.74, face: "palm" }))),
  ...[4, 13, 22, 34, 46, 55, 64, 74, 81, 90, 100, 110, 119, 129, 139, 149, 157, 165].flatMap(
    (at, i) => [-1, 1].map((s) => ({ at, side: 3.05 * s, face: s < 0 && i % 2 ? "lamp" : "rose" })),
  ),
  { at: 42, side: 0, face: "gate" },
];
type Props = {
  language: Language;
  visit: Visit;
  live: MutableRefObject<Visit>;
  enter: (slug: string, el: HTMLElement) => void;
  dismiss: () => void;
};
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export function District({ language, visit, live, enter, dismiss }: Props) {
  const road = useRef<HTMLDivElement>(null),
    initial = useRef(visit),
    pointer = useRef({ x: 0, y: 0, s: 0, cancel: false });
  const ar = language === "ar";
  function jump(at: number) {
    road.current?.scrollTo({
      top: (at - START) * stride,
      behavior: reduced() ? "instant" : "smooth",
    });
  }
  useLayoutEffect(() => {
    const scroll = road.current!,
      stage = scroll.firstElementChild as HTMLElement;
    const aerial = stage.querySelector<HTMLElement>(".air")!,
      street = stage.querySelector<HTMLElement>(".space")!,
      hud = stage.querySelector<HTMLElement>(".miles")!;
    const units = Array.from(street.querySelectorAll<HTMLElement>("[data-at]"), (el) => ({
      el,
      at: Number(el.dataset.at),
      side: Number(el.dataset.side),
      kind: el.dataset.kind,
      level: Number(el.dataset.level || 0),
      button: el.querySelector("button"),
      art: el.querySelector<HTMLImageElement>("[data-src]"),
    }));
    let id = 0,
      w = 0,
      h = 0;
    function render() {
      id = 0;
      const s = scroll.scrollTop / stride + START;
      const p = camera(s, w, h),
        f = p.focal,
        unit = 80;
      const air = clamp((-s - 1) / 7);
      live.current = { distance: s, yaw: p.yaw, top: scroll.scrollTop };
      stage.dataset.distance = s.toFixed(4);
      stage.dataset.zone = p.zone;
      stage.style.setProperty("--air", String(air));
      stage.style.setProperty("--travel", String(clamp(s / END) * 100) + "%");
      stage.style.setProperty("--tide", String(clamp((s - 40) / 67) * 100) + "%");
      street.style.perspective = f + "px";
      street.style.perspectiveOrigin = "50% " + p.horizon * 100 + "%";
      street.style.setProperty("--h", p.horizon * 100 + "%");
      street.style.visibility = air === 1 ? "hidden" : "visible";
      aerial.style.visibility = air === 0 ? "hidden" : "visible";
      aerial.inert = air < 0.56;
      street.inert = air >= 0.56;
      hud.inert = air >= 0.56;
      aerial.style.transform =
        "scale(" + (1 + (1 - p.flight) * 0.52) + ") translateY(" + -7 * (1 - p.flight) + "%)";
      for (const { el, at, side, kind, button, art, level } of units) {
        const { depth, x } = project(p, at, side);
        const floor = kind === "floor",
          shop = kind === "shop",
          rail = kind === "rail";
        if (art && !art.hasAttribute("src") && depth < 56) art.src = art.dataset.src!;
        if (depth > (floor ? 72 : 47) || depth < (floor || rail ? -10 : shop ? -1 : 0.15)) {
          el.hidden = true;
          continue;
        }
        el.hidden = false;
        const turn =
          ((Math.atan(p.yaw) - Math.atan(slope(at + (floor || rail ? 4 : 0)))) * 180) / Math.PI;
        const angle =
          kind === "infill"
            ? turn - Math.sign(side) * 89
            : shop
              ? turn - Math.sign(side) * 75
              : rail
                ? turn - 90
                : turn;
        const rise = level * 7.3 * p.height;
        el.style.transform =
          "translate3d(" +
          x * unit +
          "px," +
          (p.eye - rise) * unit +
          "px," +
          (f - depth * unit) +
          "px) rotateY(" +
          angle +
          "deg)" +
          (floor ? " rotateX(90deg)" : shop ? " scaleY(" + p.height + ")" : "");
        el.style.zIndex = String(
          (floor ? 180 : kind === "infill" ? 440 : 500) -
            Math.round(depth * 6) +
            (kind === "prop" ? 1 : 0),
        );
        el.style.opacity = String(clamp((47 - depth) / (el.classList.contains("gate") ? 4 : 12)));
        if (button) button.tabIndex = depth > Math.abs(x) * 1.55 && depth < 27 ? 0 : -1;
      }
      if (import.meta.env.DEV)
        (
          window as Window & {
            __walkAudit?: { sample: (s: number, z: string, inside: boolean) => void };
          }
        ).__walkAudit?.sample(clamp(s / END), p.zone, !!document.querySelector(".showroom"));
    }
    function queue() {
      if (!id) id = requestAnimationFrame(render);
    }
    function size() {
      w = stage.clientWidth;
      h = stage.clientHeight;
      queue();
    }
    const obs = new ResizeObserver(size);
    obs.observe(stage);
    scroll.scrollTop = ((initial.current.distance ?? START) - START) * stride;
    size();
    cancelAnimationFrame(id);
    render();
    const focus = initial.current.focus;
    if (focus)
      units.find((u) => u.button?.dataset.door === focus)?.button?.focus({ preventScroll: true });
    scroll.addEventListener("scroll", queue, { passive: true });
    return () => {
      scroll.removeEventListener("scroll", queue);
      obs.disconnect();
      cancelAnimationFrame(id);
    };
  }, [live]);
  return (
    <div
      className="walk"
      ref={road}
      tabIndex={0}
      aria-label={ar ? "المدينة" : "City"}
      onWheel={dismiss}
      onTouchMove={dismiss}
      onKeyDown={(e) => {
        if (e.altKey || e.metaKey || e.ctrlKey) return;
        const d: Record<string, number> = {
          ArrowUp: -95,
          ArrowDown: 95,
          PageDown: 510,
          PageUp: -510,
          Home: -1e6,
          End: 1e6,
        };
        if (e.key in d) {
          e.preventDefault();
          dismiss();
          road.current!.scrollBy({ top: d[e.key] });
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
      <div className="viewport">
        <div className="panorama" />
        <div className="space">
          {[-1, 1].map((side) => (
            <div
              className="colonnade"
              key={side}
              data-kind="shop"
              data-at={153}
              data-side={side * 4.4}
            />
          ))}
          <div className="endcap" data-kind="prop" data-side={0} data-at={160} />
          {range(25, -8, 8).map((at) => (
            <div key={at} className="ground" data-kind="floor" data-side={0} data-at={at}>
              <svg viewBox="0 0 800 640" preserveAspectRatio="none">
                <path d="M400 645 C400 465 337 400 400 318 S400 125 400 -4" />
              </svg>
            </div>
          ))}
          {range(7, 40, 8)
            .concat([148, 156, 164, 172])
            .map((at) => (
              <div key={at} className="quay" data-kind="rail" data-side={-3.84} data-at={at} />
            ))}
          {plots.map(({ face, at, level, side, slug }) => {
            const entry = slug ? bySlug(slug)?.entry : null;
            const zone = zoneAt(at);
            const board = (
              <>
                <img
                  className="wall"
                  draggable={false}
                  data-src={facade(face)}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.hidden = true;
                  }}
                />
                {entry && (
                  <>
                    <span className={"plaque " + entry.panel}>
                      <img
                        src={mark(entry.slug)}
                        alt={entry.name}
                        draggable={false}
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                          e.currentTarget.nextElementSibling!.removeAttribute("hidden");
                        }}
                      />
                      <small hidden>{entry.name}</small>
                    </span>
                    {entry.slug === "sip" && (
                      <img className="tin" src="/walk/can.webp" alt="" draggable={false} />
                    )}
                  </>
                )}
              </>
            );
            return (
              <div key={face + at} style={{ display: "contents" }}>
                {zone !== "waterfront" && !level && (
                  <div
                    data-kind="infill"
                    data-at={at}
                    data-side={side * 5.32}
                    className={"infill " + zone}
                  />
                )}
                <div
                  key={face + at}
                  data-at={at}
                  data-side={side * (zone === "waterfront" ? 4.14 : 4.08)}
                  data-level={level}
                  data-kind="shop"
                  className={"front " + zone + " " + face}
                >
                  {entry ? (
                    <button
                      data-door={entry.slug}
                      aria-label={entry.name}
                      onClick={(e) => {
                        const a = pointer.current;
                        if (e.detail && (a.cancel || Math.abs(road.current!.scrollTop - a.s) > 5))
                          return;
                        enter(entry.slug, e.currentTarget);
                      }}
                    >
                      {board}
                    </button>
                  ) : (
                    <div>{board}</div>
                  )}
                </div>
              </div>
            );
          })}
          {props.map(({ at, side, face }) => (
            <div
              className={"prop " + face}
              key={at + "_" + side}
              data-kind="prop"
              data-at={at}
              data-side={side}
              aria-hidden
            >
              <img src={"/walk/" + face + ".webp"} alt="" draggable={false} />
            </div>
          ))}
        </div>
        <div className="air">
          <picture>
            <source media="(orientation: portrait)" srcSet="/walk/tall.webp" />
            <img src="/walk/sky.webp" alt="" fetchPriority="high" draggable={false} />
          </picture>
          <div className="sunshine" />
          {districts.map((d) => (
            <button key={d.key} className={"jump " + d.key} onClick={() => jump(d.at)}>
              {d[language]}
              <i />
            </button>
          ))}
          <button className="descend" onClick={() => jump(0)}>
            {ar ? "مرّر للتجوّل" : "Scroll to explore"}
            <ChevronDown />
          </button>
        </div>
        <div className="miles" dir="rtl">
          {districts.map((d) => (
            <button key={d.key} onClick={() => jump(d.at)}>
              {d[language]}
            </button>
          ))}
          <i />
        </div>
      </div>
      <div aria-hidden style={{ height: (END - START) * stride }} />
    </div>
  );
}
