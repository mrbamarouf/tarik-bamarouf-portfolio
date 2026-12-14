import { preload } from "react-dom";
import { useRouter, useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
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

import { siteCopy, useLanguage } from "@/lib/language";
import { entrances, neighborRadius, imagesOf, localized, type SceneState } from "./collection";
import { StudioPanel } from "./StudioPanel";
import { isNight, type LightMode } from "./sun";
import { Viewer } from "./Viewer";
import "./city.css";

const modes = [
  ["auto", Clock3, "تلقائي", "Auto"],
  ["day", Sun, "نهار", "Day"],
  ["night", Moon, "ليل", "Night"],
] as const;
const digits = (n: number) => String(n).padStart(2, "0");

let savedMode: LightMode = "auto";
const clamp = (x: number) => Math.max(0, Math.min(x, entrances.length));
const find = (slug: string) => entrances.findIndex((e) => e.slug === slug);
const station = (hash: string) => (hash.startsWith("door-") ? find(hash.slice(5)) + 1 : 0);

export function City() {
  const { language, isArabic: ar, setLanguage } = useLanguage();
  const { history } = useRouter();
  const location = useLocation();
  // URL fragments do not reach the SSR server.
  const [mounted, setMounted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const intro = document.querySelector(".intro-overlay");
    if (!intro?.parentNode) {
      setRevealed(true);
      return;
    }
    // Native dialogs sit in the browser's top layer, even above the intro's skip button.
    const observer = new MutationObserver(() => {
      if (!intro.isConnected) {
        observer.disconnect();
        setRevealed(true);
      }
    });
    observer.observe(intro.parentNode, { childList: true });
    return () => observer.disconnect();
  }, []);
  useEffect(() => setMounted(true), []);
  const pathname = location.pathname.replace(/\/$/, "") || "/";
  const hash = mounted ? location.hash : "";
  const slug = pathname.split("/")[2] ?? "";
  const door = find(slug);
  const entry = entrances[door];
  // Request the opening signs in the HTML, before the renderer and its material maps.
  for (const stop of entry ? [entry] : entrances.slice(0, neighborRadius + 1)) {
    preload(stop.logo, { as: "image", crossOrigin: "anonymous", fetchPriority: "high" });
  }
  const inside = !!entry,
    view = inside && hash === "view";
  const panel = inside
    ? hash === "info"
      ? "info"
      : ""
    : pathname === "/work"
      ? "work"
      : pathname === "/contact"
        ? "contact"
        : pathname === "/about"
          ? hash || "about"
          : ["services", "process", "credentials", "about", "contact", "work"].includes(hash)
            ? hash
            : "";
  const study = entry && localized(entry, language);
  const screens = study ? imagesOf(study) : [];
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(inside ? door + 1 : station(hash));
  const [mode, setMode] = useState<LightMode>(savedMode);
  const [night, setNight] = useState(false);
  const [menu, setMenu] = useState(false);
  const [status, setStatus] = useState<"loading" | "live" | "fallback">("loading");

  const canvas = useRef<HTMLCanvasElement>(null);

  const state = useRef<SceneState>({
    progress,
    target: entry?.slug ?? null,
    slide: 0,
    night: false,
    paused: false,
  });
  const moved = useRef(false);
  const drag = useRef<{ x: number; y: number; at: number } | null>(null);
  const wheel = useRef(0);
  const direction = ar ? "rtl" : "ltr";
  const copy = siteCopy[language];
  const back = ar ? "العودة إلى المدينة" : "Back to city";
  const i = Math.min(index, Math.max(screens.length - 1, 0));
  function pan(value: number) {
    const p = clamp(value);
    state.current.progress = p;
    setProgress(p);
  }
  const at = Math.round(progress);
  function shift(delta: number) {
    pan(Math.round(state.current.progress) + delta);
  }
  function step(delta: number) {
    if (!screens.length) return;
    const pos = (state.current.slide + delta + screens.length) % screens.length;
    state.current.slide = pos;
    setIndex(pos);
  }
  // A deep link gets the same back stack as a visit through its entrance.
  const enter = useCallback(
    (id: string) => {
      const base = "/work/" + id;
      history.replace("/#door-" + id);
      history.flush();
      history.push(base, { worldDoor: id });
      history.flush();
    },
    [history],
  );
  const layer = useCallback(
    (kind: string) => {
      history.push(pathname + "#" + kind, { worldDoor: slug, worldLayer: kind });
      history.flush();
    },
    [history, pathname, slug],
  );
  function close() {
    if ((history.location.state as { worldLayer?: string }).worldLayer) history.back();
    else history.replace(pathname, { ...history.location.state, worldLayer: undefined });
  }
  function leave() {
    if ((history.location.state as { worldDoor?: string }).worldDoor === slug) history.back();
    else history.replace("/#door-" + slug);
  }
  function dismiss() {
    if (inside) close();
    else history.replace("/");
  }
  function section(name: string) {
    setMenu(false);
    const url = ["process", "services", "credentials"].includes(name)
      ? "/about#" + name
      : "/" + name;
    if (panel) history.replace(url);
    else {
      if (station(hash) && station(hash) !== at) {
        history.replace(at ? "/#door-" + entrances[at - 1].slug : "/");
        history.flush();
      }
      history.push(url);
    }
  }
  useEffect(() => {
    if (
      !mounted ||
      !entry ||
      history.location.pathname.replace(/\/$/, "") !== pathname ||
      (history.location.state as { worldDoor?: string }).worldDoor === slug
    )
      return;
    const overlay = hash === "info" || hash === "view" ? hash : "";
    enter(slug);
    if (overlay) layer(overlay);
  }, [mounted, slug, enter, layer, hash, entry, history, pathname]);
  useEffect(() => {
    setMenu(false);
    drag.current = null;
    moved.current = false;
    const s = state.current;
    if (s.target !== (entry?.slug ?? null)) {
      s.slide = 0;
      setIndex(0);
    }
    s.target = entry?.slug ?? null;
    if (inside) pan(door + 1);
    else if (station(hash)) pan(station(hash));
    s.paused = !!(view || panel);
  }, [hash, pathname, door, entry, inside, view, panel]);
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

    import("./scene")
      .then(({ startScene }) => {
        if (live)
          dispose = startScene(el, state.current, () => {
            if (live) setStatus("live");
          });
      })
      .catch((error) => {
        console.error(error);
        fallback();
      });
    return () => {
      live = false;
      dispose?.();
      el.removeEventListener("webglcontextlost", fallback);
    };
  }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (view || e.defaultPrevented) return;
      if (e.key === "Escape") {
        if (menu) setMenu(false);
        else if (panel) {
          e.preventDefault();
          dismiss();
        } else if (inside) leave();
      }
      if (panel || menu) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const delta = e.key === "ArrowRight" ? 1 : -1;
        if (inside) step(delta);
        else shift(delta);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || (status === "fallback" && !inside)) return;
    drag.current = { x: e.clientX, y: e.clientY, at: state.current.progress };
    moved.current = false;
  }
  function travel(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || !e.isPrimary) return;
    const dx = start.x - e.clientX,
      dy = start.y - e.clientY;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (Math.abs(d) < 9 && !moved.current) return;
    moved.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!inside) pan(start.at + d / Math.min(540, innerWidth * 0.61));
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || !e.isPrimary) return;
    drag.current = null;
    if (!moved.current) return;
    const dx = start.x - e.clientX,
      dy = start.y - e.clientY;
    const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
    if (inside) {
      if (Math.abs(dx) > 27) step(Math.sign(dx));
    } else
      pan(
        Math.round(
          start.at +
            Math.sign(d) *
              Math.max(Math.abs(d) > 35 ? 0.58 : 0, Math.abs(state.current.progress - start.at)),
        ),
      );
  }
  const nav = (["work", "about", "services", "process", "credentials", "contact"] as const).map(
    (k) => (
      <button key={k} data-section={k} onClick={() => section(k)}>
        {copy.nav[k]}
      </button>
    ),
  );
  return (
    <section
      className="jc"
      dir="ltr"
      data-status={status}
      data-night={night}
      data-inside={inside}
      data-exploring={progress > 0.12}
      data-slug={slug}
      aria-label={ar ? "مدينة المشاريع" : "Project city"}
    >
      <div
        className="jc-stage"
        onPointerDown={down}
        onPointerMove={travel}
        onPointerUp={finish}
        onPointerCancel={() => {
          drag.current = null;
          moved.current = false;
        }}
        onWheel={(e) => {
          if (status === "fallback" && !inside) return;
          const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
          if (Math.abs(d) < 3 || performance.now() - wheel.current < 380 || e.ctrlKey) return;
          wheel.current = performance.now();
          if (inside) step(Math.sign(d));
          else shift(Math.sign(d));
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
        {entrances.map((e) => (
          <button
            key={e.slug}
            data-sign={e.slug}
            data-panel={e.panel}
            aria-label={e.name}
            disabled={inside}
            onClick={() => enter(e.slug)}
          >
            {status === "fallback" && <img alt="" src={e.logo} />}
          </button>
        ))}
        {inside && (
          <button
            className="jc-picture"
            aria-label={ar ? "فتح الصورة" : "Open image"}
            onClick={() => layer("view")}
          >
            {status === "fallback" && <img alt={screens[i]?.title} src={screens[i]?.image} />}
          </button>
        )}
      </div>
      <header className="jc-header">
        <button
          className="jc-signature"
          onClick={() => (inside ? leave() : pan(0))}
          aria-label={ar ? "البداية" : "Home"}
        >
          <img src={signature} alt="Tarik Bamarouf" />
        </button>
        {inside ? (
          <button className="jc-back" onClick={leave}>
            <ArrowLeft />
            {back}
          </button>
        ) : (
          <>
            <nav className="jc-nav" dir={direction}>
              {nav}
            </nav>
            <span className="jc-edition">PORTFOLIO 2027</span>
          </>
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
              <button
                onClick={() => shift(-1)}
                disabled={!at}
                aria-label={ar ? "المدخل السابق" : "Previous entrance"}
              >
                <ArrowLeft />
              </button>
              <button onClick={() => shift(at === entrances.length ? -1 : 1)}>
                <Hand />
                {ar ? "اسحب لاستكشاف المدينة" : "Drag to explore the city"}
              </button>
              <button
                onClick={() => shift(1)}
                disabled={at === entrances.length}
                aria-label={ar ? "المدخل التالي" : "Next entrance"}
              >
                <ArrowRight />
              </button>
            </div>
            <div className="jc-progress">
              {at > 0 ? (
                <button dir="auto" onClick={() => enter(entrances[at - 1].slug)}>
                  {localized(entrances[at - 1], language).name}
                  <ArrowUpRight size={17} />
                </button>
              ) : (
                <i />
              )}
            </div>
            <button
              className="jc-count"
              onClick={() => section("work")}
              aria-label={ar ? "فهرس المشاريع" : "Project index"}
            >
              <Compass />
              <span dir={at ? "ltr" : direction}>
                {at
                  ? digits(at) + " / " + digits(entrances.length)
                  : entrances.length + (ar ? " مشروعًا" : " projects")}
              </span>
            </button>
          </div>
        </>
      ) : (
        <div className="jc-gallery">
          <div className="jc-name">
            <h1 dir="auto">{study.name}</h1>
            <p dir={direction}>{study.category}</p>
          </div>
          <div className="jc-slides">
            <div>
              <button aria-label={ar ? "السابقة" : "Previous"} onClick={() => step(-1)}>
                <ArrowLeft />
              </button>
              <span aria-live="polite">
                {digits(i + 1)} / {digits(screens.length)}
              </span>
              <button aria-label={ar ? "التالية" : "Next"} onClick={() => step(1)}>
                <ArrowRight />
              </button>
            </div>
            <div className="jc-dots">
              {screens.map((s, k) => (
                <button
                  key={s.image}
                  aria-label={s.title}
                  aria-pressed={k === i}
                  onClick={() => step(k - i)}
                />
              ))}
            </div>
            <small>
              <Hand />
              {ar ? "اسحب لاستعراض صور المشروع" : "Drag to browse the project"}
            </small>
          </div>
          <button className="jc-zoom" onClick={() => layer("view")}>
            <Search />
            {ar ? "تكبير الصورة" : "Full view"}
          </button>
          <button className="jc-info" onClick={() => layer("info")}>
            {ar ? "عن المشروع" : "About the project"}
            <ArrowUpRight />
          </button>
        </div>
      )}
      {revealed && panel && (
        <StudioPanel
          key={panel}
          name={panel}
          entry={entry}
          close={dismiss}
          enter={enter}
          nav={nav}
          select={(k) => {
            step(k - i);
            close();
          }}
        />
      )}
      {revealed && view && <Viewer screens={screens} index={i} step={step} close={close} />}
    </section>
  );
}
