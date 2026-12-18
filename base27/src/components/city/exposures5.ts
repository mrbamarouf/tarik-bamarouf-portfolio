import type { Entry } from "./collection";

// Three separate exposures in each texture. The tuples are measured vertical
// bounds from the top, in native pixels, then the lens distance and room depth.
export const rooms: Record<string, [string, number, number, number, number]> = {
  "circle-section": ["dining", 0, 418, 5.6, 2.55],
  "tarta-de-amor": ["dining", 418, 836, 6.2, 2.32],
  "opal-stones": ["dining", 836, 1254, 5.7, 2.85],
  "couture-experience": ["atelier", 0, 418, 6.6, 2.5],
  "noor-bamarouf": ["atelier", 418, 836, 6.3, 2.4],
  pakman: ["atelier", 836, 1254, 6.3, 2.9],
  "norx-paints": ["retail", 0, 418, 6.25, 2.27],
  sip: ["coast", 0, 418, 7.2, 2.7],
  jorof: ["coast", 418, 836, 6.7, 2.53],
  "giraffe-travel-tourism": ["coast", 836, 1254, 6.4, 2.23],
  "lily-home-spa": ["retail", 418, 836, 7.4, 2.72],
  "pikmon-store": ["retail", 836, 1254, 6.1, 3.08],
  "ex-events-exhibitions": ["auditorium", 0, 941, 7.1, 2.45],
  "first-advance": ["counsel", 0, 418, 6.65, 2.68],
  "osama-bin-mahfouz-law-firm": ["counsel", 418, 836, 6.8, 2.77],
  "sultan-maarouf-law-office": ["counsel", 836, 1254, 6.44, 2.61],
  "mahn-platform": ["systems", 0, 416, 6.9, 2.13],
  "bama-smart-solution": ["systems", 416, 835, 5.81, 2.35],
  "khalid-bamarouf": ["systems", 835, 1254, 6.56, 2.4],
  "bamarouf-studio": ["corporate", 0, 424, 6.3, 2.35],
  "double-act": ["corporate", 427, 846, 6.72, 2.62],
  "mohammed-bawazir-trading": ["corporate", 850, 1254, 6.1, 2.64],
};
export function roomUrl(entry: Pick<Entry, "slug" | "order">) {
  const atlas = rooms[entry.slug];
  return atlas ? "/walk/v5/" + atlas[0] + ".webp" : "/district/i" + entry.order + ".webp";
}

export function exposure(entry: Entry) {
  const config = rooms[entry.slug];
  if (!config) return;
  const [name, top, bottom] = config;
  const theatre = name === "auditorium";
  const height = theatre ? 941 : 1254;
  const width = theatre ? 1672 : 1254;
  return {
    image: roomUrl(entry),
    center: (100 * (top + bottom)) / 2 / height + "%",
    width,
    height,
    visible: bottom - top - (theatre ? 0 : 14),
  };
}
