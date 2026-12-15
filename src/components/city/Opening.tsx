import { useLayoutEffect, useRef } from "react";
import { Identity } from "./Identity";
import { construction } from "./skyline";
import "./opening.css";

export function Opening({ dark, finish }: { dark: boolean; finish: () => void }) {
  const panel = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const root = panel.current!,
      canvas = film.current!;
    root.showModal();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const portrait = matchMedia("(max-aspect-ratio: 4/5)");
    let closed = false,
      raf = 0,
      started = 0,
      prev = -Infinity,
      run = 0;
    const end = () => {
      if (closed) return;
      closed = true;
      finish();
    };
    const deadline = window.setTimeout(end, reduced.matches ? 650 : 11200);
    let slow = 0;
    function compose() {
      const version = ++run;
      if (reduced.matches) {
        root.dataset.stage = "6";
        root.dataset.brief = "";
        return;
      }
      const tall = portrait.matches;
      const photo = new Image();
      photo.src = "/opening/" + (tall ? "vertical" : "wide") + (dark ? "-night" : "-day") + ".webp";
      clearTimeout(slow);
      slow = window.setTimeout(end, 1850);
      photo
        .decode()
        .then(() => {
          if (closed || run !== version) return;
          clearTimeout(slow);
          canvas.width = Math.min(photo.naturalWidth, tall ? 810 : 1440);
          canvas.height = Math.round((canvas.width * photo.naturalHeight) / photo.naturalWidth);
          const ctx = canvas.getContext("2d", { alpha: false });
          if (!ctx) return end();
          const draw = construction(ctx, photo, tall, dark);
          const animate = (time: number) => {
            if (closed || run !== version) return;
            if (!started) started = time;
            const t = (time - started) / 1000;
            if (t >= 9.25) return end();
            if (time - prev >= 15) {
              const step = t < 1.2 ? 1 : t < 2.8 ? 2 : t < 4.2 ? 3 : t < 6.25 ? 4 : t < 7 ? 5 : 6;
              if (root.dataset.stage !== String(step)) root.dataset.stage = String(step);
              draw(t);
              if (t > 8.35) root.dataset.leave = "";
              prev = time;
            }
            raf = requestAnimationFrame(animate);
          };
          animate(performance.now());
        })
        .catch(() => {
          if (version === run) end();
        });
    }
    compose();
    portrait.addEventListener("change", compose);
    reduced.addEventListener("change", end);
    window.addEventListener("pagehide", end);
    return () => {
      closed = true;
      window.removeEventListener("pagehide", end);
      reduced.removeEventListener("change", end);
      portrait.removeEventListener("change", compose);
      clearTimeout(deadline);
      clearTimeout(slow);
      cancelAnimationFrame(raf);
      root.close();
    };
  }, [dark, finish]);
  return (
    <dialog
      ref={panel}
      className="opening"
      lang="en"
      dir="ltr"
      aria-label="Jeddah"
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      <canvas ref={film} aria-hidden="true" />
      <div className="seal">
        <Identity />
        <span>BORN IN JEDDAH.</span>
      </div>
      <button type="button" onClick={finish}>
        Skip <span aria-hidden="true">→</span>
      </button>
    </dialog>
  );
}
