import { signSrc } from "./plots";
import { useEffect, useRef, useState } from "react";
import type { Entry } from "./collection";

// The crop rectangles belong to the approved originals in collection.ts.
// Draw once, retaining color and transparency even on very wide fascias.
export function Mark({ entry }: { entry: Entry }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const canvas = ref.current!;
    const image = new Image();
    let small = !!canvas.closest(".harbor,.quick-list");
    const fallback = () => {
      if (!small) return setFailed(true);
      small = false;
      image.src = entry.logo;
    };
    image.onerror = fallback;
    image.onload = () => {
      setFailed(false);
      const [x, y, w, h] = small ? [0, 0, 1, 1] : entry.crop;
      const dx = w <= 1 ? image.naturalWidth : 1,
        dy = h <= 1 ? image.naturalHeight : 1;
      // Only the single featured sign needs a large backing store on wide displays.
      const limit = canvas.closest(".quick-list") ? 180 : canvas.closest(".reel-sign") ? 960 : 640;
      const scale = Math.min(1, limit / Math.max(w * dx, h * dy));
      canvas.width = Math.round(w * dx * scale);
      canvas.height = Math.round(h * dy * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return fallback();
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, x * dx, y * dy, w * dx, h * dy, 0, 0, canvas.width, canvas.height);
      if (entry.slug === "couture-experience") {
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const rgba = pixels.data;
        for (let i = 0; i < rgba.length; i += 4) {
          const t = Math.max(0, Math.min(1, (rgba[i] - 28) / 104));
          const a = t * t * (3 - 2 * t);
          rgba[i + 3] = 255 * a;
          if (a > 0 && a < 1) for (let j = 0; j < 3; j++) rgba[i + j] /= Math.max(0.58, a);
        }
        ctx.putImageData(pixels, 0, 0);
      }
    };
    const load = () => {
      image.src = small ? signSrc(entry.slug) : entry.logo;
    };
    let observer: IntersectionObserver | undefined;
    if (canvas.closest(".city-list,.quick-list") && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([record]) => {
          if (!record.isIntersecting) return;
          observer?.disconnect();
          load();
        },
        { rootMargin: "260px" },
      );
      observer.observe(canvas);
    } else load();
    return () => {
      observer?.disconnect();
      image.onload = image.onerror = null;
    };
  }, [entry]);
  return (
    <>
      <canvas hidden={failed} className="brand-art" ref={ref} aria-hidden="true" />
      <span className="fallback-name" dir="auto" hidden={!failed}>
        {entry.name}
      </span>
    </>
  );
}
