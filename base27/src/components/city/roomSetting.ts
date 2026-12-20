import { artwork } from "./exposures5";
import type { Entry } from "./collection";

// The wide and portrait crops share a horizon but have separate focal points.
// Keep them in one place so the entrance and the room request the same image.
type Detail = [wide: number, tall: number, horizon: number, origin: string, light: string];
const focus: Record<string, Detail> = {
  "circle-section": [12, 17, 54, "14% 78%", "#ff913e"],
  "tarta-de-amor": [0, 18, 55, "17% 76%", "#ffb58b"],
  "opal-stones": [86, 84, 57, "88% 59%", "#ffe4af"],
  "couture-experience": [5, 13, 55, "9% 42%", "#ffd8ca"],
  "noor-bamarouf": [64, 36, 56, "41% 16%", "#ffb090"],
  pakman: [32, 21, 55, "36% 84%", "#f3bd81"],
  "norx-paints": [38, 31, 56, "62% 80%", "#ffb64c"],
  sip: [0, 50, 53, "21% 50%", "#ffa931"],
  jorof: [15, 21, 54, "17% 66%", "#44dfec"],
  "giraffe-travel-tourism": [90, 87, 54, "89% 48%", "#ffbf65"],
  "lily-home-spa": [80, 75, 57, "75% 66%", "#c8f7c4"],
  "pikmon-store": [84, 86, 55, "91% 63%", "#578dff"],
  "ex-events-exhibitions": [50, 51, 55, "52% 29%", "#4b96ff"],
  "first-advance": [40, 44, 56, "38% 62%", "#70c897"],
  "osama-bin-mahfouz-law-firm": [4, 16, 55, "9% 52%", "#eda654"],
  "sultan-maarouf-law-office": [82, 78, 54, "75% 62%", "#edb377"],
  "mahn-platform": [20, 32, 56, "53% 16%", "#accfee"],
  "bama-smart-solution": [51, 52, 54, "50% 28%", "#48c7ff"],
  "khalid-bamarouf": [4, 19, 54, "15% 51%", "#f5a03e"],
  "bamarouf-studio": [63, 55, 56, "48% 45%", "#ffc47b"],
  "double-act": [34, 41, 54, "35% 28%", "#f6ab41"],
  "mohammed-bawazir-trading": [75, 78, 57, "78% 48%", "#cfa745"],
};

export function roomSetting(entry: Entry, night: boolean) {
  const [wide, tall, horizon, origin, light] = focus[entry.slug] ?? [
    50,
    50,
    55,
    "50% 50%",
    "#ffc47b",
  ];
  const theatre = entry.slug === "ex-events-exhibitions";
  const sip = entry.slug === "sip";
  const photo = artwork(entry.slug)[night ? "night" : "day"];
  return {
    wide,
    tall,
    horizon,
    origin,
    light,
    landscape: theatre ? artwork(entry.slug).front : sip ? "/walk/sip-backdrop.webp" : photo,
    portrait: sip ? "/walk/sip-tall.webp" : photo,
  };
}
