import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Compass,
  Hand,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import signature from "@/assets/signature.webp";
import { useLanguage, projectDisplay } from "@/lib/language";
import { portfolioProjects } from "@/lib/portfolio-projects";
import { entrances, first, screens, type SceneState } from "./collection";
import { isNight, type LightMode } from "./sun";
import { Viewer } from "./Viewer";
import "./city.css";

const modes = [
  ["auto", Clock3, "تلقائي", "Auto"],
  ["day", Sun, "نهار", "Day"],
  ["night", Moon, "ليل", "Night"],
] as const;
const digits = (n: number) => String(n).padStart(2, "0");
let savedPan = 0;
let savedMode: LightMode = "auto";

export function City() {
  const { language, isArabic: ar, setLanguage } = useLanguage();
  const [mode, setMode] = useState<LightMode>(savedMode);
  const [night, setNight] = useState(false);
  const [menu, setMenu] = useState(false);
  const [view, setView] = useState(false);
  const [inside, setInside] = useState(false);
  const [index, setIndex] = useState(0);
  const [exploring, setExploring] = useState(false);
  const [status, setStatus] = useState<"loading" | "live" | "fallback">("loading");

  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<SceneState>({
    pan: savedPan,
    slide: 0,
    night: false,
    inside: false,
    paused: false,
  });
  const drag = useRef<{ x: number; y: number; pan: number } | null>(null);
  const moved = useRef(false);
  const back = useRef<HTMLButtonElement>(null);

  const direction = ar ? "rtl" : "ltr";

  useEffect(() => {
    const refresh = () => {
      const dark = mode === "auto" ? isNight(new Date()) : mode === "night";
      state.current.night = dark;
      setNight(dark);
    };
    savedMode = mode;
    refresh();
    const timer = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [mode]);
  useEffect(() => {
    let live = true;
    let dispose: (() => void) | undefined;
    const el = canvas.current!;
    const fallback = () => {
      if (live) setStatus("fallback");
    };
    el.addEventListener("webglcontextlost", fallback);
    setExploring(state.current.pan > 0.33);
    import("./scene")
      .then(({ startScene }) => {
        if (live)
          dispose = startScene(el, state.current, () => {
            if (live) setStatus("live");
          });
      })
      .catch(fallback);
    return () => {
      live = false;
      dispose?.();
      el.removeEventListener("webglcontextlost", fallback);
    };
  }, []);

  function pan(value: number) {
    savedPan = state.current.pan = Math.max(0, Math.min(value, 1));
    setExploring(savedPan > 0.33);
  }
  function step(delta: number) {
    state.current.slide = (state.current.slide + delta + screens.length) % screens.length;
    setIndex(state.current.slide);
  }
  function walk(open: boolean) {
    setMenu(false);
    state.current.inside = open;
    setInside(open);
    if (open) {
      state.current.slide = 0;
      setIndex(0);
    }
    requestAnimationFrame(() => {
      if (open) back.current?.focus({ preventScroll: true });
    });
  }
  function viewer(open: boolean) {
    state.current.paused = open;
    setView(open);
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0) return;
    moved.current = false;
    drag.current = { x: e.clientX, y: e.clientY, pan: state.current.pan };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const a = drag.current;
    if (!a || !e.isPrimary) return;
    const dx = a.x - e.clientX;
    if (!moved.current && (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(a.y - e.clientY))) return;
    moved.current = true;
    if (!e.currentTarget.hasPointerCapture(e.pointerId))
      e.currentTarget.setPointerCapture(e.pointerId);
    if (!inside) pan(a.pan + dx / (e.currentTarget.clientWidth * 0.5));
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    const a = drag.current;
    drag.current = null;
    if (a && inside && moved.current && Math.abs(a.x - e.clientX) > 28)
      step(a.x > e.clientX ? 1 : -1);
  }
  const nav = (
    <>
      <Link to="/work">{ar ? "الأعمال" : "Work"}</Link>
      <Link to="/about">{ar ? "عني" : "About"}</Link>
      <a href="#services" className="jc-services" onClick={() => setMenu(false)}>
        {ar ? "خدماتي" : "Services"}
      </a>
      <Link to="/contact">{ar ? "تواصل" : "Contact"}</Link>
    </>
  );
  const details = projectDisplay(first.slug, language);
  return (
    <section
      className="jc"
      data-status={status}
      data-night={night}
      data-inside={inside}
      dir="ltr"
      aria-label={ar ? "مدينة المشاريع" : "Project city"}
      onKeyDown={(e) => {
        if (view) return;
        if (e.key === "Escape") {
          if (menu) setMenu(false);
          else if (inside) walk(false);
        }
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const next = e.key === "ArrowRight";
          if (inside) step(next ? 1 : -1);
          else pan(next ? 1 : 0);
          e.preventDefault();
        }
      }}
    >
      <div
        className="jc-stage"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={() => {
          drag.current = null;
          moved.current = false;
        }}
        onClickCapture={(e) => {
          if (moved.current && e.detail) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {entrances.map((e) =>
          e.slug === first.slug ? (
            <button
              key={e.slug}
              data-sign={e.slug}
              aria-label={e.name}
              disabled={inside}
              onClick={() => walk(true)}
            >
              <img alt="" src={e.src} draggable={false} />
            </button>
          ) : (
            <Link
              key={e.slug}
              data-sign={e.slug}
              aria-label={e.name}
              to="/work/$slug"
              params={{ slug: e.slug }}
              tabIndex={inside ? -1 : 0}
            >
              <img alt="" src={e.src} draggable={false} />
            </Link>
          ),
        )}
        {inside && (
          <button
            className="jc-picture"
            aria-label={ar ? "فتح الصورة" : "Open image"}
            onClick={() => viewer(true)}
          >
            {status === "fallback" && (
              <img alt={first.name} src={screens[index]} draggable={false} />
            )}
          </button>
        )}
      </div>
      <header className="jc-header">
        <button
          className="jc-signature"
          onClick={() => (inside ? walk(false) : pan(0))}
          aria-label={ar ? "البداية" : "Home"}
        >
          <img src={signature} alt="Tarik Bamarouf" />
        </button>
        {!inside && (
          <>
            <nav dir="rtl" className="jc-nav">
              {nav}
            </nav>
            <span className="jc-edition">PORTFOLIO 2027</span>
          </>
        )}
        {inside && (
          <button className="jc-back" onClick={() => walk(false)} ref={back}>
            <ArrowLeft />
            {ar ? "المدينة" : "City"}
          </button>
        )}
        <div className="jc-lang">
          <button aria-pressed={ar} onClick={() => setLanguage("ar")} lang="ar">
            AR
          </button>
          /
          <button aria-pressed={!ar} onClick={() => setLanguage("en")} lang="en">
            EN
          </button>
        </div>
        <div className="jc-mode" role="group" aria-label={ar ? "الإضاءة" : "Lighting"}>
          {modes.map(([key, Icon, a, b]) => (
            <button
              key={key}
              title={ar ? a : b}
              aria-label={ar ? a : b}
              aria-pressed={mode === key}
              onClick={() => setMode(key)}
            >
              <Icon size={16} strokeWidth={1.9} />
            </button>
          ))}
        </div>
        {!inside && (
          <button
            className="jc-burger"
            aria-label={ar ? "القائمة" : "Menu"}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        )}
      </header>
      {menu && (
        <nav className="jc-menu" dir={direction}>
          {nav}
        </nav>
      )}
      {!inside ? (
        <>
          <div className="jc-title" dir={direction}>
            <p>
              {ar
                ? "طارق بامعروف — استوديو رقمي مستقل"
                : "Tarik Bamarouf — Independent digital studio"}
            </p>
            <h1>
              {ar ? (
                <>
                  أبني تجارب
                  <br />
                  رقمية تُعاش.
                </>
              ) : (
                <>
                  I build digital
                  <br />
                  experiences.
                </>
              )}
            </h1>
            <p>{ar ? "تصميم مواقع وتجربة مستخدم." : "Web design and user experience."}</p>
            <div>
              <Hand />
              {ar ? "اختر شعارًا، وادخل عالمه." : "Choose a logo to explore its world."}
            </div>
          </div>
          <div className="jc-shore">
            <div className="jc-drag">
              <button onClick={() => pan(0)} aria-label={ar ? "المشهد الأول" : "First view"}>
                <ArrowLeft />
              </button>
              <button onClick={() => pan(exploring ? 0 : 1)}>
                <Hand />
                {ar ? "اسحب لاستكشاف المدينة" : "Drag to explore the city"}
              </button>
              <button onClick={() => pan(1)} aria-label={ar ? "اقترب من المباني" : "Closer view"}>
                <ArrowRight />
              </button>
            </div>
            <div className="jc-progress" aria-hidden="true">
              <span data-active={!exploring} />
              <i />
              <span data-active={exploring} />
            </div>
            <Link className="jc-count" to="/work">
              <Compass />
              <span dir={direction}>
                {portfolioProjects.length} {ar ? "مشروعًا" : "projects"}
              </span>
            </Link>
          </div>
        </>
      ) : (
        <div className="jc-gallery">
          <div className="jc-name">
            <h1>First Advance</h1>
            <p dir={direction}>{details.disciplines}</p>
          </div>
          <div className="jc-slides">
            <div>
              <button aria-label={ar ? "السابقة" : "Previous"} onClick={() => step(-1)}>
                <ArrowLeft />
              </button>
              <span aria-live="polite">
                {digits(index + 1)} / {digits(screens.length)}
              </span>
              <button aria-label={ar ? "التالية" : "Next"} onClick={() => step(1)}>
                <ArrowRight />
              </button>
            </div>
            <div className="jc-dots">
              {screens.map((src, i) => (
                <button
                  key={src}
                  aria-label={details.gallery?.[i]?.title ?? digits(i + 1)}
                  aria-pressed={i === index}
                  onClick={() => step(i - index)}
                />
              ))}
            </div>
            <small>
              <Hand />
              {ar ? "اسحب لاستعراض صور المشروع" : "Drag to browse the project"}
            </small>
          </div>
          <button className="jc-zoom" onClick={() => viewer(true)}>
            <Search />
            {ar ? "عرض واضح" : "Full view"}
          </button>
          <Link className="jc-info" to="/work/$slug" params={{ slug: first.slug }}>
            {ar ? "عن المشروع" : "About the project"}
            <ArrowUpRight />
          </Link>
        </div>
      )}
      {view && <Viewer index={index} step={step} close={() => viewer(false)} />}
    </section>
  );
}
