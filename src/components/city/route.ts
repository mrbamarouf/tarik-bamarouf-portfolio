import { entrances, type Entry } from "./collection";

export const districts = [
  { key: "al-balad", ar: "البلد", en: "Al Balad", at: 0 },
  { key: "waterfront", ar: "ممشى البحر", en: "Waterfront", at: 42 },
  { key: "towers", ar: "الأبراج", en: "Towers", at: 96 },
] as const;
export type Zone = (typeof districts)[number]["key"];
export const START = -12,
  END = 148;
export const zoneAt = (s: number): Zone => (s < 42 ? "al-balad" : s < 95 ? "waterfront" : "towers");
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// Metres along the waterfront. The route is independent of tenants, vacancies and filtering.
export function center(s: number) {
  return 0.85 * Math.sin(s * 0.093) + 0.8 * Math.sin(s * 0.043);
}
export const slope = (s: number) => (center(s + 0.01) - center(s - 0.01)) / 0.02;
export function camera(s: number, w: number, h: number) {
  const portrait = w < h,
    phone = w < 600,
    low = h < 520,
    aspect = w / h;
  const focal =
    w *
    (portrait ? (phone ? 0.755 : 0.8) : low ? 0.66 : aspect > 2 ? 0.61 : w < 1250 ? 0.742 : 0.7);
  const ground = Math.max(s, 0);
  const yaw = slope(ground);
  const flight = smooth(-s / 12);
  return {
    s: ground,
    zone: zoneAt(ground),
    x: center(ground),
    yaw,
    flight,
    focal,
    eye: (portrait ? (phone ? 2.78 : 2.42) : low ? 2.06 : 2.22) + flight * 8,
    horizon: portrait ? (phone ? 0.56 : 0.55) : low ? 0.53 : 0.575,
    height: portrait ? (phone ? 1.38 : 1.12) : 1,
    inset: portrait ? 0.89 : 1,
  };
}
// The projection is evaluated at the actual scroll position. Positive depth is ahead.
export function project(p: ReturnType<typeof camera>, at: number, side: number) {
  const forward = at - p.s,
    lateral = center(at) - p.x + side * p.inset;
  const norm = Math.hypot(1, p.yaw);
  return { depth: (forward + lateral * p.yaw) / norm, x: (lateral - forward * p.yaw) / norm };
}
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
  side: number,
  face: string,
  slug: string | null,
  motif = "",
  level = 0,
): Plot {
  return { at, side, face, slug, motif, level };
}
export const plots = [
  site(8.5, 1, "atlas0", "circle-section", "grill"),
  site(8.8, -1, "atlas1", "tarta-de-amor", "ribbon"),
  site(17.3, -1, "atlas2", "opal-stones", "diamond"),
  site(17, 1, "extra0", "couture-experience", "pleat"),
  site(23.6, -1, "atlas3", null),

  site(28.6, -1, "extra1", "norx-paints", "paint"),
  site(29, 1, "extra2", "pakman", "fold"),
  site(36, -1, "extra3", "noor-bamarouf", "print"),
  site(52, 1, "marine0", "sip", "fizz"),
  site(60.5, 1, "marine1", "giraffe-travel-tourism", "flight"),
  site(69, 1, "marine2", "jorof", "spring"),
  site(72, -1, "sail", null),
  site(77.5, 1, "marine3", "lily-home-spa", "petal"),
  site(86, 1, "e10-day", "pikmon-store", "deck"),
  site(106, -1, "tower0", "ex-events-exhibitions", "beam"),
  site(106.5, 1, "tower1", "first-advance", "rise"),
  site(115, -1, "tower2", "mahn-platform", "connect"),
  site(115.5, 1, "tower3", "osama-bin-mahfouz-law-firm", "column"),
  site(124, -1, "tower4", "bamarouf-studio", "portal"),
  site(124, -1, "tower8", null, "", 1),
  site(124.5, 1, "tower5", "khalid-bamarouf", "signal"),
  site(133, -1, "tower6", "double-act", "split"),
  site(133.5, 1, "e18-day", "sultan-maarouf-law-office", "book"),
  site(142, -1, "tower7", "bama-smart-solution", "pulse"),
  site(142.5, 1, "tower8", "mohammed-bawazir-trading", "network"),
];
export type Tenant = Plot & { entry: Entry; zone: Zone };
export const tenants: Tenant[] = plots.flatMap((plot) => {
  if (!plot.slug) return [];
  const entry = entrances.find((e) => e.slug === plot.slug);
  if (!entry) throw Error("Missing project " + plot.slug);
  return [{ ...plot, entry, zone: zoneAt(plot.at) }];
});
export const bySlug = (slug: string) => tenants.find((t) => t.slug === slug);
export const facade = (face: string) =>
  (face.startsWith("e1") ? "/district/" : "/walk/") + face + ".webp";
export const mark = (slug: string) => "/district/marks/" + slug + ".webp";
export const interior = (entry: Entry, night: boolean) =>
  entry.slug === "sip"
    ? "/walk/sip-backdrop.webp"
    : "/district/i" + entry.order + (night ? "-night" : "") + ".webp";
export type Visit = {
  distance?: number;
  yaw?: number;
  filter?: Zone | "all";
  top?: number;
  focus?: string;
  source?: string;
  slide?: number;
  overlay?: boolean;
};

export const sections = [
  ["/", "المدينة", "City"],
  ["/work", "الأعمال", "Work"],
  ["/about", "عني", "About"],
  ["/about#services", "خدماتي", "Services"],
  ["/about#process", "كيف أعمل", "How I work"],
  ["/about#credentials", "الاعتمادات", "Credentials"],
  ["/contact", "تواصل", "Contact"],
] as const;
