import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ZoomIn, ArrowUpRight, X } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { getWhatsappHref } from "@/lib/contact";
import { remember } from "./crossing";
import { END, mark, interior, type Tenant, type Visit } from "./route";
import { localized, imagesOf } from "./collection";
import { galleryCaption } from "./captions";
import { Viewer } from "./Viewer";
import { useSwipe } from "./useSwipe";
import { wheelGesture } from "./navigation";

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
    save({ slide: (i + n) % n });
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
    if (import.meta.env.DEV)
      (
        window as Window & {
          __walkAudit?: { sample: (s: number, z: string, inside: boolean) => void };
        }
      ).__walkAudit?.sample(Number(window.history.state?.distance || 0) / END, tenant.zone, true);
    const el = room.current!;
    el.focus({ preventScroll: true });
    return () => remember(el.querySelector(sip ? ".can-target" : ".brand img"));
  }, [sip, tenant.zone]);
  useLayoutEffect(() => {
    const strip = tray.current!,
      thumb = strip.children[at] as HTMLElement;
    if (thumb)
      strip.scrollLeft +=
        thumb.getBoundingClientRect().left -
        strip.getBoundingClientRect().left -
        (strip.clientWidth - thumb.clientWidth) / 2;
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
      data-world={entry.slug}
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
          <small>{sip ? study.category : study.details.industry}</small>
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
