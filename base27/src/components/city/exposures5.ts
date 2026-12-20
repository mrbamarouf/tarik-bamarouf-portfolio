import type { Entry } from "./collection";
import records from "./brandAssets.json";

// The same immutable slug record is consumed by the main graph and worker.
// The source sheet coordinates live only in the offline compiler.
export const brandAssets = Object.freeze(Object.fromEntries(
  Object.entries(records).map(([slug,record])=>[slug,Object.freeze(record)])
));
export function artwork(slug:string) {
  const record=brandAssets[slug];
  if(!record || record.slug!==slug) throw Error("Unknown storefront " + slug);
  return record;
}
export function roomUrl(entry:Pick<Entry,"slug">){return artwork(entry.slug).front}
export function exposure(entry:Pick<Entry,"slug">){
  const {width,height,front:image}=artwork(entry.slug);
  return {image,width,height,center:"50%",visible:height-(entry.slug==="ex-events-exhibitions"?0:14)};
}
