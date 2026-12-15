import { useEffect, useRef } from "react";

type ScreenNavigator = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};
export function useStage() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const device = navigator as ScreenNavigator;
    // A single unobstructed segment is the camera and its touch surface.
    // Browsers with neither segments nor hinges use the entire viewport.
    const viewport = window.visualViewport;
    const fold = matchMedia("(horizontal-viewport-segments: 2), (vertical-viewport-segments: 2)");
    function fit() {
      const modern = (window as Window & { viewport?: { segments?: DOMRect[] } }).viewport
        ?.segments;
      const segments =
        modern && modern.length > 1
          ? modern
          : (viewport as (VisualViewport & { segments?: DOMRect[] }) | null)?.segments;
      const pane =
        segments && segments.length > 1
          ? [...segments].sort((a, b) => b.width * b.height - a.width * a.height)[0]
          : undefined;
      for (const key of ["left", "top", "width", "height"] as const) {
        if (pane) el.style.setProperty("--pane-" + key, pane[key] + "px");
        else el.style.removeProperty("--pane-" + key);
      }
      el.toggleAttribute("data-segment", !!pane || fold.matches);
    }
    const reduced =
      device.connection?.saveData ||
      (device.deviceMemory ?? 8) <= 4 ||
      (device.hardwareConcurrency || 8) < 5;
    if (reduced) el.dataset.effects = "light";
    // Sample actual frame cadence once a transition has begun. Never drop detail
    // from a project image or its mark, only from decorative compositing.
    let raf = 0,
      last = 0,
      frames = 0,
      late = 0;
    function measure(time: number) {
      if (document.hidden) {
        raf = 0;
        return;
      }
      if (last && time - last > 32) late++;
      last = time;
      if (++frames < 22) raf = requestAnimationFrame(measure);
      else {
        if (late > 8) el.dataset.effects = "light";
        raf = 0;
      }
    }
    function sample() {
      if (!raf && !el.dataset.effects && !document.hidden) {
        last = late = frames = 0;
        raf = requestAnimationFrame(measure);
      }
    }
    function compose() {
      const ratio = el.clientWidth / Math.max(1, el.clientHeight);
      // Preserve photo and sign coordinates by moving the whole optical plane.
      el.style.setProperty("--camera-y", 50 + Math.min(10, Math.max(0, ratio - 1.78) * 10) + "%");
      el.style.setProperty("--room-width", Math.min(94, Math.max(62, 102 / ratio)) + "%");
    }
    const fine = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)",
    );
    const pause = () => {
      el.toggleAttribute("data-paused", document.hidden);
    };
    let paint = 0,
      x = 0,
      y = 0;
    function look(e: PointerEvent) {
      if (
        !fine.matches ||
        document.hidden ||
        el.matches('[data-inside="true"],:has(dialog[open]:not([data-page="work"]))') ||
        e.pointerType !== "mouse" ||
        e.buttons
      )
        return;
      x = 0.5 - e.clientX / innerWidth;
      y = 0.5 - e.clientY / innerHeight;
      if (paint) return;
      paint = requestAnimationFrame(() => {
        paint = 0;
        const plane =
          el.querySelector<HTMLElement>(".city-panel[open]") ??
          el.querySelector<HTMLElement>(".jc-stage");
        if (!plane) return;
        plane.style.setProperty("--look-x", Math.round(x * 12) + "px");
        plane.style.setProperty("--look-y", Math.round(y * 8) + "px");
        plane.style.setProperty("--tilt", Math.round(-x * 9) + "deg");
      });
    }
    pause();
    el.addEventListener("pointermove", look, { passive: true });
    document.addEventListener("visibilitychange", pause);
    fit();
    compose();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(compose) : null;
    ro?.observe(el);
    el.addEventListener("animationstart", sample);
    window.addEventListener("resize", fit);
    viewport?.addEventListener("resize", fit);
    fold.addEventListener?.("change", fit);
    return () => {
      ro?.disconnect();
      el.removeEventListener("pointermove", look);
      document.removeEventListener("visibilitychange", pause);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(paint);
      el.removeEventListener("animationstart", sample);
      window.removeEventListener("resize", fit);
      viewport?.removeEventListener("resize", fit);
      fold.removeEventListener?.("change", fit);
    };
  }, []);
  return ref;
}
