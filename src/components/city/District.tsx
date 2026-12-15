import burger from "@/assets/projects/circle-section/03-flavor-header-960.webp";
import menu from "@/assets/projects/circle-section/04-menu-experience-960.webp";
import { camera, phoneFrame, tabletFrame, fascia, signPosition, sites } from "./plots";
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
function preferredSource(id: string) {
  return source(id.startsWith("sea-") ? id.replace("sea-", camera() + "-") : id);
}
const positions = entrances.map((item) => signPosition(item.slug as keyof typeof sites));

function Street({
  shot,
  enter,
  active,
}: {
  active: boolean;
  shot: Frame;
  enter: (slug: string) => void;
}) {
  const stops = shot.outside ? [entrances[shot.outside - 1]] : entrances;
  const { language } = useLanguage();
  return (
    <div className={shot.outside ? "avenue" : "harbor"}>
      <picture>
        {!shot.outside && (
          <>
            <source media={phoneFrame} srcSet={source(shot.id.replace("sea-", "coast-"))} />
            <source media={tabletFrame} srcSet={source(shot.id.replace("sea-", "bay-"))} />
          </>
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
        const [x, y, w, door] = fascia[item.order];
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
              (shot.outside
                ? {
                    "--x": x + "%",
                    "--y": y + "%",
                    "--w": w + "%",
                    "--entry-gap": door - y + "cqh",
                    "--door": ((door - y) / w) * (674 / 1161) * 100 + "%",
                  }
                : positions[item.order]) as CSSProperties
            }
          >
            {shot.outside ? (
              <>
                <Mark entry={item} />
                <span className="threshold" />
                {item.slug === "circle-section" && (
                  <span className="menu-board" aria-hidden="true">
                    <img src={burger} draggable={false} alt="" />
                    <img src={menu} draggable={false} alt="" />
                  </span>
                )}
              </>
            ) : (
              <span className="shop-ink">
                <Mark entry={item} />
              </span>
            )}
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
            timer = window.setTimeout(resolve, 550);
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
