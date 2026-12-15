import { Atmosphere } from "./Environment";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "@/lib/language";
import { entrances, localized, type Entry, type Screen } from "./collection";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { Mark } from "./Mark";

type Frame = { id: string; outside: number; room?: Entry; dark: boolean };
function frame(outside: number, room: Entry | undefined, dark: boolean): Frame {
  const number = room ? room.order : outside - 1;
  const light = dark ? "-night" : "-day";
  const id = room
    ? "i" + number + (dark ? "-night" : "")
    : (outside ? "e" + number : "sea") + light;
  return { id, outside, room, dark };
}
const source = (id: string) => "/district/" + id + ".webp";
const narrow = "(max-aspect-ratio: 1/1)";
function preferredSource(id: string) {
  return source(
    id.startsWith("sea-") && matchMedia(narrow).matches ? id.replace("sea-", "coast-") : id,
  );
}

// Anchor coordinates are in the original photographs, independent of viewport.
// [x, y, sign width, door center y] in percent of each exposure.
const waterfront = {
  "giraffe-travel-tourism": [
    [67.2, 39.7, 4.28, 46.5],
    [75.3, 55.4, 8.45, 57.9],
  ],
  "opal-stones": [
    [22.4, 57.5, 5.72, 74.5],
    [23.45, 64.88, 7.5, 71.5],
  ],
  "circle-section": [
    [49.3, 61.1, 10.8, 74.1],
    [53.8, 65.9, 16.4, 70.8],
  ],
  "first-advance": [
    [69.9, 56.6, 7.1, 71],
    [77.3, 64, 11.9, 69.8],
  ],
  "tarta-de-amor": [
    [43.85, 37.5, 5.6, 45.4],
    [48.5, 54, 9.5, 57.1],
  ],
  "couture-experience": [
    [20.1, 33.4, 10.5, 42.4],
    [19.6, 53.1, 15.7, 57.5],
  ],
} as const;
const frontage = entrances.filter((e) => e.slug in waterfront);
const fascia = [
  [50, 32, 16, 74],
  [50, 32, 24, 70],
  [50, 32, 15, 71],
  [50, 31, 14, 68],
  [50, 60, 10, 75],
  [50, 31, 10.5, 66],
  [50, 34, 24, 71],
  [50, 26, 11.5, 62],
  [50, 38, 16, 72],
  [50, 35, 17, 68],
  [50, 35, 20, 68],
  [50, 46, 11, 65],
  [50, 24.5, 11, 63],
  [50, 27, 10, 65],
  [50, 34, 13, 69],
  [50, 31, 12, 67],
  [50, 37, 26, 70],
  [50, 45.6, 10.2, 69],
  [50, 34, 20, 65],
  [50, 32, 11, 68],
  [50, 41, 17, 70],
  [50, 31, 25, 68],
];

function Street({
  shot,
  enter,
  active,
}: {
  active: boolean;
  shot: Frame;
  enter: (slug: string) => void;
}) {
  const stops = shot.outside ? [entrances[shot.outside - 1]] : frontage;
  const { language } = useLanguage();
  return (
    <div className={shot.outside ? "avenue" : "harbor"}>
      <picture>
        {!shot.outside && (
          <source media={narrow} srcSet={source(shot.id.replace("sea-", "coast-"))} />
        )}
        <img
          className="exposure"
          draggable="false"
          src={source(shot.id)}
          onError={(e) => {
            e.currentTarget.dataset.failed = "";
          }}
          onLoad={(e) => {
            delete e.currentTarget.dataset.failed;
          }}
          fetchPriority="high"
          alt=""
        />
      </picture>
      {!shot.outside && <Atmosphere place="harbor" active={active} />}
      {stops.map((item) => {
        const anchors = waterfront[item.slug as keyof typeof waterfront];
        const [x, y, w, door] = shot.outside
          ? (fascia[item.order] ?? [50, 32, 15, 70])
          : anchors[0];
        const [left, top, width, bottom] = anchors?.[1] ?? [x, y, w, door];
        const study = localized(item, language);
        return (
          <button
            type="button"
            key={item.slug}
            data-sign={item.slug}
            data-panel={item.panel}
            aria-label={study.name + " · " + study.category}
            onClick={() => enter(item.slug)}
            style={
              {
                "--x": x + "%",
                "--y": y + "%",
                "--w": w + "%",
                "--entry-gap": door - y + "cqh",
                ...(!shot.outside
                  ? {
                      "--px": left + "%",
                      "--py": top + "%",
                      "--pw": width + "%",
                      "--pdoor": ((((bottom - top) / width) * 1750) / 899) * 100 + "%",
                    }
                  : {}),
                "--door": ((door - y) / w) * (shot.outside ? 674 / 1161 : 941 / 1672) * 100 + "%",
              } as CSSProperties
            }
          >
            <Mark entry={item} />
            <span className="threshold" />
            {!shot.outside && (
              <span className="placard" dir={language === "ar" ? "rtl" : "ltr"} aria-hidden="true">
                <bdi>{study.name}</bdi>
                <small>{study.category}</small>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

type Props = {
  active: boolean;
  at: number;
  entry?: Entry;
  night: boolean;
  enter: (slug: string) => void;
  screen?: Screen;
  open: () => void;
};
export function District({ active, at, entry, night, enter, screen, open }: Props) {
  const { isArabic } = useLanguage();
  const image = screen && getProjectImageMetadata(screen.image);
  const [current, setCurrent] = useState(() => frame(entry ? entry.order + 1 : at, entry, night));
  const [previous, setPrevious] = useState<Frame>();
  const last = useRef(current);
  const [ready, setReady] = useState(false);
  const [failure, setFailure] = useState(false);
  const [attempt, retry] = useState(0);
  const [broken, setBroken] = useState("");
  const [refresh, reload] = useState(0);
  const [towards, aim] = useState("");
  const origin = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const next = frame(entry ? entry.order + 1 : at, entry, night);
    const from = last.current;
    if (next.id === from.id && ready) {
      aim("");
      setFailure(false);
      return;
    }
    let cancelled = false,
      timer = 0;
    let finish: (() => void) | undefined;
    const entering = !!entry && !from.room;
    const focus = !from.outside && next.outside && !entry && entrances[next.outside - 1];
    const plane = origin.current;
    const sign =
      plane &&
      focus &&
      plane.querySelector<HTMLElement>('.active [data-sign="' + focus.slug + '"]');
    if (sign && plane) {
      const r = sign.getBoundingClientRect(),
        p = plane.getBoundingClientRect();
      plane.style.setProperty("--aim-x", ((r.left + r.width / 2 - p.left) / p.width) * 100 + "%");
      plane.style.setProperty("--aim-y", ((r.top + r.height / 2 - p.top) / p.height) * 100 + "%");
    }
    const approachCity = sign && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    aim(approachCity ? "approach" : entering ? "cross" : "");
    const show = (shot: Frame) => {
      if (cancelled) return;
      if (ready && shot.id !== last.current.id) setPrevious(last.current);
      setCurrent(shot);
      last.current = shot;
    };
    const prepare = async (shot: Frame) => {
      const photo = new Image();
      photo.src = preferredSource(shot.id);
      await photo.decode();
    };
    setFailure(false);
    async function move() {
      const selected = prepare(next);
      if (entering && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const street = frame(next.outside, undefined, night);
        const approach = prepare(street).then(() => {
          show(street);
          return new Promise<void>((resolve) => {
            if (cancelled) return resolve();
            finish = resolve;
            timer = window.setTimeout(resolve, from.outside === next.outside ? 500 : 800);
          });
        });
        await Promise.all([approach, selected]);
      } else if (approachCity) {
        await Promise.all([
          selected,
          new Promise<void>((resolve) => {
            finish = resolve;
            timer = window.setTimeout(resolve, 440);
          }),
        ]);
      } else await selected;
      if (!cancelled) {
        show(next);
        setReady(true);
        aim("");
      }
    }
    // A stalled background must never hold the wheel or a project hostage.
    // Let the visible image finish loading independently of the transition.
    const fallback = () => {
      if (cancelled) return;
      show(next);
      aim("");
      setFailure(true);
      cancelled = true;
      clearTimeout(timer);
      finish?.();
    };
    const deadline = window.setTimeout(fallback, 3000);
    move()
      .catch(fallback)
      .finally(() => clearTimeout(deadline));
    return () => {
      cancelled = true;
      clearTimeout(deadline);
      clearTimeout(timer);
      finish?.();
    };
  }, [at, entry, night, ready, attempt]);

  useEffect(() => {
    if (!previous) return;
    const t = setTimeout(() => setPrevious(undefined), 1250);
    return () => clearTimeout(t);
  }, [previous]);

  // Warm only the two adjacent streets and the room visible at this stop.
  useEffect(() => {
    if (
      entry ||
      !active ||
      !ready ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    )
      return;
    const timer = setTimeout(() => {
      const ids = [
        frame(at + 1, undefined, night),
        frame(at - 1, undefined, night),
        frame(at, entrances[at - 1], night),
      ];
      for (const shot of ids) {
        if (shot.outside < 0 || shot.outside > entrances.length || shot.id === current.id) continue;
        const photo = new Image();
        photo.fetchPriority = "low";
        photo.src = preferredSource(shot.id);
      }
    }, 420);
    return () => clearTimeout(timer);
  }, [active, entry, night, ready, at, current.id]);

  const entering = entry && current.room !== entry;
  const transition =
    previous?.outside === current.outside && previous.room === current.room
      ? "light"
      : current.room
        ? "enter"
        : previous?.room
          ? "exit"
          : previous && current.outside < previous.outside
            ? "prev"
            : "next";
  return (
    <>
      <div
        className="district"
        ref={origin}
        data-destination={towards}
        style={{ "--entrance": (fascia[at - 1]?.[3] ?? 68) + "%" } as CSSProperties}
        data-loading={!failure && (!ready || current.id !== frame(at, entry, night).id)}
        data-status={failure ? "fallback" : ready ? "live" : "loading"}
        data-travel={
          entering ? "moving" : current.room ? "inside" : current.outside ? "facade" : "city"
        }
        data-approach={!!entering && previous?.outside !== current.outside}
        data-transition={transition}
      >
        {[previous, current].map(
          (shot, k) =>
            shot && (
              <div
                key={shot.id + ":" + attempt}
                data-frame={shot.id}
                data-dark={shot.dark}
                data-material={shot.room?.style}
                style={
                  shot.room
                    ? ({
                        "--glint": "#" + shot.room.accent.toString(16).padStart(6, "0"),
                      } as CSSProperties)
                    : undefined
                }
                className={"shot " + (k === 0 ? "outgoing" : "active")}
                inert={k === 0 || !!entering || shot.outside !== at || !!shot.room !== !!entry}
              >
                {shot.room ? (
                  <img
                    className="chamber"
                    src={source(shot.id)}
                    onError={(e) => {
                      e.currentTarget.dataset.failed = "";
                    }}
                    onLoad={(e) => {
                      delete e.currentTarget.dataset.failed;
                    }}
                    alt=""
                    draggable="false"
                  />
                ) : (
                  <Street shot={shot} enter={enter} active={active && k === 1} />
                )}
                {!!shot.outside && <i className="raking-light" aria-hidden="true" />}
                {!!shot.outside && <i className="caustic" aria-hidden="true" />}
              </div>
            ),
        )}
      </div>
      {failure && (
        <button
          className="reload-scene"
          onClick={() => {
            setReady(false);
            setFailure(false);
            retry((n) => n + 1);
          }}
        >
          {isArabic ? "إعادة تحميل المشهد" : "Retry scene"}
        </button>
      )}
      {entry && current.room === entry && screen && (
        <div className="exhibition" key={entry.slug}>
          <div className="gallery-emblem" data-panel={entry.panel}>
            <Mark entry={entry} />
          </div>
          {broken === screen.image ? (
            <button
              className="image-retry"
              onClick={() => {
                reload((n) => n + 1);
                setBroken("");
              }}
            >
              {isArabic ? "إعادة تحميل الصورة" : "Retry image"}
            </button>
          ) : (
            <button
              className="jc-picture"
              aria-label={isArabic ? "فتح الصورة" : "Open image"}
              onClick={open}
            >
              <img
                key={screen.image + refresh}
                width={image?.width}
                height={image?.height}
                draggable="false"
                alt={screen.title}
                src={screen.image}
                srcSet={image?.srcSet}
                onError={(e) => {
                  if (e.currentTarget.srcset) e.currentTarget.removeAttribute("srcset");
                  else setBroken(screen.image);
                }}
                sizes={image?.srcSet ? "(orientation: portrait) 92vw, 70vw" : undefined}
                fetchPriority="high"
              />
            </button>
          )}
        </div>
      )}
    </>
  );
}
