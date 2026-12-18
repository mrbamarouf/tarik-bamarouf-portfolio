import { useEffect, useRef } from "react";
import type { WeatherState } from "./seasonalWeather";
import type { camera } from "./lens3";

type Pose = ReturnType<typeof camera> & { inGallery?: boolean };
type Particle = { x: number; y: number; z: number; phase: number; size: number };
const span = 24;
const wrap = (value: number, center: number) =>
  center + ((((value - center + span / 2) % span) + span) % span) - span / 2;

// One projected world-space precipitation field, shared by every district.
// It is drawn independently of the city GPU so stationary precipitation does
// not force a WebGL scene render. No overlay covers sheltered interiors.
export function CityWeather({ active, night }: { active: boolean; night: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const darkness = useRef(night);
  darkness.current = night;
  useEffect(() => {
    const canvas = canvasRef.current!,
      stage = canvas.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let context: CanvasRenderingContext2D | null = null;
    let frame = 0,
      previous = 0,
      lastPose = "",
      lastWeather = "",
      pose: Pose | undefined;
    let weather: WeatherState | undefined;
    let width = 0,
      height = 0,
      scale = 1;
    let density = 0,
      snowBlend = 0,
      initialized = false;
    const compact = stage.clientWidth < 700;
    const particles: Particle[] = Array.from({ length: compact ? 770 : 1280 }, () => ({
      x: (Math.random() - 0.5) * span,
      z: (Math.random() - 0.5) * span,
      y: Math.random() * 16 - 1,
      phase: Math.random() * Math.PI * 2,
      size: 0.55 + Math.random() * 0.9,
    }));
    function readWeather() {
      const data = stage.dataset.weatherState ?? "";
      if (data !== lastWeather) {
        lastWeather = data;
        weather = data ? JSON.parse(data) : undefined;
      }
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      canvas.hidden = true;
      context?.clearRect(0, 0, width, height);
    }
    const sheltered = () => stage.dataset.sheltered === "true" || stage.hasAttribute("data-finale");
    function draw(time: number) {
      frame = 0;
      if (!active || document.hidden || motion.matches || sheltered()) {
        stop();
        return;
      }
      frame = requestAnimationFrame(draw);
      if (previous && time - previous < 33) return;
      const dt = previous ? Math.min(0.08, (time - previous) / 1000) : 0.033;
      previous = time;
      readWeather();
      const target = weather ? Math.max(weather.rain, weather.flakes) : 0;
      if (!initialized && weather) {
        snowBlend = weather.flakes > weather.rain ? 1 : 0;
        density = target;
        initialized = true;
      }
      const blend = 1 - Math.exp(-dt * 1.15);
      density += (target - density) * blend;
      if (weather && target > 0.001)
        snowBlend += ((weather.flakes >= weather.rain ? 1 : 0) - snowBlend) * blend;
      if (density < 0.005 && target < 0.005) {
        stop();
        return;
      }
      if (stage.dataset.camera !== lastPose) {
        lastPose = stage.dataset.camera ?? "";
        pose = lastPose ? JSON.parse(lastPose) : undefined;
      }
      if (!pose || stage.dataset.renderer !== "webgl") {
        canvas.hidden = true;
        return;
      }
      const w = stage.clientWidth,
        h = stage.clientHeight;
      if (!w || !h) return;
      if (w !== width || h !== height) {
        width = w;
        height = h;
        scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(1200000 / (w * h)));
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        context!.setTransform(scale, 0, 0, scale, 0, 0);
      }
      const ctx = context!;
      ctx.clearRect(0, 0, w, h);
      const { x, z, eye, focal, pitch, yaw } = pose,
        c = Math.cos(yaw),
        s = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch);
      // Position the field above ground even when the stadium camera flies
      // over the bowl. The same field wraps around the camera in all zones.
      const count = Math.ceil(particles.length * Math.min(1, density * 1.28));
      for (let i = 0; i < count; i++) {
        const p = particles[i],
          snow = i / particles.length < snowBlend;
        p.x = wrap(
          p.x + dt * (snow ? 0.22 + Math.sin(time * 0.001 + p.phase) * 0.19 : 0.55 + density * 0.9),
          x,
        );
        p.z = wrap(p.z, z);
        p.y = eye + ((((p.y - eye + 3 + 16) % 16) + 16) % 16) - 3;
        p.y -= dt * (snow ? 0.55 + p.size * 0.27 : 6.5 + density * 4);
        if (p.y < eye - 3) p.y += 16;
        const dx = p.x - x,
          dz = p.z - z,
          up = p.y - eye,
          ahead = dx * s - dz * c,
          depth = ahead * cp + up * sp;
        if (depth < 1.2 || depth > 18) continue;
        const sx = w / 2 + ((dx * c + dz * s) * focal) / depth,
          sy = h / 2 - ((up * cp - ahead * sp) * focal) / depth;
        if (sx < -12 || sx > w + 12 || sy < -24 || sy > h + 24) continue;
        const alpha =
          Math.min(1, (depth - 1.2) / 2) *
          Math.min(1, (18 - depth) / 4) *
          Math.min(1, density * 2.2);
        if (snow) {
          const r = Math.min(3.5, Math.max(1, ((p.size * focal) / depth) * 0.024));
          ctx.fillStyle = `rgba(255,251,244,${alpha * (darkness.current ? 0.83 : 0.76)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const length = Math.min(29, Math.max(5, (focal / depth) * (0.1 + density * 0.09)));
          ctx.strokeStyle = `rgba(211,231,244,${alpha * (0.4 + density * 0.16)})`;
          ctx.lineWidth = Math.min(1.2, 0.55 + (focal / depth) * 0.004);
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + length * (0.1 + density * 0.075), sy + length);
          ctx.stroke();
        }
      }
      canvas.hidden = false;
    }
    function refresh() {
      readWeather();
      if (
        !active ||
        motion.matches ||
        document.hidden ||
        sheltered() ||
        (!density && !(weather?.rain || weather?.flakes))
      ) {
        stop();
        return;
      }
      context ??= canvas.getContext("2d");
      if (context && !frame) frame = requestAnimationFrame(draw);
    }
    const observer = new MutationObserver(refresh);
    observer.observe(stage, {
      attributes: true,
      attributeFilter: ["data-weather-state", "data-sheltered", "data-finale"],
    });
    refresh();
    document.addEventListener("visibilitychange", refresh);
    motion.addEventListener("change", refresh);
    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      motion.removeEventListener("change", refresh);
    };
  }, [active]);
  return <canvas ref={canvasRef} className="city-weather" aria-hidden="true" hidden />;
}
