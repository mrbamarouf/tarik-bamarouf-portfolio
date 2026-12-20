import { roomSetting } from "./roomSetting";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ZoomIn, Plus, X } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { getWhatsappHref } from "@/lib/contact";
import { rememberRoom } from "./crossing";
import { END, mark, type Tenant, type Visit } from "./route";
import { localized, imagesOf } from "./collection";
import { galleryCaption } from "./captions";
import { Viewer } from "./Viewer";
import { useSwipe } from "./useSwipe";
import { wheelGesture } from "./navigation";

const foregrounds = import.meta.glob<string>("../../assets/bands/*.webp", {
  eager: true,
  import: "default",
});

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
  const space = roomSetting(tenant.entry, night);
  const { entry, motif } = tenant,
    { language, isArabic: ar } = useLanguage();
  const study = useMemo(() => localized(entry, language), [entry, language]),
    screens = useMemo(() => imagesOf(study), [study]),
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
  const metadata = getProjectImageMetadata(screen.image);
  useNearbySlides(room, screens, at, hash, error);
  const [previews, setPreviews] = useState<Set<number>>(() => new Set());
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
  const name = visit.source?.startsWith("/about")
    ? ar
      ? "العودة إلى الخدمات"
      : "Back to services"
    : !visit.source || visit.source.startsWith("/work")
      ? ar
        ? "العودة إلى الأعمال"
        : "Back to work"
      : ar
        ? "العودة إلى المدينة"
        : "Back to the city";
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
    return () => rememberRoom(el);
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
  // A browser's native lazy-loading margin can include the whole horizontal strip.
  // Mount only thumbnails within one thumbnail of it, then keep them during this visit.
  useEffect(() => {
    const strip = tray.current!;
    if (typeof IntersectionObserver === "undefined") {
      setPreviews(new Set(Array.from({ length: n }, (_, i) => i)));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((item) => item.isIntersecting);
        if (!visible.length) return;
        visible.forEach(({ target }) => observer.unobserve(target));
        setPreviews((current) => {
          const next = new Set(current);
          visible.forEach(({ target }) => next.add(Number(target.getAttribute("data-slide"))));
          return next;
        });
      },
      { root: strip, rootMargin: "0px 36px" },
    );
    Array.from(strip.children).forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [n]);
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
    "--stone": "#" + entry.stone.toString(16).padStart(6, "0"),
    "--accent": "#" + entry.accent.toString(16).padStart(6, "0"),
    "--prop": "url(" + foregrounds["../../assets/bands/" + entry.slug + ".webp"] + ")",
    "--focus-wide": space.wide + "%",
    "--focus-tall": space.tall + "%",
    "--horizon": space.horizon + "%",
    "--vanishing": space.origin,
    "--local-light": space.light,
    "--image-ratio": metadata ? metadata.width / metadata.height : undefined,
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
      <div className="interior" aria-hidden="true">
        <picture className="room-photo">
          <source media="(orientation: portrait), (max-width: 670px)" srcSet={space.portrait} />
          <img src={space.landscape} decoding="async" fetchPriority="high" alt="" />
        </picture>
        <div className="house-light" />
        <div className="foreground" />
        {motif === "beam" && (
          <div className="rig">
            <i />
            <i />
            <i />
            <i />
          </div>
        )}
        {sip && (
          <div className="can-target">
            {Array.from({ length: 10 }, (_, i) => (
              <i key={i} style={{ "--i": i } as CSSProperties} />
            ))}
          </div>
        )}
      </div>
      <div className="room-actions">
        <button className="return" onClick={back}>
          <ArrowLeft />
          {name}
        </button>
      </div>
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
                  width={metadata?.width}
                  height={metadata?.height}
                  decoding="async"
                  fetchPriority="high"
                  sizes="(orientation: portrait) 90vw, 58vw"
                  srcSet={metadata?.srcSet}
                  src={screen.image}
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
          <div className="gallery" role="group" aria-label={ar ? "صور المشروع" : "Project gallery"}>
            <button aria-label={ar ? "السابق" : "Previous"} onClick={() => step(-1)}>
              <ArrowLeft />
            </button>
            <div className="thumbs" ref={tray}>
              {screens.map((s, i) => (
                <button
                  key={s.image}
                  data-slide={i}
                  onClick={() => select(i)}
                  aria-pressed={i === at}
                  aria-label={sip ? labels[i] : s.title}
                >
                  <span className="thumbnail" aria-hidden="true">
                    {(i === at || previews.has(i)) && (
                      <img
                        loading="lazy"
                        decoding="async"
                        fetchPriority="low"
                        sizes="(orientation: portrait) 16vw, 8vw"
                        srcSet={getProjectImageMetadata(s.image)?.srcSet}
                        src={smallPreview(s.image)}
                        alt=""
                        onError={(e) => e.currentTarget.removeAttribute("srcset")}
                      />
                    )}
                  </span>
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
          <button className="about-project" aria-haspopup="dialog" onClick={() => open("info")}>
            {ar ? "عن المشروع" : "Project details"} <Plus size={18} aria-hidden="true" />
          </button>
        </article>
      </div>
      <dialog
        ref={info}
        dir={ar ? "rtl" : "ltr"}
        className="project-info"
        aria-labelledby="project-name"
        onCancel={(e) => {
          e.preventDefault();
          back();
        }}
      >
        <button onClick={back} aria-label={ar ? "إغلاق" : "Close"}>
          <X />
        </button>
        <h2 id="project-name">{study.name}</h2>
        <p>{galleryCaption(study, language)}</p>
        <h3>{ar ? "الأعمال المنفذة" : "Scope of work"}</h3>
        <p>{study.details.services}</p>
        {url && (
          <a href={url} target="_blank" rel="noreferrer">
            {ar ? "زيارة الموقع" : "Visit website"}
          </a>
        )}
        <a href={getWhatsappHref(language, study.name)} target="_blank" rel="noreferrer">
          {ar ? "ناقش مشروعك معي" : "Discuss your project"}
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

import { useNearbySlides, smallPreview } from "./galleryFlow";
