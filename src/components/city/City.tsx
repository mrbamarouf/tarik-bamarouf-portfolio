import { Opening } from "./Opening";
import { preload } from "react-dom";
import { useRouter, useLocation } from "@tanstack/react-router";
import { useLayoutEffect, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock3,
  Compass,
  Grid3X3,
  Menu,
  Moon,
  ZoomIn,
  Sun,
  X,
} from "lucide-react";
import { Identity } from "./Identity";
import { District } from "./District";

import { siteCopy, useLanguage } from "@/lib/language";
import { entrances, imagesOf, localized } from "./collection";
import { StudioPanel } from "./StudioPanel";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { initialMode, saveMode, nightFor, type LightMode } from "./sun";
import { Viewer } from "./Viewer";
import { useSwipe } from "./useSwipe";
import { wheelGesture } from "./navigation";
import { useStage } from "./useStage";
import { INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import "./city.css";
import "./aerial.css";

const modes = [
  ["auto", Clock3, "تلقائي", "Auto"],
  ["day", Sun, "نهار", "Day"],
  ["night", Moon, "ليل", "Night"],
] as const;
const digits = (n: number) => String(n).padStart(2, "0");

const clamp = (x: number) => Math.max(0, Math.min(x, entrances.length));
const find = (slug: string) => entrances.findIndex((e) => e.slug === slug);
const station = (hash: string) => (hash.startsWith("door-") ? find(hash.slice(5)) + 1 : 0);

export function City() {
  const { language, isArabic: ar, setLanguage } = useLanguage();
  const { history } = useRouter();
  const location = useLocation();
  // URL fragments do not reach the SSR server.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const pathname = location.pathname.replace(/\/$/, "") || "/";
  const hash = mounted ? location.hash : "";
  const slug = pathname.split("/")[2] ?? "";
  const door = find(slug);
  const entry = entrances[door];
  if (entry) preload(entry.logo, { as: "image", fetchPriority: "high" });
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
          ? ["process", "services", "credentials"].includes(hash)
            ? hash
            : "about"
          : ["services", "process", "credentials", "about", "contact", "work"].includes(hash)
            ? hash
            : "";
  const study = entry && localized(entry, language);
  const screens = study ? imagesOf(study) : [];
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(inside ? door + 1 : station(hash));
  const [mode, setMode] = useState<LightMode>("auto");
  const [night, setNight] = useState<boolean | undefined>();
  // Consume the navigation marker once per document. No storage flag survives reload.
  const [opening, setOpening] = useState<{ dark: boolean }>();
  const finishOpening = useCallback(() => setOpening(undefined), []);
  useLayoutEffect(() => {
    if (!document.documentElement.hasAttribute("data-curtain")) return;
    delete document.documentElement.dataset.curtain;
    if (window.location.pathname === "/" && !window.location.hash)
      setOpening({ dark: nightFor(initialMode()) });
  }, []);
  useLayoutEffect(() => {
    if (pathname !== "/" || hash) finishOpening();
  }, [pathname, hash, finishOpening]);
  const [menu, setMenu] = useState(false);
  const state = useRef({
    progress,
    target: entry?.slug ?? null,
    slide: 0,
  });
  const background = (location.state as { behind?: string }).behind;
  const world = entry ?? (panel && background ? entrances[find(background)] : undefined);
  const stage = useStage();
  const wheel = useRef(wheelGesture());
  const returnTo = useRef("");
  function home() {
    wheel.current = wheelGesture();
    setMenu(false);
    pan(0);
    trigger.current = null;
    history.replace("/");
    history.flush();
    if (!returnTo.current)
      stage.current?.querySelector<HTMLButtonElement>(".jc-home")?.focus({ preventScroll: true });
  }
  const direction = ar ? "rtl" : "ltr";
  const copy = siteCopy[language];
  const back = ar ? "العودة" : "Back";
  const trigger = useRef<HTMLElement | null>(null);
  const burger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (menu)
      stage.current
        ?.querySelector<HTMLButtonElement>(".jc-menu button")
        ?.focus({ preventScroll: true });
  }, [menu, stage]);
  function remember() {
    if (!panel && !view)
      trigger.current = menu ? burger.current : (document.activeElement as HTMLElement);
  }
  useEffect(() => {
    if (panel || view || menu || !trigger.current) return;
    const el = trigger.current;
    trigger.current = null;
    requestAnimationFrame(() => {
      if (el.isConnected) el.focus({ preventScroll: true });
    });
  }, [panel, view, menu]);
  const catalog = ar ? "الفهرس" : "Index";
  const go = ar ? "ادخل المشروع" : "Enter project";
  const city = ar ? "المدينة" : "City";
  const i = Math.min(index, Math.max(screens.length - 1, 0));
  function pan(value: number) {
    const p = clamp(value);
    state.current.progress = p;
    setProgress(p);
  }
  const at = Math.round(progress);
  useEffect(() => {
    if (at) {
      returnTo.current = entrances[at - 1].slug;
      return;
    }
    if (panel || !returnTo.current) return;
    const scene = stage.current!;
    const focus = () => {
      const stop = scene.querySelector<HTMLButtonElement>(
        '.active .harbor [data-sign="' + returnTo.current + '"]',
      );
      if (!stop) return false;
      stop.focus({ preventScroll: true });
      returnTo.current = "";
      return true;
    };
    if (focus()) return;
    const obs = new MutationObserver(() => {
      if (focus()) obs.disconnect();
    });
    obs.observe(scene, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, [at, panel, stage]);
  function face(id: string, replace = false) {
    const next = find(id) + 1;
    if (!next || inside || panel) return;
    pan(next);
    const target = "/#door-" + id;
    if (replace || station(hash)) history.replace(target);
    else history.push(target);
    history.flush();
  }
  function shift(delta: number) {
    const index = state.current.progress;
    const n =
      index === 0
        ? delta > 0
          ? 1
          : entrances.length
        : ((index - 1 + delta + entrances.length) % entrances.length) + 1;
    face(entrances[n - 1].slug, index > 0);
  }
  function step(delta: number) {
    if (!screens.length) return;
    const pos = (state.current.slide + delta + screens.length) % screens.length;
    state.current.slide = pos;
    setIndex(pos);
  }
  // A deep link gets the same back stack as a visit through its entrance.
  const enter = useCallback(
    (id: string, slide = 0) => {
      if (
        history.location.pathname === "/work/" + id &&
        !history.location.hash &&
        (history.location.state as { worldDoor?: string }).worldDoor
      )
        return;
      const base = "/work/" + id;
      trigger.current = null;
      history.replace("/#door-" + id);
      history.flush();
      history.push(base, { worldDoor: id, initialSlide: slide });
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
  function overlay(kind: string) {
    remember();
    layer(kind);
  }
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
    else if ((history.location.state as { fromJourney?: boolean }).fromJourney) history.back();
    else history.replace(at ? "/#door-" + entrances[at - 1].slug : "/");
  }
  function section(name: string) {
    remember();
    setMenu(false);
    const url =
      name === "index"
        ? "/work#index"
        : ["process", "services", "credentials"].includes(name)
          ? "/about#" + name
          : "/" + name;
    if (panel === "info") history.replace(url, { behind: slug, fromJourney: true });
    else if (panel)
      history.replace(url, {
        behind: background,
        fromJourney: (history.location.state as { fromJourney?: boolean }).fromJourney,
      });
    else history.push(url, { fromJourney: true, behind: entry?.slug });
    history.flush();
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
  useLayoutEffect(() => {
    setMenu(false);
    if (!station(hash)) wheel.current = wheelGesture();
    const s = state.current;
    if (s.target !== (entry?.slug ?? null) && !panel) {
      const initial = (history.location.state as { initialSlide?: number }).initialSlide;
      s.slide =
        entry && initial && initial > 0 && initial < imagesOf(entry.study).length ? initial : 0;
      setIndex(s.slide);
    }
    if (!panel) s.target = entry?.slug ?? null;
    if (inside) pan(door + 1);
    else if (station(hash)) pan(station(hash));
    else if (!panel && pathname === "/" && !hash) pan(0);
  }, [hash, pathname, door, entry, inside, view, panel, history]);

  useLayoutEffect(() => {
    const setting = initialMode();
    setMode(setting);
    setNight(nightFor(setting));
  }, []);
  useEffect(() => {
    if (mode !== "auto") return;
    const refresh = () => {
      if (!document.hidden) setNight(nightFor(mode));
    };
    const timer = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [mode]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (opening || view || e.defaultPrevented) return;
      if (e.key === "Escape") {
        if (menu) {
          setMenu(false);
          burger.current?.focus();
        } else if (panel) {
          e.preventDefault();
          dismiss();
        } else if (inside) leave();
        else if (at) home();
      }
      if (panel || menu || e.metaKey || e.altKey || e.ctrlKey) return;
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
  const swipe = useSwipe(inside ? step : shift, pathname + hash + menu, !inside);
  // Only prime the previous and next display sizes. The viewer uses the original.
  const prev = screens[(i + screens.length - 1) % screens.length]?.image;
  const next = screens[(i + 1) % screens.length]?.image;
  useEffect(() => {
    if (
      !prev ||
      !next ||
      view ||
      panel ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    )
      return;
    const timer = setTimeout(() => {
      for (const src of new Set([prev, next])) {
        const preload = new Image();
        preload.fetchPriority = "low";
        const meta = getProjectImageMetadata(src);
        if (meta?.srcSet) {
          preload.sizes = "(orientation: portrait) 92vw, 70vw";
          preload.srcset = meta.srcSet;
        }
        preload.src = src;
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [prev, next, view, panel]);
  const nav = (["work", "about", "services", "process", "credentials", "contact"] as const).map(
    (k) => (
      <button
        key={k}
        data-section={k}
        aria-current={k === panel ? "page" : undefined}
        onClick={() => section(k)}
      >
        {k === "contact" ? (ar ? "ابدأ مشروعك" : "Start a project") : copy.nav[k]}
      </button>
    ),
  );
  const lighting = (
    <div className="jc-mode" role="group" aria-label={ar ? "الإضاءة" : "Lighting"}>
      {modes.map(([key, Icon, a, b]) => (
        <button
          key={key}
          title={ar ? a : b}
          aria-label={ar ? a : b}
          aria-pressed={mode === key}
          onClick={() => {
            saveMode(key);
            setMode(key);
            setNight(nightFor(key));
          }}
        >
          <Icon size={16} strokeWidth={1.9} />
        </button>
      ))}
    </div>
  );
  return (
    <>
      {opening && <Opening dark={opening.dark} finish={finishOpening} />}
      <section
        inert={!!opening}
        onClickCapture={(e) => {
          const hit = (e.target as Element).closest("a,button");
          if (!hit) return;
          const whats = hit.matches('a[href^="https://wa.me/"]');
          if (whats || hit.matches('[data-section="contact"],a[href^="mailto:"]'))
            window.gtag?.("event", whats ? "whatsapp_click" : "contact_intent", {
              project_id: entry?.slug ?? (at ? entrances[at - 1].slug : ""),
              channel: whats ? "whatsapp" : hit.tagName === "A" ? "email" : "contact",
            });
        }}
        className="jc"
        ref={stage}
        lang={language}
        dir="ltr"
        data-position={at}
        data-boot={night === undefined ? "" : undefined}
        data-night={!!night}
        data-inside={inside}
        data-exploring={at > 0}
        data-slug={slug}
        onWheel={(e) => {
          if (panel || menu || view || stage.current?.querySelector("[data-dragging]")) return;
          const d = wheel.current(e, e.timeStamp);
          if (d) (inside ? step : shift)(d);
        }}
        aria-label={ar ? "مدينة المشاريع" : "Project city"}
      >
        <div inert={menu} className="jc-stage" {...swipe}>
          <District
            active={!opening && !panel && !view && !menu}
            at={at}
            entry={world}
            night={!!night}
            enter={at ? enter : (slug) => face(slug)}
            screen={screens[i] ?? (world && imagesOf(world.study)[index])}
            open={() => overlay("view")}
          />
        </div>
        <header className="jc-header" dir="ltr">
          <button
            ref={burger}
            className="jc-burger"
            aria-label={ar ? "القائمة" : "Menu"}
            aria-expanded={menu}
            aria-controls="journey-menu"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
          {lighting}
          <div className="jc-lang">
            <button aria-pressed={ar} onClick={() => setLanguage("ar")} lang="ar">
              AR
            </button>
            /
            <button aria-pressed={!ar} onClick={() => setLanguage("en")} lang="en">
              EN
            </button>
          </div>
          <button className="jc-home" onClick={home} aria-label={ar ? "البداية" : "Home"}>
            <Identity />
          </button>
        </header>
        {menu && (
          <>
            <div
              className="menu-scrim"
              onClick={() => {
                setMenu(false);
                burger.current?.focus();
              }}
            />
            <nav
              id="journey-menu"
              className="jc-menu"
              dir={direction}
              aria-label={ar ? "التنقل" : "Navigation"}
            >
              <button onClick={home}>{city}</button>
              <button onClick={() => section("index")}>
                {ar ? "فهرس المشاريع" : "Project index"}
              </button>
              {nav}
              <div>
                <a href="https://bamaroufstudio.com/" target="_blank" rel="noreferrer">
                  BAMAROUF STUDIO
                </a>
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                  Instagram
                </a>
                <a href={TIKTOK_URL} target="_blank" rel="noreferrer">
                  TikTok
                </a>
              </div>
            </nav>
          </>
        )}
        {!inside ? (
          <>
            <div className="jc-title" dir={direction} aria-hidden={at > 0}>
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
            </div>
            <nav
              className="jc-shore"
              aria-label={ar ? "استكشف المدينة" : "Explore the city"}
              inert={menu}
            >
              {!at ? (
                <>
                  <button className="jc-directory" onClick={() => section("index")}>
                    <Grid3X3 />
                    {catalog}
                  </button>
                  <button className="choose" dir={direction} onClick={() => shift(1)}>
                    {ar ? "اختر مبنى" : "Choose a building"}
                  </button>
                  <button className="jc-count" onClick={() => section("work")}>
                    <Compass />
                    <span dir={direction}>
                      {entrances.length}
                      {ar ? " مشروعًا" : " projects"}
                    </span>
                  </button>
                </>
              ) : (
                <>
                  <button className="to-city" onClick={home}>
                    <Compass />
                    {ar ? "نظرة عامة" : "Overview"}
                  </button>
                  <div className="jc-drag">
                    <button
                      aria-label={ar ? "المشروع السابق" : "Previous project"}
                      onClick={() => shift(-1)}
                    >
                      <ArrowLeft />
                    </button>
                    <button onClick={() => section("index")} aria-label={catalog}>
                      <span aria-live="polite">
                        {digits(at)} / {digits(entrances.length)}
                      </span>
                    </button>
                    <button
                      aria-label={ar ? "المشروع التالي" : "Next project"}
                      onClick={() => shift(1)}
                    >
                      <ArrowRight />
                    </button>
                  </div>
                  <button className="jc-enter" onClick={() => enter(entrances[at - 1].slug)}>
                    {go}
                    <ArrowUpRight />
                  </button>
                </>
              )}
            </nav>
          </>
        ) : (
          <>
            <h1 className="sr-only" dir="auto">
              {study.name}
            </h1>
            <button className="jc-back" onClick={leave} inert={menu}>
              <ArrowLeft />
              {back}
            </button>
            <nav
              className="jc-gallery"
              inert={menu}
              aria-label={ar ? "صور المشروع" : "Project images"}
            >
              <button className="jc-info" onClick={() => overlay("info")}>
                {ar ? "عن المشروع" : "About project"}
              </button>
              <button
                className="jc-zoom"
                aria-label={ar ? "تكبير الصورة" : "Full view"}
                onClick={() => overlay("view")}
              >
                <ZoomIn />
              </button>
              <div className="jc-slides">
                <button aria-label={ar ? "السابقة" : "Previous"} onClick={() => step(-1)}>
                  <ArrowLeft />
                </button>
                <span aria-live="polite" data-images={screens.length}>
                  {digits(i + 1)} / {digits(screens.length)}
                </span>
                <button aria-label={ar ? "التالية" : "Next"} onClick={() => step(1)}>
                  <ArrowRight />
                </button>
              </div>
            </nav>
          </>
        )}
        {panel && (
          <StudioPanel
            lighting={lighting}
            currentImage={screens[i]?.image}
            key={panel}
            name={panel}
            directory={hash === "index"}
            contact={() => section("contact")}
            entry={entry}
            close={dismiss}
            home={home}
            at={at}
            enter={enter}
            nav={nav}
            night={!!night}
          />
        )}
        {view && (
          <Viewer
            contact={study.name}
            home={home}
            screens={screens}
            index={i}
            step={step}
            close={close}
          />
        )}
      </section>
    </>
  );
}
