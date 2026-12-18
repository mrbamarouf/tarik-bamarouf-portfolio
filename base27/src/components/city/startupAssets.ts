import plans from "./streetMaps.json";

// Transfer the critical downloads while the worker is waiting for its canvas.
// Every response is consumed once by the real loader; nothing is decoded twice.
const pending = new Map<string, Promise<Response | undefined>>();
const lightCache = "/walk/baked/lighting-24b10dc1f609.bin";
const core = [plans.marks, plans.windows, plans.metal, lightCache];
const finishes = ["stone_wall_03","wood_table_001","marble_01","plastered_wall_02","pavement_02"];
const materialUrls = finishes.flatMap(base => ["Diffuse","nor_gl","arm"].map(suffix => {
  const key=base+"-"+suffix;
  return (plans.materials as Record<string,string>)[key] ?? "/walk/v3/finish/"+key+".webp";
}));
export function warmStartupAssets() {
  for (const url of [...core,...materialUrls,"/walk/v4/rawashin.webp","/walk/v4/curtain.webp","/walk/v4/bougainvillea.webp"]) {
    if (!pending.has(url)) pending.set(url,fetch(url).catch(()=>undefined));
  }
}
export async function startupFetch(url: string, signal?: AbortSignal) {
  const prepared=pending.get(url);
  pending.delete(url);
  if(prepared){
    const response=await prepared;
    if(response?.ok&&!signal?.aborted) return response;
  }
  return fetch(url,{signal});
}
