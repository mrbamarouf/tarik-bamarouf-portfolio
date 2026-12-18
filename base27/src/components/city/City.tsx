import { useLocation, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Clock3, Sun, Moon, Menu, X, Columns2 } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { cityPath } from "@/lib/experienceGateway";
import { Identity } from "./Identity";
import { District } from "./District";
import { bindWeatherAudio } from "./WeatherAudio";
import { Overture } from "./Reel";
import { sections } from "./route";
import { Directory, Pages, Process } from "./Pages";
import { crossing, remember } from "./crossing";
import { roomSetting } from "./roomSetting";
import { Showroom } from "./Showroom";
import { initialMode, saveMode, nightFor, type LightMode } from "./sun";
import { bySlug, type Visit } from "./route";
import "./city.css";
import "./walk.css";
import "./showroom.css";
import "./pages.css";
import "./viewer6.css";

// One opening per document, including direct loads without the shell curtain.
let entered = false;
const modes = [
  ["auto", Clock3, "تلقائي", "Auto"],
  ["day", Sun, "نهار", "Day"],
  ["night", Moon, "ليل", "Night"],
] as const;
export function City() {
  const { language, isArabic: ar, setLanguage } = useLanguage(),
    { history, basepath } = useRouter(),
    loc = useLocation();
  const base = basepath.replace(/\/$/, "");
  const path = cityPath(loc.pathname, basepath);
  const publicUrl = (local: string) => (local === "/" && base ? base : base + local);
  const experienceLabel = ar ? "اختيار التجربة" : "Choose experience";
  const [ready, mount] = useState(false),
    [opening, show] = useState(() => path === "/" && !entered),
    [drawn, ink] = useState(false),
    [mode, choose] = useState<LightMode>("auto"),
    [night, light] = useState(() => nightFor("auto")),
    [menu, toggle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null),
    live = useRef<Visit>({}),
    previous = useRef(""),
    shell = useRef<HTMLElement>(null);
  const hash = ready ? loc.hash : "";
  const brand = bySlug(path.split("/")[2] || "");
  const section =
    sections.find(
      ([url]) =>
        url === path + (hash ? "#" + hash : "") || (path === "/" && hash && url.endsWith(hash)),
    ) || sections.find(([url]) => url === path);
  const page = brand ? "project" : section?.[0] || "/",
    home = page === "/",
    work = page === "/work";
  const visit: Visit = ready ? { ...(loc.state as Visit) } : {};
  const anchor = home ? hash : visit.source?.split("#")[1] || "";
  const dismiss = useCallback(() => show(false), []);
  const signed = useCallback(() => ink(true), []);
  if (hash.startsWith("door-") && visit.distance == null)
    visit.distance = hash==="door-junction"?246:hash==="door-pier"?256:hash==="door-arena"?298:hash==="door-events"?seats:(bySlug(hash.slice(5))?.at ?? 8)-8;
  useLayoutEffect(() => {
    mount(true); if(new URLSearchParams(window.location.search).get("lang")==="ar") setLanguage("ar");
    const m = (new URLSearchParams(window.location.search).get("scene")==="dusk" ? "night" : initialMode());
    choose(m);
    light(nightFor(m));
    delete document.documentElement.dataset.curtain;
    delete document.documentElement.dataset.resolving;
    if (
      !entered &&
      (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)
        ?.type !== "back_forward" &&
      cityPath(window.location.pathname, basepath) === "/" &&
      !window.location.hash &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      show(true);
    else show(false);
    const url = new URL(window.location.href);
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const freshCity = cityPath(url.pathname, basepath) === "/" && !url.hash && navigation?.type !== "back_forward";
    if (freshCity || url.searchParams.has("tb-entry-at")) {
      url.searchParams.delete("tb-entry-at");
      const state = freshCity
        ? { ...history.location.state, distance: undefined, top: undefined, districtPath: undefined, source: undefined, focus: undefined }
        : history.location.state;
      history.replace(url.pathname + url.search + url.hash, state);
      history.flush();
    }
    entered = true;
  }, []);
  useEffect(bindWeatherAudio, []);
  useEffect(() => {
    // The first render still has the SSR "auto" mode. Wait for the saved
    // preference so this effect cannot undo the first layout's light choice.
    if (!ready) return;
    const refresh = () => light(nightFor(mode));
    refresh();
    if (mode !== "auto") return;
    const interval = setInterval(refresh, 5000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [ready, mode]);
  useLayoutEffect(() => {
    toggle(false);
    if (path !== "/" || hash) show(false);
    const current = brand?.entry.slug || "";
    if (current !== previous.current) {
      crossing(shell.current!, previous.current, current);
    }
    previous.current = current;
  }, [path, hash, brand]);
  useEffect(() => {
    if (menu) dialog.current?.showModal();
    else dialog.current?.close();
  }, [menu]);
  const save = (extra: Visit = {}) => {
    const state = {
      ...history.location.state,
      ...(home || work ? live.current : {}),
      ...extra,
    };
    history.replace(history.location.href, state);
    history.flush();
  };
  function go(url: string, focus?: string) {
    toggle(false);
    show(false);
    const current = path + (hash ? "#" + hash : "");
    if (url === current) {
      if (home)
        shell.current?.querySelector(".walk")?.scrollTo({
          top: 0,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      return;
    }
    save({ focus });
    history.push(publicUrl(url), {
      source: current,
      distance: home ? (live.current.distance ?? visit.distance) : undefined,
    });
    history.flush();
  }
  function layer(name: string) {
    history.push(publicUrl(path + "#" + name), {
      ...history.location.state,
      overlay: true,
    });
    history.flush();
  }
  function back() {
    if (brand && (hash === "info" || hash === "view")) {
      if (visit.overlay) history.back();
      else history.replace(publicUrl(path), { ...visit, overlay: false });
    } else if (visit.source) history.back();
    else history.replace(publicUrl(brand ? "/work" : "/"));
    history.flush();
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (menu || hash === "info" || hash === "view" || e.defaultPrevented) return;
      if (e.key === "Escape") {
        if (opening) show(false);
        else if (!home) back();
        return;
      }
      if (
        home &&
        document.activeElement === document.body &&
        ["ArrowUp", "ArrowDown", "PageDown", "PageUp", "Home", "End", " "].includes(e.key)
      ) {
        e.preventDefault();
        show(false);
        const box = shell.current?.querySelector(".walk");
        box?.scrollBy(
          0,
          e.key === "Home"
            ? -1e6
            : e.key === "End"
              ? 1e6
              : e.key === "ArrowUp"
                ? -95
                : e.key === "ArrowDown"
                  ? 95
                  : e.key === "PageUp"
                    ? -510
                    : 510,
        );
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useGalleryIntent(shell);
  const enter = (slug: string) => {
    remember(
      shell.current?.querySelector(
        '[data-door="' + slug + '"] ' + (slug === "sip" ? ".tin" : ".plaque img"),
      ) ||
        shell.current?.querySelector('[data-card="' + slug + '"]') ||
        null,
    );
    go("/work/" + slug, slug);
  };
  return (
    <section
      ref={shell}
      className="jc v2"
      dir="ltr"
      lang={language}
      data-ready={ready}
      data-page={page}
      data-opening={opening}
      data-dark={night}
      onTouchStartCapture={opening ? dismiss : undefined}
      onPointerDownCapture={(e) => {
        if (opening || !e.isPrimary) return;
        const target = (e.target as Element).closest<HTMLElement>("[data-card],[data-door]");
        if (!target) return;
        const tenant = bySlug(target.dataset.door || target.dataset.card || "");
        if (!tenant) return;
        const scene = roomSetting(tenant.entry, night);
        const image = new Image();
        image.decoding = "async";
        image.src = matchMedia("(orientation: portrait), (max-width: 670px)").matches
          ? scene.portrait
          : scene.landscape;
        image.decode().catch(() => {});
      }}
      onClickCapture={(e) => {
        if (opening) {
          dismiss();
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        const link = (e.target as Element).closest("a");
        if (link?.href.startsWith("https://wa.me/") || link?.href.startsWith("mailto:"))
          window.gtag?.(
            "event",
            link.href.startsWith("mailto:") ? "contact_intent" : "whatsapp_click",
            { page_path: path, language },
          );
      }}
    >
      {ready && (home || (brand && visit.source?.split("#")[0] === "/")) && (
        <District
          active={home}
          tracing={opening && !drawn}
          key={anchor.startsWith("door-") ? anchor : "walk"}
          language={language}
          night={night}
          visit={visit}
          live={live}
          dismiss={dismiss}
          enter={enter}
        />
      )}
      {home ? null : work ? (
        <Directory key={String(ready)} live={live} visit={visit} enter={enter} />
      ) : brand ? (
        <Showroom
          key={brand.entry.slug + ready}
          tenant={brand}
          visit={visit}
          hash={hash}
          night={night}
          back={back}
          layer={layer}
          home={() => go("/")}
          save={save}
        />
      ) : page === "/about#process" ? (
        <Process />
      ) : (
        <Pages key={page} page={page} go={go} enter={enter} />
      )}
      <div className="mast">
        <button aria-label={ar ? "المدينة" : "City"} onClick={() => go("/")}>
          <Identity />
        </button>
        <nav className="switcher" dir="rtl">
          {sections.slice(0, 2).map(([url, a, b]) => (
            <button
              key={url}
              aria-current={page === url ? "page" : undefined}
              onClick={() => go(url)}
            >
              {ar ? a : b}
            </button>
          ))}
        </nav>
        <div className="utilities">
          <a
            className="mast-gateway"
            href="/"
            dir={ar ? "rtl" : "ltr"}
            aria-label={experienceLabel + " — 2026 / 2027"}
            title={experienceLabel}
          >
            <Columns2 aria-hidden="true" />
            <span>{experienceLabel}</span>
            <bdi dir="ltr">2026 / 2027</bdi>
          </a>
          <button className="language" onClick={() => setLanguage(ar ? "en" : "ar")}>
            {ar ? "EN" : "عربي"}
          </button>
          <button
            aria-label={ar ? "القائمة" : "Menu"}
            aria-haspopup="dialog" aria-expanded={menu} className="hamburger"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
        </div>
      </div>
      <dialog
        className="walk-menu" data-section={page}
        ref={dialog}
        aria-label={ar ? "القائمة" : "Menu"}
        dir={ar ? "rtl" : "ltr"}
        onCancel={() => toggle(false)}
        onClick={(e) => {
          if (e.target === dialog.current) toggle(false);
        }}
      >
        <div>
          <div className="walk-menu-head">
            <span>{ar ? "القائمة" : "Menu"}</span>
            <button
              className="menu-close"
              aria-label={ar ? "إغلاق" : "Close"}
              onClick={() => toggle(false)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
          <a className="experience-gateway" href="/">
            <Columns2 aria-hidden="true" />
            <span>{experienceLabel}</span>
            <bdi dir="ltr">2026 / 2027</bdi>
          </a>
          {sections.map(([url, a, b]) => (
            <button key={url} onClick={() => go(url)}>
              {ar ? a : b}
            </button>
          ))}
          <div className="lights">
            {modes.map(([m, Icon, a, b]) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => {
                  choose(m);
                  saveMode(m);
                }}
              >
                <Icon />
                {ar ? a : b}
              </button>
            ))}
          </div>
        </div>
      </dialog>
      {opening && <Overture ar={ar} dismiss={dismiss} signed={signed} />}
    </section>
  );
}

import {seats} from "./Blocks";
import "./menu.css";
import "./seafront.css";

import { useGalleryIntent } from "./galleryFlow";
