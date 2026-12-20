import {CopyMenu} from "../CopyMenu";
import { useLocation, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Clock3, Sun, Moon, CornerDownLeft, Grid2X2 } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { cityPath } from "@/lib/experienceGateway";
import { Identity } from "./Identity";
import { bindWeatherAudio } from "./WeatherAudio";
import { Overture } from "./Reel";
import { sections } from "./route";
import { Directory, Credentials } from "./Pages";
import { HouseWalk } from "./HouseWalk";
import { houseRoom, type HouseRoom } from "./houseRoute";
import { crossing, remember } from "./crossing";
import { roomSetting } from "./roomSetting";
import { imagesOf, localized } from "./collection";
import { prepareGallery } from "./galleryFlow";
import { Showroom } from "./Showroom";
import { initialMode, saveMode, nightFor, type LightMode } from "./sun";
import { bySlug, type Visit } from "./route";
import "./city.css";
import "./walk.css";
import "./showroom.css";
import "./pages.css";
import "./viewer6.css";

import { loadScene, UpdatedGraph } from "./sceneLoader";

// One opening per document, including direct loads without the shell curtain.
let entered = false;
const modes = [
  ["auto", Clock3, "تلقائي", "Auto"],
  ["day", Sun, "نهار", "Day"],
  ["night", Moon, "ليل", "Night"],
] as const;
export function City() {
  const { language, isArabic: ar, setLanguage } = useLanguage(),
    { history } = useRouter(),
    loc = useLocation();
  const base = "/2027";
  const path = cityPath(loc.pathname, base);
  const publicUrl = (local: string) => local==="/"?"/":local.startsWith("/#")?base+local:base+local;
  const plazaLabel=ar?"الساحة":"Arrival plaza";
  const [ready, mount] = useState(false),
    [opening, show] = useState(() => path === "/" && !entered && !new URLSearchParams(loc.searchStr).has("tb-intro")),
    [drawn, ink] = useState(false),
    [mode, choose] = useState<LightMode>("auto"),
    [night, light] = useState(() => nightFor("auto")),
    [cityJourney, prepareCity] = useState(false),
    [classicJourney, prepareClassic] = useState(false),
    [cityFailed, setCityFailed] = useState(false),
    [cityAttempt, retryCity] = useState(0),
    [cityReady, cityPrepared] = useState(false),
    [plazaRequest, requestPlaza] = useState(0);
  const houseLive=useRef(0);
  const live = useRef<Visit>({}),
    previous = useRef(""),
    shell = useRef<HTMLElement>(null);
  const hash = ready ? loc.hash : "";
  const brand = bySlug(path.split("/")[2] || "");
  const section =
    sections.find(
      ([url]) =>
        url === path + (hash ? "#" + hash : "") || (path === "/" && hash && url.endsWith(hash)),
    ) || sections.find(([url]) => url === path);
  const page = brand ? "project" : section?.[0] === "/#city" ? "/" : section?.[0] || "/",
    home = page === "/",
    work = page === "/work";
  const visit: Visit = ready ? { ...(loc.state as Visit) } : {};
  const anchor = home ? hash : visit.source?.split("#")[1] || "";
  const cityHome=home&&(hash==="city"||hash.startsWith("door-")||visit.distance!=null);
  const housePage=houseRoom(page);
  const showHouse=(home&&!cityHome)||Boolean(housePage);
  const [approaching, approach] = useState(false);
  const [District, setDistrict] = useState<typeof import("./District").District>();
  const [moduleError, rejectModule] = useState(false);
  const changedVersion=useRef(false);
  function retryScene() {
    // Only an explicit retry may open the new graph after a deploy.
    if(changedVersion.current){
      const next=new URL("/2027",window.location.origin);
      next.searchParams.set("tb-intro","played");
      next.searchParams.set("lang",ar?"ar":"en");
      next.hash=window.location.hash.startsWith("#door-")?window.location.hash:"#city";
      window.location.assign(next.href);
      return;
    }
    setCityFailed(false);retryCity(n=>n+1);
  }
  useEffect(()=>{
    if (!showHouse || !home || classicJourney || cityJourney) { approach(false); return; }
    let timer = 0;
    const cancel = () => {clearTimeout(timer); approach(false)};
    const prepare = () => {clearTimeout(timer); approach(true); timer=window.setTimeout(cancel,45000)};
    window.addEventListener("city-approach",prepare);
    window.addEventListener("city-away",cancel);
    return ()=>{clearTimeout(timer);window.removeEventListener("city-approach",prepare);window.removeEventListener("city-away",cancel)};
  },[showHouse,home,classicJourney,cityJourney]);
  const showCity=(approaching&&showHouse&&home)||cityHome||(brand&&visit.source?.split("#")[0]==="/"&&visit.distance!=null)||cityJourney;
  useEffect(()=>{
    if (!ready || !showCity || District) return;
    let current=true;
    rejectModule(false);
    loadScene("District","District",()=>import("./District")).then(module=>{
      if(current)setDistrict(()=>module.District);
    },error=>{if(current){changedVersion.current=error instanceof UpdatedGraph;rejectModule(true)}});
    return ()=>{current=false};
  },[ready,!!showCity,cityAttempt,District]);
  const roomPaths:Record<HouseRoom,string>={about:"/about",services:"/about#services",process:"/about#process",contact:"/contact"};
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
      cityPath(window.location.pathname, base) === "/" &&
      !window.location.hash &&
      new URLSearchParams(window.location.search).get("tb-intro")!=="played" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      show(true);
    else show(false);
    const url = new URL(window.location.href);
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const freshCity = cityPath(url.pathname, base) === "/" && !url.hash && navigation?.type !== "back_forward";
    if (freshCity || url.searchParams.has("tb-entry-at") || url.searchParams.has("tb-intro")) {
      url.searchParams.delete("tb-entry-at");
      url.searchParams.delete("tb-intro");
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
    if (path !== "/" || hash) show(false);
    if(path!=="/"||hash){prepareCity(false);prepareClassic(false);cityPrepared(false);}
    const current = brand?.entry.slug || "";
    if (current !== previous.current) {
      crossing(shell.current!, previous.current, current);
    }
    previous.current = current;
  }, [path, hash, brand]);
  const save = (extra: Visit = {}) => {
    const state = {
      ...history.location.state,
      ...(cityHome || work ? live.current : {}),
      ...extra,
    };
    history.replace(history.location.href, state);
    history.flush();
  };
  function go(url: string, focus?: string) {
    show(false);
    const current = path + (hash ? "#" + hash : "");
    if (url === current) {
      if(home&&!cityHome){requestPlaza(n=>n+1);return;}
      if (home)
        shell.current?.querySelector(".walk")?.scrollTo({
          top: 0,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
      return;
    }
    save({ focus });
    if(url==="/"&&showHouse){requestPlaza(n=>n+1);return;}
    if(url==="/"){houseLive.current=0;prepareCity(false);prepareClassic(false);}
    if(url==="/#city"&&showHouse){startCity();return;}
    history.push(publicUrl(url), {
      source: current,
      districtPath: cityHome ? live.current.districtPath : undefined,
      distance: cityHome&&url.startsWith("/work/") ? (live.current.distance ?? visit.distance) : undefined,
    });
    history.flush();
  }
  const startCity=useCallback(()=>{setCityFailed(false);window.dispatchEvent(new Event("city-approach"));show(false);prepareClassic(false);prepareCity(true);},[]);
  useEffect(()=>{
    if(!ready||!showHouse||opening||housePage||!classicJourney)return;
    const link=document.createElement("link");
    link.rel="prefetch";
    link.as="document";
    link.href="/2026?tb-intro=played";
    document.head.appendChild(link);
    return ()=>link.remove();
  },[ready,showHouse,opening,housePage,cityReady,classicJourney]);
  const startClassic=useCallback(()=>{show(false);prepareCity(false);prepareClassic(true);},[]);
  const finishClassic=useCallback(()=>{window.location.assign("/2026?tb-intro=played");},[]);
  const cancelCity=useCallback(()=>{approach(false);prepareCity(false);prepareClassic(false);cityPrepared(false);},[]);
  const returnArrival=()=>{
    houseLive.current=0;
    if(path!=="/"||hash){history.replace(publicUrl("/"),{});history.flush();}
  };
  const finishCity=useCallback(()=>{
    history.replace(publicUrl("/#city"),{});history.flush();
    prepareCity(false);cityPrepared(false);houseLive.current=0;
  },[base,history]);
  useLayoutEffect(()=>{
    if(!cityJourney||!showHouse||!ready)return;
    const el=shell.current!;
    const check=()=>{
      cityPrepared(Boolean(el.querySelector('.walk:not(.house-walk) canvas[data-fitted="true"][data-aligned]')));
      setCityFailed(Boolean(el.querySelector('[data-city-failed]')));
    };
    const observer=new MutationObserver(check);observer.observe(el,{subtree:true,childList:true,attributes:true,attributeFilter:["data-fitted","data-aligned"]});check();return()=>observer.disconnect();
  },[cityJourney,showHouse,ready,housePage]);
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
      if (hash === "info" || hash === "view" || e.defaultPrevented) return;
      if (e.key === "Escape") {
        if (opening) show(false);
        else if (!home) back();
        return;
      }
      if(showHouse){
        if(document.activeElement===document.body&&["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","w","s","a","d"].includes(e.key)){
          const el=shell.current?.querySelector<HTMLElement>(".house-walk");
          el?.focus({preventScroll:true});
          el?.dispatchEvent(new KeyboardEvent("keydown",{key:e.key,bubbles:true,cancelable:true}));
          e.preventDefault();
        }
        return;
      }
      if (
        home &&
        document.activeElement === document.body &&
        ["ArrowUp", "ArrowDown", "PageDown", "PageUp", "Home", "End", " "].includes(e.key)
      ) {
        e.preventDefault();
        show(false);
        const box = shell.current?.querySelector(showHouse?".house-walk":".walk");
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
  const enter = (slug: string) => {
    // The same committed visit handles keyboard, tap and pointer. A drag
    // that happens to start over a storefront must not decode its gallery.
    const tenant = bySlug(slug);
    if (tenant) {
      const scene = roomSetting(tenant.entry, night);
      const image = new Image();
      image.decoding = "async";
      image.src = matchMedia("(orientation: portrait), (max-width: 670px)").matches
        ? scene.portrait
        : scene.landscape;
      image.decode?.().catch(() => {});
      // Match the viewer's responsive source selection. Load only on real
      // intent so a pass along the street never downloads every gallery.
      const hero=imagesOf(localized(tenant.entry,language))[0];
      if(hero)prepareGallery(hero.image);
    }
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
      data-house={showHouse}
      data-opening={opening}
      data-dark={night}
      onWheel={(e)=>{
        if(showHouse&&home&&!cityJourney&&!classicJourney&&!(e.target as Element).closest(".walk")){
          shell.current?.querySelector(".house-walk")?.dispatchEvent(new WheelEvent("wheel",{deltaY:e.deltaY,bubbles:true}));
        }
      }}
      onTouchStartCapture={opening ? dismiss : undefined}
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
      {ready && showCity && !District && !showHouse && (
        <div className="walk scene-recovery" role="status">
          {moduleError ? <button className="retry-city" onClick={retryScene}>{ar?"إعادة المحاولة":"Try again"}</button>
            : ar?"جارٍ تجهيز المدينة":"Preparing the city"}
        </div>
      )}
      {ready && showCity && District && (
        <District
          throughGate={showHouse} active={home || cityJourney}
          tracing={opening && !drawn}
          key={anchor.startsWith("door-") ? anchor : "walk"+cityAttempt}
          language={language}
          night={night}
          visit={showHouse?{}:visit}
          live={live}
          dismiss={dismiss}
          enter={enter}
        />
      )}
      {ready&&showHouse&&<HouseWalk
        night={night} opening={opening} active={true} room={housePage} initialRoom={housePage}
        cityJourney={cityJourney} classicJourney={classicJourney} startClassic={startClassic} finishClassic={finishClassic} cityReady={cityReady} cityFailed={cityFailed||moduleError} retryCity={retryScene} startCity={startCity} finishCity={finishCity} cancelCity={cancelCity}
        goRoom={room=>go(roomPaths[room])} leaveRoom={()=>{history.replace(publicUrl("/"),{});history.flush();}} arrival={returnArrival} dismiss={dismiss} live={houseLive} plazaRequest={plazaRequest}
      />}
      {home || housePage ? null : work ? (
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
          home={() => go("/#city")}
          save={save}
        />
      ) : (
        <Credentials />
      )}
      <div className="mast">
        <button aria-label={ar ? "الساحة" : "Arrival plaza"} onClick={() => go("/")}>
          <Identity />
        </button>
        <div className="utilities unified-utilities">
          {(!showHouse||housePage)&&<button className="plaza-return" onClick={()=>go("/")} aria-label={plazaLabel}><CornerDownLeft/><span>{plazaLabel}</span></button>}
          {cityHome&&<button className="unified-index" onClick={()=>go("/work")} aria-label={ar?"فهرس المشاريع":"Project directory"}><Grid2X2/></button>}
          {!brand&&<button className="unified-light" aria-label={ar?"تغيير الإضاءة":"Change lighting"} title={ar?"تلقائي / نهار / ليل":"Auto / Day / Night"} onClick={()=>{const next=modes[(modes.findIndex(m=>m[0]===mode)+1)%3][0];choose(next);saveMode(next);}}>{mode==="auto"?<Clock3/>:mode==="day"?<Sun/>:<Moon/>}</button>}
          <CopyMenu ar={ar}/>
          <button className="language" onClick={() => setLanguage(ar ? "en" : "ar")}>{ar ? "EN" : "عربي"}</button>
        </div>
      </div>
      {opening && <Overture ar={ar} dismiss={dismiss} signed={signed} />}
    </section>
  );
}

import {seats} from "./Blocks";
import "./seafront.css";
