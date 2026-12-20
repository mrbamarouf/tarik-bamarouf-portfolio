import { artwork } from "./exposures5";
import { entrances, brandManifest, type Entry } from "./collection";

import { plots, zoneAt, type Plot, type Zone } from "./road3";
export { districts, START, END, plots, zoneAt, point, type Plot, type Zone } from "./road3";
export { camera, project } from "./lens3";
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export type Tenant = Plot & { entry: Entry; zone: Zone };
export const tenants: Tenant[] = [...plots,...stops.map(e=>({at:(e.slug==="kayan-tuwaiq"?282:e.focus)+8,side:e.zone==="port"?-1:1,face:e.zone,slug:e.slug,motif:e.motif,level:0}))].sort((a,b)=>a.at-b.at).flatMap((plot) => {
  if (!plot.slug) return [];
  const entry = brandManifest[plot.slug]?.entry;
  if (!entry || brandManifest[plot.slug].art.at !== plot.at || brandManifest[plot.slug].art.side !== plot.side) throw Error("Missing project " + plot.slug);
  return [{ ...plot, entry, zone: zoneAt(plot.at) }];
});
// A project needs one and only one address, irrespective of district.
if (
  new Set(tenants.map(({ slug }) => slug)).size !== tenants.length ||
  tenants.length !== entrances.length
)
  throw Error("Check the city addresses against the project collection");
const addresses=Object.freeze(Object.fromEntries(tenants.map(site=>[site.entry.slug,Object.freeze(site)])));
export const bySlug = (slug: string):Tenant | undefined => Object.prototype.hasOwnProperty.call(addresses,slug)?addresses[slug]:undefined;
export const facade = (face: string) =>
  (face.startsWith("e1") ? "/district/" : "/walk/") + face + ".webp";
export const mark = (slug: string) => artwork(slug).sign;
export const interior = (entry: Entry, night: boolean) =>
  entry.slug === "tarta-de-amor"
    ? "/walk/v3/tarta.webp"
    : entry.slug === "sip"
      ? "/walk/sip-backdrop.webp"
      : artwork(entry.slug)[night ? "night" : "day"];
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
  ["/", "الساحة", "Arrival plaza"],
  ["/work", "الأعمال", "Work"],
  ["/about", "عني", "About"],
  ["/about#services", "خدماتي", "Services"],
  ["/about#process", "كيف أعمل", "How I work"],
  ["/about#credentials", "الاعتمادات", "Credentials"],
  ["/contact", "تواصل", "Contact"],
  ["/#city", "المدينة", "City"],
] as const;

import {stops} from "./Blocks";

