import { isNight } from "./sun";

export type Weather = "clear" | "snow" | "rain";

const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Riyadh",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  hourCycle: "h23",
});

// Festive snow is an annual visual effect. Rain is an occasional simulated
// winter shower, consistent for visitors on the same Jeddah calendar day.
export function seasonalWeather(now: Date, night: boolean): Weather {
  const parts = calendar.formatToParts(now);
  const number = (key: string) => Number(parts.find((part) => part.type === key)?.value);
  const year = number("year"),
    month = number("month"),
    day = number("day"),
    hour = number("hour");
  if (month === 12 && day >= 18 && day <= 25) return "snow";
  const winter = month >= 11 || month <= 3;
  const serial = Date.UTC(year, month - 1, day) / 86400000;
  if (winter && !night && !isNight(now) && hour >= 9 && hour < 14 && serial % 7 === 2)
    return "rain";
  return "clear";
}
