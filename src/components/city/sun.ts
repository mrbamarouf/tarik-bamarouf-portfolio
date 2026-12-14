export type LightMode = "auto" | "day" | "night";

const clock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const radians = Math.PI / 180;

// NOAA solar equations evaluated again at each event, including atmospheric
// refraction and the solar disc. All returned instants are UTC milliseconds.
export function jeddahSun(date: Date) {
  const parts = clock.formatToParts(date);
  function part(type: string) {
    return Number(parts.find((p) => p.type === type)?.value);
  }
  const midnight = Date.UTC(part("year"), part("month") - 1, part("day"));
  const latitude = 21.5433 * radians;
  const longitude = 39.1728;
  function event(sign: number) {
    let minute = 720 - 4 * longitude + sign * 360;
    for (let i = 0; i < 3; i++) {
      const t = (midnight / 86400000 + minute / 1440 - 10957.5) / 36525;
      const mean = (280.46646 + t * (36000.76983 + t * 0.0003032)) * radians;
      const anomaly = (357.52911 + t * (35999.05029 - t * 0.0001537)) * radians;
      const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
      const omega = (125.04 - 1934.136 * t) * radians;
      const correction =
        (1.914602 - 0.004817 * t) * Math.sin(anomaly) +
        0.019993 * Math.sin(2 * anomaly) +
        0.000289 * Math.sin(3 * anomaly);
      const lambda = mean + (correction - 0.00569 - 0.00478 * Math.sin(omega)) * radians;
      const tilt = (23.439291 - 0.0130042 * t + 0.00256 * Math.cos(omega)) * radians;
      const declination = Math.asin(Math.sin(tilt) * Math.sin(lambda));
      const y = Math.tan(tilt / 2) ** 2;
      const equation =
        (4 / radians) *
        (y * Math.sin(2 * mean) -
          2 * e * Math.sin(anomaly) +
          4 * e * y * Math.sin(anomaly) * Math.cos(2 * mean) -
          0.5 * y * y * Math.sin(4 * mean) -
          1.25 * e * e * Math.sin(2 * anomaly));
      const angle = Math.acos(
        Math.cos(90.833 * radians) / (Math.cos(latitude) * Math.cos(declination)) -
          Math.tan(latitude) * Math.tan(declination),
      );
      minute = 720 - 4 * longitude - equation + (sign * 4 * angle) / radians;
    }
    return midnight + Math.round(minute * 60000);
  }
  return { sunrise: event(-1), sunset: event(1) };
}

export function isNight(now: Date) {
  const { sunrise, sunset } = jeddahSun(now);
  return now.getTime() < sunrise || now.getTime() >= sunset;
}

const lightKey = "tarik-2027-light";
export function initialMode(): LightMode {
  try {
    const choice = window.localStorage.getItem(lightKey);
    if (choice === "night" || choice === "day") return choice;
  } catch {
    /* Private browsing can disable storage. */
  }
  return "auto";
}
export function saveMode(mode: LightMode) {
  try {
    window.localStorage.setItem(lightKey, mode);
  } catch {
    /* The current view still works. */
  }
}
export function nightFor(mode: LightMode) {
  return mode === "auto" ? isNight(new Date()) : mode === "night";
}
