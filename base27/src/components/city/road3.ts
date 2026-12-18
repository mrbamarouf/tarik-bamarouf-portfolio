// Metres of native fore/aft scroll. The street starts at eye level.
export const START = 0;
export const districts = [
  { key: "al-balad", ar: "البلد", en: "Al Balad", at: 0 },
  { key: "waterfront", ar: "ممشى البحر", en: "Waterfront", at: 128 },
  { key: "port", ar: "الميناء", en: "Port", at: 239 },
  { key: "events", ar: "الستيج", en: "Arena", at: plazaStart-38 },
  { key: "towers", ar: "الأبراج", en: "Towers", at: 253 + extension },
] as const;
export type Zone = (typeof districts)[number]["key"];
export function zoneAt(s: number): Zone {
  for (let i = districts.length - 1; i > 0; --i)
    if (s >= districts[i]!.at) return districts[i]!.key;
  return districts[0].key;
}
// The EX Events pavilion is the last stop before Towers, with a single door.
export const EX_AT = 252;
export const isVenue = (at: number) => at === EX_AT;
export type Plot = {
  at: number;
  side: number;
  face: string;
  slug: string | null;
  motif: string;
  level: number;
};

function site(
  at: number,
  side: -1 | 1,
  face: string,
  slug: string | null,
  motif = "",
  level = 0,
): Plot {
  return { at: at >=262 ? at+extension : at, side, face, slug, motif, level };
}

// Assign projects to fixed addresses here. Each empty ground-level address
// is ready for a new slug and does not contribute to the displayed total.
export const plots: Plot[] = [
  // Food, luxury retail, design and materials
  site(12, 1, "atlas0", "circle-section", "grill"),
  site(22, -1, "atlas1", "tarta-de-amor", "ribbon"),
  site(42, -1, "atlas2", "opal-stones", "diamond"),
  site(52, 1, "extra0", "couture-experience", "pleat"),
  site(62, -1, "atlas3", null),
  site(82, -1, "extra3", "noor-bamarouf", "print"),
  site(92, 1, "extra2", "pakman", "fold"),
  site(102, -1, "extra1", "norx-paints", "paint"),
  // Drinks, wellness, travel and leisure
  site(140, 1, "marine0", "sip", "fizz"),
  site(160, 1, "marine2", "jorof", "spring"),
  site(180, 1, "marine3", "lily-home-spa", "petal"),
  site(190, -1, "sail", null),
  site(200, 1, "marine1", "giraffe-travel-tourism", "flight"),
  site(220, 1, "e10-day", "pikmon-store", "deck"),
  // Special events, with a dedicated auditorium
  
  // Professional services, law, technology and commerce
  site(262, 1, "tower1", "first-advance", "rise"),
  site(273, -1, "tower3", "osama-bin-mahfouz-law-firm", "column"),
  site(283, 1, "e18-day", "sultan-maarouf-law-office", "book"),
  site(294, -1, "tower2", "mahn-platform", "connect"),
  site(304, 1, "tower7", "bama-smart-solution", "pulse"),
  site(315, -1, "tower5", "khalid-bamarouf", "signal"),
  site(325, 1, "tower4", "bamarouf-studio", "portal"),
  site(336, -1, "tower6", "double-act", "split"),
  site(346.5, 1, "tower8", "mohammed-bawazir-trading", "network"),
  site(356.5, -1, "tower8", null),
];

// Preserve the entire current path when expanding past the final address.
const surveyEnd = 360 + extension;
// Keep the skyline beyond the visitor. Stop walking as the last storefront
// leaves the lens. Reserved addresses never create dead space at the end.
const lastEntrance = Math.max(...plots.filter((p) => p.slug && !p.level).map((p) => p.at));
export const END = Math.ceil(lastEntrance - 4);
export const streetLength = Math.max(
  surveyEnd,
  ...plots.filter((p) => p.slug).map((p) => Math.ceil(p.at + 13)),
);

// Bearing in degrees clockwise from -Z. The gate opens toward the sea on
// the left. A rightward sweep inland reveals the tower plaza before arrival.
const bearings = [
  [0, 0],
  [36, -7],
  [79, 7],
  [130, -28],
  [156, -28],
  [202, -8],
  [252, 38],
  [286 + extension, 38],
  [327 + extension, 26],
  [surveyEnd, 29],
] as const;

function tangent(s: number) {
  let angle: number = bearings[0][1];
  for (let i = 1; i < bearings.length; i++) {
    const [a, lo] = bearings[i - 1]!;
    const [b, hi] = bearings[i]!;
    const t = Math.min(1, (s - a) / (b - a));
    angle = lo + (hi - lo) * t * t * (3 - 2 * t);
    if (s <= b) break;
  }
  const radians = (angle * Math.PI) / 180;
  return { x: Math.sin(radians), z: -Math.cos(radians) };
}

// Integrate unit tangents once, using Simpson's rule at one-metre intervals.
// Hermite interpolation preserves the shared tangent at every interval join.
function trace() {
  const samples = [{ x: 0, z: 0, t: tangent(0) }];
  for (let i = 1; i <= streetLength; i++) {
    const prev = samples[i - 1]!;
    const mid = tangent(i - 0.5);
    const t = tangent(i);
    samples.push({
      x: prev.x + (prev.t.x + 4 * mid.x + t.x) / 6,
      z: prev.z + (prev.t.z + 4 * mid.z + t.z) / 6,
      t,
    });
  }
  return samples;
}
const samples = trace();

export function point(s: number): { x: number; z: number } {
  if (s <= 0 || s >= streetLength) {
    const i = s <= 0 ? 0 : streetLength;
    const end = samples[i]!;
    return { x: end.x + (s - i) * end.t.x, z: end.z + (s - i) * end.t.z };
  }
  const i = Math.floor(s);
  const a = samples[i]!;
  const b = samples[i + 1]!;
  const u = s - i;
  const blend = u * u * (3 - 2 * u);
  const start = u * (1 - u) ** 2;
  const finish = u * u * (u - 1);
  return {
    x: a.x + (b.x - a.x) * blend + a.t.x * start + b.t.x * finish,
    z: a.z + (b.z - a.z) * blend + a.t.z * start + b.t.z * finish,
  };
}

import {extension,plazaStart} from "./Blocks";
