import plans from "./streetMaps.json";

// Transfer the critical downloads while the worker is waiting for its canvas.
// Every response is consumed once by the real loader; nothing is decoded twice.
const pending = new Map<string, Promise<Response | undefined>>();
const lightCache = "/walk/baked/lighting-24b10dc1f609.bin";
const core = [plans.marks, plans.windows, plans.metal, lightCache,
  "/walk/v4/rawashin.webp", "/walk/v4/bougainvillea.webp",
  "/walk/v3/finish/stone_wall_03-Diffuse.webp",
  "/walk/v3/finish/pavement_02-Diffuse.webp",
];
// Limit early requests so they cannot crowd the document's critical
// application and font downloads on a constrained mobile connection.
export function warmStartupAssets() {
  for (const url of core) {
    if (!pending.has(url)) pending.set(url,fetch(url,{priority:"low"}).catch(()=>undefined));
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
