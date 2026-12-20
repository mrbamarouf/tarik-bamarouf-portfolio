import { artwork } from "./exposures5";
import { useEffect, useRef, useState } from "react";
import { startTide } from "./tide";
import "./environment.css";

type Place = "bay" | "coast" | "sea" | "terrace" | "pavilion" | "atelier" | "showroom";
const wind = "(prefers-reduced-motion: reduce)";

// Only draw the animated regions of the photograph. Coordinates are in the
// source plane, so ripples and the yacht don't drift when the viewport changes.
function startMotion(
  canvas: HTMLCanvasElement,
  source: HTMLImageElement,
  place: Place,
  clock: { current: number },
  restart: () => void,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const light = !!canvas.closest('[data-effects="light"]');
  const wide = place === "sea",
    tall = place === "coast",
    square = place === "bay";
  const w = (canvas.width = Math.min(source.naturalWidth, light ? 900 : 1680));
  const h = (canvas.height = Math.round((w * source.naturalHeight) / source.naturalWidth));
  const waves = wide
    ? [
        [0.25, 1],
        [0.48, 0.91],
        [0.83, 0.89],
        [0.94, 0.84],
        [1, 0.84],
        [1, 1],
      ]
    : tall
      ? [
          [0.09, 1],
          [0.32, 0.92],
          [0.8, 0.889],
          [1, 0.86],
          [1, 1],
        ]
      : square
        ? [
            [0.16, 1],
            [0.3, 0.93],
            [0.84, 0.82],
            [0.85, 0.31],
            [1, 0.31],
            [1, 1],
          ]
        : place === "pavilion"
          ? [
              [0.34, 0.66],
              [1, 0.66],
              [1, 0.76],
              [0.34, 0.76],
            ]
          : place === "terrace"
            ? [
                [0, 0.58],
                [1, 0.58],
                [1, 0.694],
                [0, 0.694],
              ]
            : [];
  const ymin = Math.floor(Math.min(...waves.map((a) => a[1])) * h);
  const ymax = Math.ceil(Math.max(...waves.map((a) => a[1])) * h);
  const xmin = Math.floor(Math.min(...waves.map((a) => a[0])) * w);
  const mask = new Path2D();
  waves.forEach(([x, y]) => mask.lineTo(x * w, y * h));
  mask.closePath();
  const foliage = wide
    ? [
        [0.056, 0.59, 0.108, 0.68],
        [0.368, 0.743, 0.409, 0.81],
        [0.887, 0.7, 0.92, 0.79],
      ]
    : tall
      ? [
          [0, 0.69, 0.075, 0.748],
          [0.298, 0.76, 0.388, 0.81],
          [0.58, 0.767, 0.67, 0.81],
        ]
      : square
        ? [
            [0.11, 0.655, 0.182, 0.71],
            [0.366, 0.735, 0.415, 0.796],
            [0.795, 0.677, 0.838, 0.75],
          ]
        : place === "pavilion"
          ? [
              [0.118, 0, 0.22, 0.268],
              [0.236, 0, 0.321, 0.285],
              [0.123, 0.33, 0.22, 0.64],
            ]
          : place === "atelier"
            ? [[0.47, 0.016, 0.769, 0.59]]
            : place === "showroom"
              ? [[0, 0.025, 0.136, 0.51]]
              : [];
  const parts = foliage.map(([l, t, r, b]) => ({
    x: l * w,
    y: t * h,
    width: (r - l) * w,
    height: (b - t) * h,
  }));
  const boat = new Path2D();
  const [bx, by, bw, bh] = tall
    ? [0.78, 0.91, 0.15, 0.03]
    : square
      ? [0.78, 0.875, 0.12, 0.046]
      : [0.86, 0.88, 0.08, 0.067];
  boat.rect(bx * w, by * h, bw * w, bh * h);
  const sx = source.naturalWidth / w,
    sy = source.naturalHeight / h;
  const tide =
    !light && (wide || tall || square) ? startTide(canvas, source, waves, restart) : undefined;
  const stripe = light ? 5 : 3;
  let time = clock.current,
    prev = 0,
    handle = 0;
  function draw(now: number) {
    if (!ctx || !source.naturalWidth) return;
    handle = requestAnimationFrame(draw);
    if (now - prev < (light ? 65 : 39)) return;
    time += Math.min(80, now - prev) / 1000;
    prev = now;
    clock.current = time;
    ctx.clearRect(0, 0, w, h);
    if (waves.length && !tide?.draw(time)) {
      ctx.save();
      ctx.clip(mask);
      for (let y = ymin; y < ymax; y += stripe) {
        const depth = (y - ymin) / (ymax - ymin);
        const dx =
          (Math.sin(y * 0.315 + time * 1.82) + Math.sin(y * 0.109 - time * 1.26)) *
          (0.45 + depth * 1.15);
        const dy = Math.sin(y * 0.28 + time * 1.47) * (0.45 + depth * 0.57);
        ctx.drawImage(
          source,
          (xmin + dx) * sx,
          (y + dy) * sy,
          (w - xmin) * sx,
          sy * stripe,
          xmin,
          y,
          w - xmin,
          stripe,
        );
      }
      ctx.restore();
    }
    for (const { x, y, width, height } of parts) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x + width * 0.5, y + height * 0.5, width * 0.5, height * 0.5, 0, 0, Math.PI * 2);
      ctx.clip();
      for (let row = 0; row < height; row += 7) {
        const k = row / height;
        const bend =
          Math.sin(k * Math.PI) *
          (Math.sin(time * 1.38 + x * 0.002 + k) + 0.29 * Math.sin(time * 3.07 + k * 3)) *
          Math.min(2.2, width * 0.018);
        ctx.drawImage(
          source,
          x * sx,
          (y + row) * sy,
          width * sx,
          7 * sy,
          x + bend,
          y + row,
          width,
          7.12,
        );
      }
      ctx.restore();
    }
    if (wide || tall || square) {
      ctx.save();
      ctx.clip(boat);
      const bob = Math.sin(time * 1.56) * h * 0.0016;
      ctx.translate(bx * w, by * h + bob);
      ctx.rotate(0.005 * Math.sin(time * 1.14));
      ctx.drawImage(source, -w * bx, -h * by, w, h);
      ctx.restore();
    }
  }
  handle = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(handle);
    tide?.dispose();
  };
}

export function Atmosphere({ place, active }: { place: Place | "harbor"; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const clock = useRef(0);
  useEffect(() => {
    if (!active) return;
    const canvas = ref.current!;
    const root = canvas.parentElement!;
    const src = root.querySelector<HTMLImageElement>("img")!;
    const reduced = matchMedia(wind);
    let stop: (() => void) | undefined;
    const restart = () => {
      stop?.();
      stop = undefined;
      if (document.hidden || reduced.matches || !src.naturalWidth) return;
      const field =
        place === "harbor"
          ? src.naturalWidth === src.naturalHeight
            ? "bay"
            : src.naturalWidth < src.naturalHeight
              ? "coast"
              : "sea"
          : place;
      stop = startMotion(canvas, src, field, clock, restart);
    };
    const stage = root.closest(".jc");
    const quality = new MutationObserver(restart);
    if (stage) quality.observe(stage, { attributes: true, attributeFilter: ["data-effects"] });
    src.addEventListener("load", restart);
    document.addEventListener("visibilitychange", restart);
    reduced.addEventListener("change", restart);
    restart();
    return () => {
      stop?.();
      quality.disconnect();
      src.removeEventListener("load", restart);
      document.removeEventListener("visibilitychange", restart);
      reduced.removeEventListener("change", restart);
      canvas.width = canvas.height = 1;
    };
  }, [active, place]);
  return (
    <>
      <canvas className="breeze" ref={ref} aria-hidden="true" />
      <i className="haze" aria-hidden="true" />
    </>
  );
}

const places: Record<string, Place> = {
  work: "pavilion",
  about: "atelier",
  services: "showroom",
  process: "terrace",
  contact: "pavilion",
  credentials: "showroom",
};
export function Environment({
  page,
  night,
  room,
}: {
  page: string;
  night: boolean;
  room?: string;
}) {
  const place = places[page] ?? "pavilion";
  const url =
    room === undefined
      ? "/studio/" + place + (night ? "-night" : "-day") + ".webp"
      : artwork(room)[night ? "night" : "day"];
  const [scene, set] = useState({ current: url, last: "" });
  const currentUrl = scene.current;
  useEffect(() => {
    if (currentUrl === url) return;
    let cancelled = false;
    const photo = new Image();
    photo.src = url;
    photo
      .decode()
      .then(() => {
        if (!cancelled) set({ current: url, last: currentUrl });
      })
      .catch(() => {
        /* Retain the last valid exposure. */
      });
    return () => {
      cancelled = true;
    };
  }, [currentUrl, url]);
  useEffect(() => {
    if (!scene.last) return;
    const timer = setTimeout(() => set((s) => ({ ...s, last: "" })), 950);
    return () => clearTimeout(timer);
  }, [scene.last]);
  return (
    <div className="scenery" aria-hidden="true" data-place={room === undefined ? place : "room"}>
      {[scene.last, scene.current].map(
        (file, i) =>
          file && (
            <div className="take" key={file}>
              <img
                src={file}
                alt=""
                onError={(e) => {
                  e.currentTarget.style.visibility = "hidden";
                }}
              />
              {room === undefined && <Atmosphere place={place} active={i === 1} />}
            </div>
          ),
      )}
      <i className="caustic" />
    </div>
  );
}
