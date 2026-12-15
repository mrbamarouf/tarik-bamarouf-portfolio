import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ZoomIn, ArrowUpRight, X } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { getWhatsappHref } from "@/lib/contact";
import { mark, interior, type Tenant, type Visit } from "./route";
import { localized, imagesOf } from "./collection";
import { galleryCaption } from "./captions";
import { Viewer } from "./Viewer";
import { useSwipe } from "./useSwipe";
import { wheelGesture } from "./navigation";

let origin: DOMRect | undefined;
export function crossing(el: HTMLElement, from: string, to: string) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const id = to || from,
    sip = id === "sip";
  const door =
    el.querySelector('[data-door="' + id + '"] ' + (sip ? ".tin" : ".plaque img")) ||
    el.querySelector('[data-card="' + id + '"]');
  const target = el.querySelector(sip ? ".can-target" : ".brand img");
  const start = to ? origin : target?.getBoundingClientRect() || origin;
  const end = (to ? target : door)?.getBoundingClientRect();
  origin = undefined;
  if (!start || !end || !start.width || !end.width) return;
  const img = document.createElement("img");
  img.className = "flying";
  img.alt = "";
  img.src = sip ? "/walk/can.webp" : mark(id);
  const dock = to ? target : door;
  const room = el.querySelector<HTMLElement>(".showroom");
  const destination = sip && to ? room : (dock as HTMLElement);
  const duration = sip ? 970 : 595;
  if (destination) destination.style.opacity = "0";
  const frame = (r: DOMRect, angle: number) => ({
    left: r.left + "px",
    top: r.top + "px",
    width: r.width + "px",
    height: r.height + "px",
    transform: "rotate(" + angle + "deg)",
  });
  document.body.append(img);
  if (sip) {
    for (let i = 0; i < 15; i++) {
      const bubble = document.createElement("i");
      bubble.className = "spritz";
      document.body.append(bubble);
      const dx = Math.sin(i * 2.4) * end.width * 0.54;
      const dy = Math.cos(i * 2.4) * end.height * 0.55;
      bubble.animate(
        [
          {
            left: start.left + start.width * 0.5 + "px",
            top: start.top + start.height * 0.5 + "px",
            opacity: 0,
          },
          { opacity: 0.86, offset: 0.65 },
          {
            left: end.left + end.width * 0.5 + dx + "px",
            top: end.top + end.height * 0.5 + dy + "px",
            opacity: 0,
          },
        ],
        { duration: duration + i * 10, easing: "ease-out" },
      ).onfinish = () => bubble.remove();
    }
  }
  const flight = img.animate([frame(start, to ? 0 : -9), frame(end, to ? -9 : 0)], {
    duration,
    easing: "cubic-bezier(.22,.65,.25,1)",
    fill: "forwards",
  });
  const cleanup = () => {
    img.remove();
    if (destination) destination.style.opacity = "";
  };
  flight.onfinish = flight.oncancel = cleanup;
}
export function remember(el: Element | null) {
  origin = el?.getBoundingClientRect();
}
type Props = {
  tenant: Tenant;
  visit: Visit;
  night: boolean;
  hash: string;
  layer: (s: string) => void;
  save: (s: Visit) => void;
  back: () => void;
  home: () => void;
};
export function Showroom({ tenant, visit, night, hash, layer, save, back, home }: Props) {
  const { entry, motif } = tenant,
    { language, isArabic: ar } = useLanguage();
  const study = localized(entry, language),
    screens = imagesOf(study),
    sip = entry.slug === "sip",
    n = screens.length;
  const [index, set] = useState(Math.min(n - 1, visit.slide || 0)),
    [error, fail] = useState(false);
  const wheel = useRef(wheelGesture()),
    tray = useRef<HTMLDivElement>(null),
    info = useRef<HTMLDialogElement>(null),
    room = useRef<HTMLDivElement>(null);
  const at = (index + n) % n;
  const screen = screens[at];
  const select = (i: number) => {
    fail(false);
    set((i + n) % n);
  };
  const step = (d: number) => select(at + d);
  const swipe = useSwipe(step, entry.slug);
  const labels = ar
    ? ["الرئيسية", "النكهات", "بدون سكر", "قصة العلامة", "المنتجات"]
    : ["Home", "Flavours", "Zero", "Brand story", "Products"];
  const source = visit.source?.startsWith("/work")
    ? "work"
    : visit.source?.startsWith("/about")
      ? "services"
      : visit.source
        ? "city"
        : "work";
  const name =
    source === "work"
      ? ar
        ? "العودة إلى الأعمال"
        : "Back to work"
      : source === "services"
        ? ar
          ? "العودة إلى الخدمات"
          : "Back to services"
        : ar
          ? "العودة إلى الممشى"
          : "Back to the walk";
  const url = study.url && study.url !== "#" ? study.url : undefined;
  useLayoutEffect(() => {
    const el = room.current!;
    el.focus({ preventScroll: true });
    return () => remember(el.querySelector(sip ? ".can-target" : ".brand img"));
  }, [sip]);
  useLayoutEffect(() => {
    tray.current?.children[at]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [at]);
  useLayoutEffect(() => {
    if (hash === "info") info.current?.showModal();
    else info.current?.close();
  }, [hash]);
  const open = (key: string) => {
    save({ slide: at });
    layer(key);
  };
  const css = {
    "--brand": "#" + entry.primary.toString(16).padStart(6, "0"),
    "--accent": "#" + entry.accent.toString(16).padStart(6, "0"),
    "--scene": "url(" + interior(entry, night) + ")",
  } as CSSProperties;
  return (
    <div
      className={"vpage showroom " + motif}
      ref={room}
      tabIndex={-1}
      style={css}
      onKeyDown={(e) => {
        if (!hash) {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }
      }}
    >
      <div className="interior">{sip && <div className="can-target" />}</div>
      <button className="return" onClick={back}>
        <ArrowLeft />
        {name}
      </button>
      <div className="installation">
        <div className="screen-area">
          <div
            className="display"
            {...swipe}
            onWheel={(e) => {
              const d = wheel.current(e.nativeEvent, e.timeStamp);
              if (d) step(d);
            }}
          >
            {error ? (
              <button onClick={() => fail(false)}>{ar ? "إعادة المحاولة" : "Retry"}</button>
            ) : (
              <button
                className="zoom"
                onClick={() => open("view")}
                aria-label={ar ? "تكبير الصورة" : "Zoom image"}
              >
                <img
                  alt={sip ? labels[at] : screen.title}
                  key={screen.image}
                  src={screen.image}
                  srcSet={getProjectImageMetadata(screen.image)?.srcSet}
                  sizes="(max-width:760px) 96vw, 62vw"
                  draggable={false}
                  onError={(e) => {
                    if (e.currentTarget.srcset) e.currentTarget.removeAttribute("srcset");
                    else fail(true);
                  }}
                />
                <ZoomIn />
              </button>
            )}
          </div>
          <div className="gallery">
            <button aria-label={ar ? "السابق" : "Previous"} onClick={() => step(-1)}>
              <ArrowLeft />
            </button>
            <div className="thumbs" ref={tray}>
              {screens.map((s, i) => (
                <button
                  key={s.image}
                  onClick={() => select(i)}
                  aria-pressed={i === at}
                  aria-label={sip ? labels[i] : s.title}
                >
                  <img
                    loading="lazy"
                    src={s.image}
                    srcSet={getProjectImageMetadata(s.image)?.srcSet}
                    sizes="140px"
                    alt=""
                  />
                  {sip && labels[i]}
                </button>
              ))}
            </div>
            <button aria-label={ar ? "التالي" : "Next"} onClick={() => step(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
        <article dir={ar ? "rtl" : "ltr"}>
          <span className={"brand " + entry.panel}>
            <img src={mark(entry.slug)} alt={entry.name} />
          </span>
          <h1>{study.name}</h1>
          <small>{study.category}</small>
          <p>{galleryCaption(study, language)}</p>
          <button className="about-project" onClick={() => open("info")}>
            {ar ? "عن المشروع" : "Project details"} <ArrowUpRight />
          </button>
        </article>
      </div>
      <dialog
        ref={info}
        dir={ar ? "rtl" : "ltr"}
        className="project-info"
        onCancel={(e) => {
          e.preventDefault();
          back();
        }}
      >
        <button onClick={back} aria-label={ar ? "إغلاق" : "Close"}>
          <X />
        </button>
        <h2>{study.name}</h2>
        <p>{galleryCaption(study, language)}</p>
        <h3>{ar ? "الأعمال المنفذة" : "Scope of work"}</h3>
        <p>{study.details.services}</p>
        {url && (
          <a href={url} target="_blank" rel="noreferrer">
            {ar ? "زيارة الموقع" : "Visit website"} <ArrowUpRight />
          </a>
        )}
        <a href={getWhatsappHref(language, study.name)} target="_blank" rel="noreferrer">
          {ar ? "ناقش مشروعك معي" : "Discuss your project"} <ArrowUpRight />
        </a>
      </dialog>
      {hash === "view" && (
        <Viewer
          home={home}
          contact={study.name}
          screens={screens}
          index={at}
          step={step}
          close={back}
        />
      )}
    </div>
  );
}
