import { jeddahSun } from "./sun";

export type Weather = "clear" | "clouds" | "rain" | "heavy-rain" | "storm" | "snow";
export type WeatherState = {
  kind: Weather;
  snow: number;
  wet: number;
  clouds: number;
  rain: number;
  flakes: number;
  storm: number;
  sun: [number, number, number];
  moon: [number, number, number];
  moonPhase: number;
};

const hour = 3600000;
const day = 24 * hour;
const offset = 3 * hour; // Jeddah has a fixed UTC+03:00 offset.
const slot = 3 * hour;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
};
function noise(seed: number) {
  let x = Math.imul(seed | 0, 0x45d9f3b);
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const fronts: Record<Weather, [number, number, number, number]> = {
  clear: [0.08, 0, 0, 0],
  clouds: [0.73, 0, 0, 0],
  rain: [0.82, 0.32, 0, 0],
  "heavy-rain": [0.94, 0.78, 0, 0],
  storm: [1, 1, 0, 1],
  snow: [0.83, 0, 0.62, 0],
};
function winterAt(ms: number) {
  const date = new Date(ms + offset);
  const month = date.getUTCMonth();
  return month === 11 || month <= 1;
}
function frontAt(index: number): Weather {
  const ms = index * slot - offset;
  const month = new Date(ms + offset).getUTCMonth();
  const winter = winterAt(ms);
  const r = noise(index + 73421);
  // Three-hour weather fronts, with calmer summer skies and winter snow.
  // Calendar-based deterministic values retain continuity on refresh.
  if (winter)
    return r < 0.28
      ? "clear"
      : r < 0.52
        ? "clouds"
        : r < 0.78
          ? "snow"
          : r < 0.9
            ? "rain"
            : r < 0.96
              ? "heavy-rain"
              : "storm";
  const hot = month >= 5 && month <= 8;
  if (r < (hot ? 0.72 : 0.55)) return "clear";
  if (r < (hot ? 0.9 : 0.77)) return "clouds";
  if (r < 0.94) return "rain";
  return r < 0.985 ? "heavy-rain" : "storm";
}

function snowCover(ms: number) {
  if (!winterAt(ms)) return 0;
  // Snowpack remains through dry fronts. Day-to-day fluctuations are smooth.
  const localDay = (ms + offset) / day;
  const d = Math.floor(localDay);
  const depth = mix(noise(d + 419), noise(d + 420), smooth(localDay - d));
  return 0.72 + 0.24 * depth;
}
function skyPositions(now: Date, night: boolean) {
  const ms = now.getTime(),
    { sunrise, sunset } = jeddahSun(now);
  // Keep manual day/night useful even when the real local time is opposite.
  const daylight = ms >= sunrise && ms < sunset;
  const t = daylight ? clamp((ms - sunrise) / (sunset - sunrise)) : 0.58;
  const angle = Math.PI * t;
  const sun: WeatherState["sun"] = [Math.cos(angle), 0.12 + 0.7 * Math.sin(angle), -0.48];
  const lunarDays = (ms - Date.UTC(2000, 0, 6, 18, 14)) / day;
  const phase = (((lunarDays / 29.53059) % 1) + 1) % 1;
  const localHour = ((((ms + offset) % day) + day) % day) / hour;
  const nightHour = daylight || !night ? 21 : localHour < 12 ? localHour + 24 : localHour;
  const orbit = clamp((nightHour - 17) / 13) * Math.PI;
  const moon: WeatherState["moon"] = [Math.cos(orbit), 0.18 + 0.47 * Math.sin(orbit), -0.78];
  return { sun, moon, moonPhase: phase };
}

export function weatherAt(now: Date, night: boolean, override?: string): WeatherState {
  const ms = now.getTime();
  const time = (ms + offset) / slot;
  const index = Math.floor(time),
    progress = time - index;
  const transition = smooth(progress / 0.065);
  const current = frontAt(index),
    previous = frontAt(index - 1);
  const kind = transition < 0.5 ? previous : current;
  const a = fronts[previous],
    b = fronts[current];
  const cover = snowCover(ms);
  let wet = 0;
  // Wetness integrates recent rain, then dries over several hours. It is a
  // function of absolute time, so closing the tab never changes the result.
  for (let i = 1; i <= 4; i++) {
    const rain = fronts[frontAt(index - i)][1];
    wet = Math.max(
      wet,
      rain > 0 ? Math.min(1, rain * 1.8) * Math.exp(-(i - 1 + progress) * 0.82) : 0,
    );
  }
  const rain = mix(a[1], b[1], transition);
  wet = Math.max(wet, rain > 0 ? clamp(rain * 1.8) : 0);
  const state: WeatherState = {
    kind: !cover && kind === "snow" ? "clouds" : kind,
    snow: cover,
    wet,
    clouds: mix(a[0], b[0], transition),
    rain,
    flakes: cover ? mix(a[2], b[2], transition) : 0,
    storm: mix(a[3], b[3], transition),
    ...skyPositions(now, night),
  };
  if (override === "summer")
    return { ...state, kind: "clear", snow: 0, wet: 0, clouds: 0.08, rain: 0, flakes: 0, storm: 0 };
  if (override === "winter")
    return {
      ...state,
      kind: "clouds",
      snow: 0.91,
      wet: 0,
      clouds: 0.5,
      rain: 0,
      flakes: 0,
      storm: 0,
    };
  if (override && Object.hasOwn(fronts, override)) {
    const kind = override as Weather;
    const [clouds, rain, flakes, storm] = fronts[kind];
    return {
      ...state,
      kind,
      clouds,
      rain,
      flakes,
      storm,
      snow: kind === "snow" ? 0.93 : cover,
      wet: rain ? Math.min(1, rain * 1.8) : 0,
    };
  }
  return state;
}

// The optional review parameters stay with the document across SPA navigation.
let review: { mode?: string; date?: number } | undefined;
export function weatherNow(night: boolean) {
  if (!review && typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search);
    const date = Date.parse(q.get("weather-at") ?? "");
    review = {
      mode: q.get("weather") ?? undefined,
      date: Number.isFinite(date) ? date : undefined,
    };
  }
  return weatherAt(new Date(review?.date ?? Date.now()), night, review?.mode);
}

// One remote, gentle lightning pulse every 82–145 seconds during a storm.
// The envelope never produces fast repetitive flashes.
export function lightningAt(ms: number, storm: number) {
  if (storm < 0.75) return 0;
  const period = 115000,
    index = Math.floor(ms / period);
  const start = index * period + 7000 + noise(index + 283) * 84000;
  const t = (ms - start) / 1000;
  return t >= 0 && t < 1.1 ? smooth(t / 0.23) * (1 - smooth((t - 0.23) / 0.87)) * storm : 0;
}
