import { useEffect, useRef } from "react";
import { seasonalWeather, type Weather } from "./seasonalWeather";
import type { camera } from "./lens3";

type Pose = ReturnType<typeof camera> & { inGallery?: boolean };
type Particle = { x: number; y: number; z: number; phase: number; size: number };
const span = 24;
const wrap = (value: number, center: number) =>
  center + ((((value - center + span / 2) % span) + span) % span) - span / 2;

// Project moving world-space precipitation using the last painted camera.
// A separate small canvas keeps the idle WebGL city asleep and avoids adding
// transparent geometry to the reflection and shadow passes.
export function CityWeather({ active, night }: { active: boolean; night: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current!;
    const stage = canvas.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let mode: Weather = "clear";
    let context: CanvasRenderingContext2D | null = null;
    let frame = 0,
      previous = 0,
      lastPose = "",
      pose: Pose | undefined;
    let particles: Particle[] = [];
    let width = 0,
      height = 0,
      scale = 1;
    const override = new URLSearchParams(location.search).get("weather");
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      canvas.hidden = true;
      if (context) context.clearRect(0, 0, width, height);
    }
    function draw(time: number) {
      frame = requestAnimationFrame(draw);
      if (previous && time - previous < 33) return;
      const elapsed = previous ? Math.min(0.08, (time - previous) / 1000) : 0;
      previous = time;
      if (stage.dataset.camera !== lastPose) {
        lastPose = stage.dataset.camera ?? "";
        pose = lastPose ? (JSON.parse(lastPose) as Pose) : undefined;
      }
      if (
        !pose ||
        pose.inGallery ||
        stage.hasAttribute("data-finale") ||
        stage.dataset.renderer !== "webgl"
      ) {
        canvas.hidden = true;
        return;
      }
      const w = stage.clientWidth,
        h = stage.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        // Keep the precipitation compositing surface below roughly 1.2 MP.
        scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(1200000 / (w * h)));
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        context!.setTransform(scale, 0, 0, scale, 0, 0);
      }
      const ctx = context!;
      ctx.clearRect(0, 0, w, h);
      const snow = mode === "snow";
      const { x, z, eye, focal, pitch, yaw } = pose;
      const c = Math.cos(yaw),
        s = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch);
      for (const p of particles) {
        p.x = wrap(
          p.x + elapsed * (snow ? 0.22 + Math.sin(time * 0.001 + p.phase) * 0.19 : 0.62),
          x,
        );
        p.z = wrap(p.z, z);
        p.y -= elapsed * (snow ? 0.55 + p.size * 0.27 : 7.2);
        if (p.y < eye - 3) p.y += 16;
        const dx = p.x - x,
          dz = p.z - z,
          up = p.y - eye;
        const ahead = dx * s - dz * c,
          depth = ahead * cp + up * sp;
        if (depth < 1.2 || depth > 19) continue;
        const sx = w / 2 + ((dx * c + dz * s) * focal) / depth;
        const sy = h / 2 - ((up * cp - ahead * sp) * focal) / depth;
        if (sx < -12 || sx > w + 12 || sy < -24 || sy > h + 24) continue;
        const alpha = Math.min(1, (depth - 1.2) / 2) * Math.min(1, (19 - depth) / 4);
        if (snow) {
          const radius = Math.min(3.5, Math.max(1.1, ((p.size * focal) / depth) * 0.024));
          ctx.fillStyle = `rgba(255,251,244,${alpha * (night ? 0.83 : 0.76)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const length = Math.min(23, Math.max(5, (focal / depth) * 0.12));
          ctx.strokeStyle = `rgba(211,231,244,${alpha * 0.53})`;
          ctx.lineWidth = Math.min(1.1, 0.55 + (focal / depth) * 0.004);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + length * 0.09, sy + length);
          ctx.stroke();
        }
      }
      canvas.hidden = false;
    }
    function refresh() {
      const next =
        override === "snow" || override === "rain" || override === "clear"
          ? override
          : seasonalWeather(new Date(), night);
      if (!active || motion.matches || document.hidden || next === "clear") {
        stop();
        mode = "clear";
        canvas.dataset.weather = "clear";
        return;
      }
      if (next !== mode) {
        stop();
        mode = next;
        canvas.dataset.weather = mode;
        const compact = stage.clientWidth < 700;
        const count = mode === "snow" ? (compact ? 680 : 1150) : compact ? 450 : 780;
        particles = Array.from({ length: count }, () => ({
          x: (Math.random() - 0.5) * span,
          z: (Math.random() - 0.5) * span,
          y: Math.random() * 16 - 1,
          phase: Math.random() * Math.PI * 2,
          size: 0.55 + Math.random() * 0.9,
        }));
      }
      context ??= canvas.getContext("2d");
      if (context && !frame) frame = requestAnimationFrame(draw);
    }
    refresh();
    const interval = window.setInterval(refresh, 5000);
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener("change", refresh);
    return () => {
      stop();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      motion.removeEventListener("change", refresh);
    };
  }, [active, night]);
  return <canvas ref={canvasRef} className="city-weather" aria-hidden="true" hidden />;
}
