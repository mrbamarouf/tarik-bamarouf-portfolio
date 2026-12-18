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
const fadeTime=12*60000;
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
type RainPeriod = {start:number;end:number;kind:"rain"|"heavy-rain"|"storm"};
// Three daily weather windows are seeded by the Jeddah calendar date. Start
// times and duration vary around morning, afternoon and evening. Periods
// spanning midnight still belong to the day on which they started.
function dailyRain(d:number):RainPeriod[] {
  const starts=[7.8,15.7,21.5];
  const stormWindow=Math.floor(noise(d+1491)*starts.length);
  return starts.map((base,i)=>{
    const seed=d*13+i*17;
    const start=(d*24+base+noise(seed+153)*1.85)*hour-offset;
    const duration=(1.15+noise(seed+294)*1.55)*hour;
    const kind=i===stormWindow?"storm":noise(seed+421)>.69?"heavy-rain":"rain";
    return {start,end:start+duration,kind};
  });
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
  const localDay=Math.floor((ms+offset)/day);
  // Include yesterday for midnight-crossing events and their drying surfaces.
  const windows=[...dailyRain(localDay-1),...dailyRain(localDay)];
  const cover=snowCover(ms);
  const cloudTime=(ms+offset)/(6*hour),cloudIndex=Math.floor(cloudTime);
  const clearClouds=.08+.48*mix(noise(cloudIndex+25),noise(cloudIndex+26),smooth(cloudTime-cloudIndex));
  let clouds=cover?.72:clearClouds, rain=0, storm=0, wet=0;
  let flakes=cover?.62:0;
  let kind:Weather=cover?"snow":clearClouds>.42?"clouds":"clear";
  for(const period of windows){
    const front=fronts[period.kind];
    if(ms>=period.start&&ms<period.end){
      const envelope=smooth((ms-period.start)/fadeTime)*smooth((period.end-ms)/fadeTime);
      kind=period.kind;
      // During the soft boundary precipitation changes smoothly, rather than
      // abruptly swapping the shared materials and sky lighting.
      rain=front[1]*envelope;
      storm=front[3]*envelope;
      clouds=mix(clouds,front[0],envelope);
      flakes=cover?.62*(1-envelope):0;
      wet=Math.max(wet,clamp(front[1]*1.8)*smooth((ms-period.start)/fadeTime));
    } else if(ms>=period.end) {
      wet=Math.max(wet,Math.min(1,front[1]*1.8)*Math.exp(-(ms-period.end)/(2.7*hour)));
    }
  }
  wet=Math.max(wet,clamp(rain*1.8));
  const state: WeatherState={kind,snow:cover,wet,clouds,rain,flakes,storm,...skyPositions(now,night)};
  if (override === "summer")
    return { ...state, kind: "clear", snow: 0, wet: 0, clouds: 0.08, rain: 0, flakes: 0, storm: 0 };
  if (override === "winter")
    return {
      ...state,
      kind: "snow",
      snow: 0.91,
      wet: 0,
      clouds: 0.72,
      rain: 0,
      flakes: 0.62,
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

// One remote, gentle lightning pulse approximately every 15–20 seconds.
// The envelope never produces fast repetitive flashes.
export function lightningAt(ms: number, storm: number) {
  if (storm < 0.75) return 0;
  const period = 17500,
    index = Math.floor(ms / period);
  const start = index * period + 2000 + noise(index + 283) * 2400;
  const t = (ms - start) / 1000;
  return t >= 0 && t < 1.1 ? smooth(t / 0.23) * (1 - smooth((t - 0.23) / 0.87)) * storm : 0;
}
