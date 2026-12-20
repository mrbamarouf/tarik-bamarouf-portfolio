import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import signature from "@/assets/signature.webp";
import spatial from "./spatial.json";
import atlas from "./directoryMarks.json";
import { districts, END, START, point, tenants, type Tenant, type Zone } from "./route";
import { mapBranch, morePort } from "./Blocks";
import { panel } from "./kioskPose";
import "./kiosk.css";

const groups = districts
  .map((zone) => ({
    ...zone,
    sites: tenants.filter((t) => t.zone === zone.key),
  }))
  .filter((zone) => zone.sites.length);
const title = (ar: boolean) => (ar ? "دليل المدينة" : "City directory");
const displayHeight = Math.round((panel.pixels * panel.height) / panel.width);

// A survey of the actual centreline, including the optional detour and bowl.
// Rotate to put the harbour below the promenade, then fit the full route.
function surveyMap() {
  const arena = mapBranch("arena"),
    pier = mapBranch("port");
  function locate(s: number, port = false) {
    const { x, z } = (port ? pier : arena)(s, point(s));
    return { x: -z * 0.98 + x * 0.2, y: -x * 0.98 - z * 0.2 };
  }
  function trace(a: number, b: number, port = false) {
    return Array.from({ length: Math.ceil((b - a) / 3) + 1 }, (_, i) =>
      locate(Math.min(b, a + i * 3), port),
    );
  }
  const paths = [trace(START, END), trace(260, 304 + morePort, true)];
  const all = paths.flat(),
    xs = all.map((p) => p.x),
    ys = all.map((p) => p.y);
  const left = Math.min(...xs),
    top = Math.min(...ys);
  const spanX = Math.max(...xs) - left, spanY = Math.max(...ys) - top;
  function fit(p: (typeof all)[number]) {
    return {
      x: 30 + ((p.x - left) * 388) / spanX,
      y: 27 + ((p.y - top) * 69) / spanY,
    };
  }
  const positions = paths.map((line) => line.map(fit));
  const streets = positions.map((line) =>
    line.map(({ x, y }) => x.toFixed(1) + "," + y.toFixed(1)).join(" "),
  );
  const lots = positions[0].flatMap((a, i, line) => {
    if (i % 5 || !line[i + 5]) return [];
    const b = line[i + 5],
      x = b.x - a.x,
      y = b.y - a.y,
      length = Math.hypot(x, y);
    if (length < 4) return [];
    return [-1, 1].map((side) => {
      const size = 6 + ((((i * 17 + side * 2) % 11) + 11) % 11);
      const normal = { x: (-side * y) / length, y: (side * x) / length };
      return [
        [0, 3],
        [1, 3],
        [1, size + 4],
        [0.23, size + 6],
        [0, size + 3],
      ]
        .map(([u, v]) =>
          [a.x + x * u + normal.x * v, a.y + y * u + normal.y * v]
            .map((n) => n.toFixed(1))
            .join(","),
        )
        .join(" ");
    });
  });
  const stops = groups.map((zone) => {
    const site = zone.sites[Math.floor(zone.sites.length / 2)];
    return { ...zone, ...fit(locate(site.at - 8, site.zone === "port")) };
  });
  return { streets, lots, stops, start: positions[0][0] };
}
const chart = surveyMap();
function MapView({
  ar,
  select,
  highlight,
}: {
  ar: boolean;
  select?: (z: Zone) => void;
  highlight?: Zone;
}) {
  const { start } = chart;
  return (
    <div
      className="cd-map"
      onClick={
        select
          ? (event) => {
              // Use the nearest surveyed stop for taps in the extra space around
              // small markers. No later sibling can steal a neighbouring touch.
              if ((event.target as HTMLElement).closest("button")) return;
              const rect = event.currentTarget.getBoundingClientRect();
              const dist = (stop: (typeof chart.stops)[number]) =>
                Math.hypot(
                  event.clientX - rect.left - (rect.width * stop.x) / 448,
                  event.clientY - rect.top - (rect.height * stop.y) / 116,
                );
              const closest = chart.stops.reduce((a, b) => (dist(a) < dist(b) ? a : b));
              if (dist(closest) < 30) select(closest.key);
            }
          : undefined
      }
    >
      <svg viewBox="0 0 448 116" aria-hidden="true">
        <g fill="none" stroke="#b89567" strokeLinejoin="round">
          {chart.streets.map((s) => (
            <g key={"lane" + s} stroke="#bd9461" opacity=".52" fill="none">
              <polyline points={s} transform="translate(0,-23)" strokeWidth=".85" />
              <polyline points={s} transform="translate(0,21)" strokeWidth=".9" />
            </g>
          ))}
          {chart.lots.map((points, i) => (
            <polygon
              key={i}
              points={points}
              fill={i % 4 === 0 ? "#926d48" : "#674e37"}
              opacity={0.55 + (i % 5) * 0.07}
              strokeWidth=".8"
            />
          ))}
          {chart.streets.map((s) => (
            <polyline key={"margin" + s} points={s} strokeWidth="3.8" stroke="#4b3826" />
          ))}
          {chart.streets.map((s) => (
            <polyline key={s} points={s} strokeWidth="1.15" stroke="#ecc78b" />
          ))}
        </g>
        {chart.stops.map(({ x, y, key }) => (
          <g key={key} transform={"translate(" + x + " " + y + ")"}>
            <circle r={highlight === key ? 9 : 5} fill="#10221f" stroke="#caac76" />
            <circle r={highlight === key ? 5 : 2.1} fill="#ffdea0" />
          </g>
        ))}
        <g transform={"translate(" + start.x + " " + start.y + ")"}>
          <path
            fill="#ffdb9a"
            stroke="#151b17"
            d="M0,1 Q-9,-10 -9,-15 a9,9 0 1 1 18,0 Q9,-10 0,1"
          />
          <circle cy="-15" r="3" fill="#1b2522" />
        </g>
      </svg>
      <span className="cd-pin" style={{ left: start.x / 4.48 + "%", top: start.y / 1.16 + "%" }}>
        {ar ? "أنت هنا" : "You are here"}
      </span>
      {select &&
        chart.stops.map(({ x, y, key, ar: label, en }) => (
          <button
            key={key}
            type="button"
            data-map-zone={key}
            aria-label={ar ? label : en}
            title={ar ? label : en}
            style={{
              left: x / 4.48 + "%",
              top: y / 1.16 + "%",
              width:
                "min(44px," +
                Math.min(
                  ...chart.stops
                    .filter((s) => s.key !== key)
                    .map((s) => Math.hypot(s.x - x, s.y - y)),
                ) /
                  4.48 +
                "%)",
            }}
            onClick={() => select(key)}
          />
        ))}
    </div>
  );
}
const Logo = memo(function Logo({ site, src }: { site: Tenant; src: string }) {
  const mark = atlas.marks[site.entry.slug as keyof typeof atlas.marks];
  const [u, v, w, h] = mark.rect,
    ratio = (mark.ratio * mark.uScale) / mark.vScale;
  const mask =
    "url(" +
    src +
    ") " +
    (100 * u) / (1 - w) +
    "% " +
    (100 * (1 - v - h)) / (1 - h) +
    "% / " +
    100 / w +
    "% " +
    100 / h +
    "% no-repeat";
  return (
    <span
      className="cd-mark"
      style={{
        aspectRatio: ratio,
        width: "min(100%, calc(var(--logo-height) * " + ratio + "))",
        mask,
        WebkitMask: mask,
      }}
    />
  );
});

// Coalesce with the browser mask request. A broken image must not leave
// twenty-three accessible buttons with invisible identities.
function useMask(src: string, visible:boolean) {
  const [url, setUrl] = useState(src);
  useEffect(() => {
    if(!visible)return;
    const probe = new Image();
    const fallback = () => setUrl((spatial.alternates as Record<string,string>)[src]);
    const timeout = window.setTimeout(fallback, 3600);
    probe.onload = () => clearTimeout(timeout);
    probe.onerror = () => { clearTimeout(timeout); fallback() };
    probe.src = src;
    return () => {
      clearTimeout(timeout);
      probe.onload = probe.onerror = null;
    };
  }, [src,visible]);
  return url;
}

function Face({ ar, choose, busy }: { ar: boolean; choose?: (t: Tenant) => void; busy?: boolean }) {
  const rows = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(Boolean(choose));
  useLayoutEffect(() => {
    // A hidden physical panel exists from mount. Do not start a probe
    // for a CSS mask until the panel actually enters the scene.
    const panel = rows.current?.closest<HTMLElement>(".cd-panel");
    if (visible || !panel) return;
    const reveal = () => { if(!panel.hidden) setVisible(true) };
    const observer = new MutationObserver(reveal);
    observer.observe(panel, {attributes:true,attributeFilter:["hidden"]});
    reveal();
    return () => observer.disconnect();
  }, [visible]);
  const market = useMask(spatial.coverage.market, visible);
  const skyline = useMask(spatial.coverage.skyline, visible);
  const [highlight, select] = useState<Zone>();
  function focus(zone: Zone) {
    select(zone);
    const row = rows.current?.querySelector<HTMLElement>('[data-zone="' + zone + '"]');
    row?.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    row?.querySelector("button")?.focus({ preventScroll: true });
  }
  return (
    <div className="cd-face" dir="ltr" lang={ar ? "ar" : "en"}>
      <header>
        <img src={signature} alt="Tarik Bamarouf" draggable="false" />
        <small>CITY 27</small>
        <h2 id={choose ? "cd-title" : undefined} dir={ar ? "rtl" : "ltr"}>
          {ar ? "دليل المدينة" : "City Directory"}
        </h2>
        <div className="cd-line">{ar ? "CITY DIRECTORY" : "دليل المدينة"}</div>
        <strong>{ar ? "اختر وجهتك" : "Choose your destination"}</strong>
      </header>
      <MapView ar={ar} select={choose ? focus : undefined} highlight={highlight} />
      <div ref={rows} className="cd-rows">
        {groups.map((g) => (
          <div
            key={g.key}
            data-zone={g.key}
            className="cd-row"
            data-highlight={highlight === g.key}
            role={choose ? "group" : undefined}
            aria-label={ar ? g.ar : g.en}
          >
            <span dir={ar ? "rtl" : "ltr"}>
              {ar ? (g.key === "industrial" ? "المدينة الصناعية" : g.ar) : g.en}
            </span>
            <div className="cd-logos" style={{ "--entries": g.sites.length } as CSSProperties}>
              {g.sites.map((site) =>
                choose ? (
                  <button
                    key={site.entry.slug}
                    data-project={site.entry.slug}
                    aria-label={site.entry.name}
                    title={site.entry.name}
                    aria-disabled={busy}
                    onClick={() => choose(site)}
                    onFocus={() => select(site.zone)}
                  >
                    <Logo site={site} src={["al-balad","waterfront","events"].includes(g.key) ? market : skyline} />
                  </button>
                ) : (
                  <span key={site.entry.slug}>
                    <Logo site={site} src={["al-balad","waterfront","events"].includes(g.key) ? market : skyline} />
                  </span>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

type Props = {
  ar: boolean;
  display: RefObject<HTMLDivElement | null>;
  dragged: (detail: number) => boolean;
  travel: (site: Tenant) => void;
  stopped: boolean;
  step: (forward: boolean) => void;
};
export function CityDirectory({ ar, display, dragged, travel, stopped, step }: Props) {
  const [open, set] = useState(false),
    [going, go] = useState<Tenant>(),
    [arrived, acknowledge] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, [open]);
  function close() {
    acknowledge(false);
    go(undefined);
    set(false);
  }
  useLayoutEffect(() => {
    const stage = display.current?.parentElement;
    if (!going || !stage) return;
    let timer = 0;
    const painted = () => {
      if (timer || Math.abs(Number(stage.dataset.distance) - (going.at - 8)) > 0.12) return;
      const target = stage.querySelector<HTMLElement>(
        '[data-door="' + going.entry.slug + '"]:not([hidden])',
      );
      if (!target || target.offsetWidth < 1) return;
      acknowledge(true);
      timer = window.setTimeout(
        () => {
          close();
          stage.closest<HTMLElement>(".walk")?.focus({ preventScroll: true });
        },
        matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230,
      );
    };
    const observer = new MutationObserver(painted);
    observer.observe(stage, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ["data-distance", "style", "hidden"],
    });
    const safety = window.setTimeout(close, 4500);
    painted();
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(safety);
    };
  }, [going, display]);
  return (
    <>
      <div
        hidden
        className="cd-panel"
        ref={display}
        style={{ width: panel.pixels, height: displayHeight }}
      >
        <div aria-hidden="true">
          <Face ar={ar} />
        </div>
        <div className="cd-inscription" aria-hidden="true">
          <img src={signature} alt="" />
          CITY 27
        </div>
        <button
          className="cd-open"
          aria-label={title(ar)}
          onClick={(e) => {
            if (!dragged(e.detail)) set(true);
          }}
        />
      </div>
      {stopped && (
        <div className="house-rail cd-stop" data-focused="true" dir={ar ? "rtl" : "ltr"}>
          <div className="house-room-navigation" aria-live="polite">
            <button
              data-walk-previous=""
              aria-label={ar ? "رجوع" : "Walk back"}
              onClick={() => step(false)}
            >
              <ChevronDown />
            </button>
            <button className="house-read" data-enter="city-directory" onClick={() => set(true)}>
              {title(ar)}
            </button>
            <button
              data-walk-next=""
              aria-label={ar ? "متابعة" : "Walk forward"}
              onClick={() => step(true)}
            >
              <ChevronUp />
            </button>
          </div>
        </div>
      )}
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            className="cd-modal"
            lang={ar ? "ar" : "en"}
            aria-labelledby="cd-title"
            data-arrived={arrived}
            aria-busy={!!going}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onWheel={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <div className="cd-brass">
              <button className="cd-close" aria-label={ar ? "إغلاق" : "Close"} onClick={close}>
                <X size={21} />
              </button>
              <Face
                ar={ar}
                choose={(site) => {
                  if (!going) {
                    go(site);
                    travel(site);
                  }
                }}
                busy={!!going}
              />
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
