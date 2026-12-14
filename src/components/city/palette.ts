import type { CSSProperties } from "react";
import type { Entry } from "./collection";

const colors: Record<string, [string, string, string]> = {
  "opal-stones": ["#1d1312", "#f9ece2", "#ecc4a3"],
  "circle-section": ["#ffeed9", "#381811", "#ae300a"],
  "first-advance": ["#062a21", "#fff9ec", "#efca83"],
  "tarta-de-amor": ["#35170e", "#fff1db", "#ffba8a"],
  "ex-events-exhibitions": ["#090f24", "#f6fbff", "#81dbff"],
  sip: ["#241009", "#fff7de", "#ffb067"],
  "norx-paints": ["#172a31", "#fffbef", "#ffd575"],
  "lily-home-spa": ["#162e25", "#fdfcf0", "#d8eab3"],
  jorof: ["#e2f4fa", "#0d2843", "#015180"],
  pakman: ["#efebe2", "#1c2227", "#74400b"],
  "pikmon-store": ["#031b43", "#f4f9ff", "#ffda4d"],
  "mahn-platform": ["#122239", "#fff3dd", "#ffc867"],
  "osama-bin-mahfouz-law-firm": ["#13261e", "#fbf4e5", "#ddbe7d"],
  "bamarouf-studio": ["#180e09", "#fff5df", "#efba80"],
  "khalid-bamarouf": ["#121518", "#f7f8ff", "#fbbe68"],
  "noor-bamarouf": ["#46162b", "#fff2f5", "#ffbece"],
  "double-act": ["#0d1330", "#fff9f1", "#ffcb64"],
  "giraffe-travel-tourism": ["#fff0de", "#35221d", "#80401d"],
  "sultan-maarouf-law-office": ["#092932", "#fffcf4", "#a6dcd2"],
  "bama-smart-solution": ["#081e3b", "#f9fcff", "#69defe"],
  "mohammed-bawazir-trading": ["#043c32", "#fffdf4", "#e4ce97"],
  "couture-experience": ["#1b1017", "#fff9f5", "#edc4b6"],
};
// Unlisted projects start with their own facade colour and a contrasting foreground.
export function palette(entry: Entry) {
  const [base, ink, accent] = colors[entry.slug] ?? [
    "#" + entry.primary.toString(16).padStart(6, "0"),
  ];
  const [r, g, b] = [1, 3, 5]
    .map((at) => parseInt(base.slice(at, at + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const bright = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
  const foreground = ink ?? (bright ? "#000" : "#fff");
  return {
    bright,
    style: {
      "--base": base,
      "--ink": foreground,
      "--accent": accent ?? foreground,
    } as CSSProperties,
  };
}
