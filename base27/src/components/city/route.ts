import { entrances, type Entry } from "./collection";

import { plots, zoneAt, type Plot, type Zone } from "./road3";
export { districts, START, END, plots, zoneAt, point, type Plot, type Zone } from "./road3";
export { camera, project } from "./lens3";
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export type Tenant = Plot & { entry: Entry; zone: Zone };
export const tenants: Tenant[] = [...plots,...stops.map(e=>({at:(e.slug==="kayan-tuwaiq"?282:e.slug==="ex-events-exhibitions"?stadium:e.focus)+8,side:e.zone==="port"?-1:1,face:e.zone,slug:e.slug,motif:e.motif,level:0}))].sort((a,b)=>a.at-b.at).flatMap((plot) => {
  if (!plot.slug) return [];
  const entry = entrances.find((e) => e.slug === plot.slug);
  if (!entry) throw Error("Missing project " + plot.slug);
  return [{ ...plot, entry, zone: zoneAt(plot.at) }];
});
// A project needs one and only one address, irrespective of district.
if (
  new Set(tenants.map(({ slug }) => slug)).size !== tenants.length ||
  tenants.length !== entrances.length
)
  throw Error("Check the city addresses against the project collection");
export const bySlug = (slug: string) => tenants.find((t) => t.slug === slug);
export const facade = (face: string) =>
  (face.startsWith("e1") ? "/district/" : "/walk/") + face + ".webp";
export const mark = (slug: string) => "/district/marks/" + slug + ".webp";
export const interior = (entry: Entry, night: boolean) =>
  entry.slug === "tarta-de-amor"
    ? "/walk/v3/tarta.webp"
    : entry.slug === "sip"
      ? "/walk/sip-backdrop.webp"
      : "/district/i" + entry.order + (night ? "-night" : "") + ".webp";
export type Visit = {
  districtPath?: import("./Blocks").Trip;
  distance?: number;
  yaw?: number;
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

import {stops,stadium} from "./Blocks";

