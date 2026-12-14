import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { palette } from "./palette";
import { entrances, localized, type Entry } from "./collection";
import { Mark } from "./Mark";
import { wheelGesture, transitioning } from "./navigation";
import { useLanguage } from "@/lib/language";
import "./index.css";

const bands = import.meta.glob<string>("../../assets/bands/*.webp", {
  eager: true,
  import: "default",
});
const number = (n: number) => String(n).padStart(2, "0");
const room = (entry: Entry, night: boolean) =>
  "/district/i" + entry.order + (night ? "-night" : "") + ".webp";
const material = (entry: Entry) => bands["../../assets/bands/" + entry.slug + ".webp"];

export function WorldIndex({
  enter,
  night,
  at,
}: {
  enter: (id: string) => void;
  night: boolean;
  at: number;
}) {
  const { language, isArabic: ar } = useLanguage();
  const list = useRef<HTMLDivElement>(null);
  const [position, select] = useState(Math.max(0, at - 1));
  const [wide, setWide] = useState<boolean>();
  const start = useRef<number | null>(null);
  const swiped = useRef(false);
  const gesture = useRef(wheelGesture());
  const item = entrances[position];
  const count = entrances.length;
  const current = useRef(position);
  useEffect(() => {
    current.current = position;
  }, [position]);
  const step = useCallback((delta: number) => select((i) => (i + delta + count) % count), [count]);
  useEffect(() => {
    const node = list.current!;
    const fit = () =>
      setWide(node.clientWidth >= 660 && node.closest(".city-panel")!.clientHeight >= 480);
    fit();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    observer?.observe(node);
    window.addEventListener("resize", fit);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);
  useEffect(() => {
    if (wide === undefined) return;
    if (!wide) {
      const node = list.current!;
      const visible = node.querySelectorAll<HTMLButtonElement>("[data-entry]");
      const panel = node.closest<HTMLElement>(".city-scroll")!;
      if (current.current > 0)
        visible[current.current]?.scrollIntoView({ block: "center", behavior: "instant" });
      let frame = 0;
      const measure = () => {
        frame = 0;
        const mid = panel.getBoundingClientRect().top + panel.clientHeight * 0.5;
        const focus = Array.from(visible).findIndex(
          (el) => el.getBoundingClientRect().bottom > mid,
        );
        if (focus >= 0) select(focus);
      };
      const track = () => {
        if (!frame) frame = requestAnimationFrame(measure);
      };
      panel.addEventListener("scroll", track, { passive: true });
      return () => {
        cancelAnimationFrame(frame);
        panel.removeEventListener("scroll", track);
      };
    }
    const panel = list.current!.closest<HTMLElement>(".city-scroll")!;
    panel.scrollTop = 0;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.key === "Home") select(0);
      else if (e.key === "End") select(count - 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        step(e.key === "ArrowRight" ? 1 : -1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [wide, step, count]);
  function finish(event: PointerEvent<HTMLButtonElement>) {
    if (start.current === null || !event.isPrimary) return;
    const dx = start.current - event.clientX;
    start.current = null;
    swiped.current = Math.abs(dx) > 10;
    if (Math.abs(dx) > 38) step(Math.sign(dx));
  }
  return (
    <div className="city-list" ref={list} data-wide={wide}>
      {wide === true ? (
        <div
          className="cinema"
          data-active={item.slug}
          dir="ltr"
          style={palette(item).style}
          data-sign-tone={item.panel}
          onWheel={(e) => {
            const delta = gesture.current(
              e,
              performance.now(),
              transitioning(e.currentTarget.querySelector(".reel")),
            );
            if (delta) step(delta);
          }}
        >
          <button
            className="work-feature"
            aria-label={localized(item, language).name}
            data-active={item.slug}
            onClick={(e) => {
              if (!e.detail || !swiped.current) enter(item.slug);
            }}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0) return;
              start.current = e.clientX;
              swiped.current = false;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerCancel={() => {
              start.current = null;
              swiped.current = true;
            }}
            onPointerUp={finish}
          >
            <span className="reel" key={item.slug}>
              <img
                className="work-grain"
                draggable={false}
                src={material(item) || room(item, night)}
                alt=""
              />
              <img
                className="work-world"
                draggable={false}
                fetchPriority="high"
                src={room(item, night)}
                alt=""
              />
              <span className="reel-sign">
                <Mark entry={item} />
              </span>
              <span className="enter-world">
                <ArrowUpRight />
              </span>
            </span>
          </button>
          <div className="reel-control">
            <button
              onClick={() => step(-1)}
              aria-label={ar ? "المشروع السابق" : "Previous project"}
            >
              <ArrowLeft />
            </button>
            <output aria-live="polite" aria-atomic="true">
              <strong>{number(position + 1)}</strong> / {number(count)}
            </output>
            <button onClick={() => step(1)} aria-label={ar ? "المشروع التالي" : "Next project"}>
              <ArrowRight />
            </button>
          </div>
          <nav className="reel-stops" aria-label={ar ? "اختيار المشروع" : "Select project"}>
            {entrances.map((entry, i) => (
              <button
                key={entry.slug}
                data-entry={entry.slug}
                aria-label={number(i + 1) + " " + localized(entry, language).name}
                aria-pressed={i === position}
                onClick={() => select(i)}
              >
                {number(i + 1)}
              </button>
            ))}
          </nav>
        </div>
      ) : (
        wide === false &&
        entrances.map((entry, i) => (
          <button
            key={entry.slug}
            className="band"
            data-entry={entry.slug}
            onClick={() => enter(entry.slug)}
            aria-label={localized(entry, language).name}
            data-sign-tone={entry.panel}
            style={palette(entry).style}
          >
            <img
              className="material"
              src={material(entry) ?? room(entry, night)}
              loading={i < 3 ? "eager" : "lazy"}
              alt=""
            />
            {!material(entry) && <span className="soft-light" />}
            <small dir="ltr">{number(i + 1)}</small>
            <Mark entry={entry} />
          </button>
        ))
      )}
    </div>
  );
}
