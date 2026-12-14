import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type CSSProperties,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronUp,
  ChevronDown,
  LayoutGrid,
  X,
} from "lucide-react";
import { palette } from "./palette";
import { entrances, imagesOf, localized, type Entry } from "./collection";
import { Mark } from "./Mark";
import { wheelGesture, transitioning } from "./navigation";
import { useLanguage } from "@/lib/language";
import { getProjectImageMetadata } from "@/lib/projectImages";
import "./index.css";

const bands = import.meta.glob<string>("../../assets/bands/*.webp", {
  eager: true,
  import: "default",
});
const number = (i: number) => String(i + 1).padStart(2, "0");
const count = entrances.length;
const wrap = (i: number) => (i + count) % count;
const material = (entry: Entry) =>
  bands["../../assets/bands/" + entry.slug + ".webp"] ?? entry.study.image;

export function WorldIndex({
  enter,
  at,
}: {
  enter: (id: string, slide?: number) => void;
  at: number;
}) {
  const { language, isArabic: ar } = useLanguage();
  const [position, select] = useState(Math.max(0, at - 1));
  const [zoom, focus] = useState(false);
  const [slide, show] = useState(0);
  const [listing, list] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const origin = useRef({ x: 0, y: 0, sx: 0.22, sy: 0.64 });
  const gesture = useRef(wheelGesture());
  const drag = useRef<number | null>(null);
  const moved = useRef(false);
  const project = entrances[position],
    study = localized(project, language);
  const screens = imagesOf(study);
  const step = useCallback(
    (d: number) => {
      if (zoom) show((s) => (s + d + screens.length) % screens.length);
      else select((p) => wrap(p + d));
    },
    [zoom, screens.length],
  );
  const open = (index: number) => {
    const bounds = root.current?.getBoundingClientRect();
    const poster = root.current
      ?.querySelector<HTMLElement>('.plaque[data-entry="' + entrances[index].slug + '"]')
      ?.getBoundingClientRect();
    if (bounds && poster?.width && !listing) {
      origin.current = {
        x: poster.x - bounds.x,
        y: poster.y - bounds.y,
        sx: poster.width / bounds.width,
        sy: poster.height / bounds.height,
      };
    } else origin.current = { x: 0, y: 0, sx: 1, sy: 1 };
    select(index);
    show(0);
    focus(true);
    list(false);
  };
  const launch = () => enter(project.slug, zoom ? slide : 0);
  useEffect(() => {
    if (!zoom && !listing) return;
    const box = root.current!;
    const parent = box.closest("dialog")!;
    const back = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        list(false);
        focus(false);
      }
    };
    window.addEventListener("keydown", back, true);
    const button = box.querySelector<HTMLButtonElement>(
      listing ? ".quick-list [aria-current]" : ".enter-project",
    );
    button?.focus({ preventScroll: true });
    if (listing) button?.scrollIntoView({ block: "nearest" });
    return () => {
      window.removeEventListener("keydown", back, true);
      if (parent.open && !box.querySelector(".spotlight,.quick-list"))
        box
          .querySelector<HTMLButtonElement>(".plaque[data-offset='0']")
          ?.focus({ preventScroll: true });
    };
  }, [zoom, listing]);
  useEffect(() => {
    if (listing) return;
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") step(e.key === "ArrowLeft" ? 1 : -1);
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") step(e.key === "ArrowDown" ? 1 : -1);
      else if (!zoom && (e.key === "Home" || e.key === "End"))
        select(e.key === "Home" ? 0 : count - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [listing, step, zoom]);
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || drag.current === null) return;
    const dx = e.clientX - drag.current;
    drag.current = null;
    moved.current = Math.abs(dx) > 10;
    if (Math.abs(dx) > 35) step(-Math.sign(dx));
  };
  const next = ar ? "التالي" : "Next",
    previous = ar ? "السابق" : "Previous";
  const action = ar ? "ادخل عالم المشروع" : "Enter project";
  return (
    <div
      ref={root}
      className="city-list"
      dir="ltr"
      data-active={project.slug}
      data-focus={zoom}
      onWheel={(e) => {
        if (
          listing ||
          (zoom &&
            root.current!.querySelector(".spotlight")!.scrollHeight >
              root.current!.clientHeight + 2)
        )
          return;
        const d = gesture.current(
          e,
          performance.now(),
          transitioning(root.current?.querySelector(".plaque[data-offset='0']") ?? null),
        );
        if (d) step(d);
      }}
      onPointerDown={(e) => {
        if (listing || !e.isPrimary || e.button !== 0) return;
        drag.current = e.clientX;
        moved.current = false;
        const target = (e.target as HTMLElement).closest("button") ?? e.currentTarget;
        target.setPointerCapture(e.pointerId);
      }}
      onPointerCancel={() => {
        drag.current = null;
        moved.current = false;
      }}
      onPointerUp={up}
      onClickCapture={(e) => {
        if (moved.current && e.detail) {
          e.preventDefault();
          e.stopPropagation();
          moved.current = false;
        }
      }}
    >
      <div className="hall" inert={zoom || listing}>
        <div className="monoliths">
          {Array.from({ length: Math.min(5, count) }, (_, offset) => {
            const i = wrap(position + offset),
              item = entrances[i];
            return (
              <button
                key={item.slug}
                className="plaque"
                data-entry={item.slug}
                data-offset={offset}
                data-tone={item.panel}
                aria-pressed={offset === 0}
                aria-label={number(i) + " " + localized(item, language).name}
                style={
                  {
                    ...palette(item).style,
                    "--tier": offset,
                    "--art": "url(" + material(item) + ")",
                  } as CSSProperties
                }
                onClick={() => open(i)}
              >
                <span className="face">
                  <small>{number(i)}</small>
                  <span className="reel-sign">
                    <Mark entry={item} />
                  </span>
                  <i />
                </span>
              </button>
            );
          })}
        </div>
        <div className="rail" dir={ar ? "rtl" : "ltr"}>
          <h2>{ar ? "الأعمال" : "Work"}</h2>
          <output aria-live="polite">
            <bdi>
              {number(position)} / {count}
            </bdi>{" "}
            {ar ? "مشروعًا" : "projects"}
          </output>
          <button className="brass" onClick={launch}>
            {action}
            <ArrowUpRight />
          </button>
          <button className="catalogue" onClick={() => list(true)}>
            <LayoutGrid />
            {ar ? "فهرس المشاريع" : "Project index"}
          </button>
        </div>
        <nav className="stops" aria-label={ar ? "تصفّح" : "Browse"}>
          <button onClick={() => step(-1)} aria-label={previous}>
            <ChevronUp />
          </button>
          {Array.from({ length: Math.min(5, count) }, (_, k) => wrap(position + k)).map((i) => (
            <button
              key={i}
              aria-current={i === position ? "true" : undefined}
              aria-label={localized(entrances[i], language).name}
              onClick={() => select(i)}
            >
              {number(i)}
            </button>
          ))}
          <button onClick={() => step(1)} aria-label={next}>
            <ChevronDown />
          </button>
        </nav>
      </div>
      {listing && (
        <div className="quick-list" dir={ar ? "rtl" : "ltr"}>
          <div>
            <h2>{ar ? "فهرس المشاريع" : "Project index"}</h2>
            <button
              onClick={() => list(false)}
              aria-label={ar ? "العودة للمعرض" : "Back to gallery"}
            >
              <X />
            </button>
          </div>
          <nav>
            {entrances.map((item, i) => (
              <button
                key={item.slug}
                data-entry={item.slug}
                aria-current={i === position ? "true" : undefined}
                onClick={() => open(i)}
              >
                <span>{number(i)}</span>
                <bdi>{localized(item, language).name}</bdi>
              </button>
            ))}
          </nav>
        </div>
      )}
      {zoom && (
        <div
          className="spotlight"
          data-tone={project.panel}
          style={
            {
              ...palette(project).style,
              "--poster-origin":
                "translate(" +
                origin.current.x +
                "px," +
                origin.current.y +
                "px) scale(" +
                origin.current.sx +
                "," +
                origin.current.sy +
                ")",
              "--art": "url(" + material(project) + ")",
            } as CSSProperties
          }
        >
          <button className="to-hall" onClick={() => focus(false)}>
            <ArrowLeft />
            {ar ? "المعرض" : "Gallery"}
          </button>
          <div className="feature-copy" dir={ar ? "rtl" : "ltr"}>
            <button className="reel-sign" onClick={launch} aria-label={study.name}>
              <Mark entry={project} />
            </button>
            <p>{study.intro.match(/^.*?[.!؟](?=\s|$)/)?.[0] ?? study.intro}</p>
            <button className="brass enter-project" onClick={launch}>
              {action}
              <ArrowUpRight />
            </button>
          </div>
          <button className="featured-screen" onClick={launch} aria-label={action}>
            <img
              key={screens[slide].image}
              alt={screens[slide].title}
              src={screens[slide].image}
              srcSet={getProjectImageMetadata(screens[slide].image)?.srcSet}
              sizes="(max-width:700px) 90vw,50vw"
            />
          </button>
          <div className="frames">
            <button onClick={() => step(-1)} aria-label={previous}>
              <ArrowLeft />
            </button>
            {screens
              .slice(
                Math.min(Math.max(0, slide - 1), Math.max(0, screens.length - 4)),
                Math.min(Math.max(0, slide - 1), Math.max(0, screens.length - 4)) + 4,
              )
              .map((s) => {
                const n = screens.indexOf(s);
                return (
                  <button key={s.image} onClick={() => show(n)} aria-pressed={n === slide}>
                    <img
                      alt={s.title}
                      src={s.image}
                      srcSet={getProjectImageMetadata(s.image)?.srcSet}
                      sizes="120px"
                    />
                  </button>
                );
              })}
            <button onClick={() => step(1)} aria-label={next}>
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
