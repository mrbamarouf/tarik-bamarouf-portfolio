import { waitForNetwork } from "./networkRecovery";
import pack from "./startupPack.json";
import spatial from "./spatial.json";
import hallPack from "./hallPack.json";
import exterior from "./housePack.json";
import heroURL from "../../assets/cinematic-hero.webp";
// The entrance poster and the classic hero have identical full-size bytes.
// Use its fingerprinted URL for refinement, while retaining the packed mip.
const housePack = { ...exterior, entries: exterior.entries.map(([url,...rest]) =>
  [url === "/walk/house/exhibition.webp" ? heroURL : url, ...rest]) };
type Pack = typeof pack;

const pending = new Map<string, Promise<Response | undefined>>();
const packs = new Map<string, AbortController>();
const started = new Set<string>();
let bytesPerMs=0,decodeMs=0;
// Start a bounded number of native decodes directly on pack arrival.
// Ownership transfers to one consumer, without cloning the compressed body.
const decoded=new WeakMap<Response,Promise<ImageBitmap|undefined>>();
const unclaimed=new Map<string,Response>();
let decoding=0;
function warmImage(url:string,bytes:Uint8Array<ArrayBuffer>,type:string,response:Response){
  if(typeof createImageBitmap!=="function"||!type.startsWith("image/")||decoding>=2||
      unclaimed.size>=5||url.includes("lettering-")||url.includes("rooms-")||bytes.length>600000)return;
  const begin=performance.now();
  decoding++;
  const job=Promise.resolve().then(()=>createImageBitmap(new Blob([bytes],{type}),{
    imageOrientation:"flipY",premultiplyAlpha:"none",colorSpaceConversion:"none"
  })).then(bitmap=>{
    decodeMs=decodeMs*.75+(performance.now()-begin)*.25;
    return bitmap;
  },()=>undefined).finally(()=>--decoding);
  unclaimed.set(url,response);
  decoded.set(response,job);
}
function discard(url:string,response?:Response){
  if(!response || unclaimed.get(url)!==response)return;
  unclaimed.delete(url);
  void decoded.get(response)?.then(bitmap=>bitmap?.close());
}
export async function takeImage(url:string,response:Response){
  const job=decoded.get(response);
  if(!job || unclaimed.get(url)!==response)return;
  unclaimed.delete(url);
  let timer=0,expired=false;
  const timeout=new Promise<undefined>(resolve=>{timer=self.setTimeout(()=>{
    expired=true;resolve(undefined);
  },1800)});
  try{return await Promise.race([timeout,job.then(bitmap=>{
    if(expired)bitmap?.close();else return bitmap;
  })])}finally{clearTimeout(timer)}
}
// Only use sustained transfers; cache hits and small responses are not
// representative of the throughput available on the next district.
export function streamHorizon(){
  return Math.min(2.4,(bytesPerMs ? Math.min(1.9,Math.max(.44,850/bytesPerMs)) : .65)+decodeMs/1000);
}
function sample(size:number,start:number){
  const ms=performance.now()-start;
  if(size>48000 && ms>100) bytesPerMs=bytesPerMs ? .75*bytesPerMs+.25*size/ms:size/ms;
}

// Bound the whole response, including its body. A resolved fetch only means
// headers arrived; the connection can still stop delivering texture data.
export async function readAsset<T>(url: string, read: (response: Response) => Promise<T>, signal?: AbortSignal, refresh = false): Promise<T> {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const controller = new AbortController();
  const abort=()=>controller.abort();
  signal?.addEventListener("abort",abort,{once:true});
  const mask=Object.prototype.hasOwnProperty.call(spatial.alternates,url);
  let timer=setTimeout(abort, mask ? 1650 : 9000);
  const bound=setTimeout(abort, 28000);
  const started=performance.now();
  try {
    const response=await fetch(url,{signal:controller.signal,cache:refresh?"reload":"default"});
    if(!response.ok)throw Error(`City asset ${response.status}: ${url}`);
    if(!response.body || !globalThis.TransformStream) return await read(response);
    let size=0;
    const body=response.body.pipeThrough(new TransformStream<Uint8Array,Uint8Array>({
      transform(bytes,out){
        clearTimeout(timer);
        timer=setTimeout(abort,mask ? 2000 : 6000);
        size+=bytes.length;
        out.enqueue(bytes);
      },
      flush(){sample(size,started);}
    }));
    return await read(new Response(body,{headers:response.headers}));
  } finally {
    clearTimeout(bound);
    clearTimeout(timer);
    signal?.removeEventListener("abort",abort);
  }
}

export async function retryAsset<T>(url:string,read:(response:Response)=>Promise<T>,signal?:AbortSignal):Promise<T> {
  const reconnect = waitForNetwork();
  if (reconnect) await reconnect;
  try { return await readAsset(url,read,signal); }
  catch(cause) {
    if(signal?.aborted)throw cause;
    if (!reconnect) {
      const back = waitForNetwork();
      if (back) await back;
      else if (cause instanceof TypeError) {
        // A failing fetch can precede navigator.onLine changing. Avoid
        // spending the one retry in the same short radio handover.
        await new Promise(resolve => setTimeout(resolve, 400));
      }
    }
    const fallback=(spatial.alternates as Record<string,string>)[url];
    return readAsset(fallback ?? url,read,signal,!fallback);
  }
}

// Entries are published as they arrive. A stalled stream only poisons its
// unfinished entries, which immediately fall back to individual originals.
// The same parser and abort/fallback logic serve both boot paths.
function plazaStream(port:MessagePort,signal:AbortSignal) {
  const close=()=>{port.postMessage(null);port.close()};
  return new Response(new ReadableStream<Uint8Array>({
    start(out){
      const abort=()=>{close();out.error(new Error("Plaza stream interrupted"))};
      signal.addEventListener("abort",abort,{once:true});
      port.onmessage=({data})=>{
        if(data instanceof Uint8Array){out.enqueue(data);return}
        signal.removeEventListener("abort",abort);
        port.close();out.close();
      };
    },
    cancel:close
  }));
}
function warmPack(pack:Pack,received?:()=>void,source?:MessagePort) {
  if (started.has(pack.url)) {source?.postMessage(null);source?.close();return;}
  started.add(pack.url);
  const entries = new Map(pack.entries.map(([url, length, type, preview]) => [String(url), { length: Number(length), type: String(type), preview: Boolean(preview) }]));
  const controller = new AbortController();packs.set(pack.url,controller);
  const publish = new Map<string, (response?: Response) => void>();
  for (const url of entries.keys()) pending.set(url, new Promise(resolve => publish.set(url, resolve)));
  let timer:ReturnType<typeof setTimeout>|undefined;
  const start=performance.now();
  let size=0;
  const progress=()=>{clearTimeout(timer);timer=setTimeout(()=>controller.abort(),size ? 3200 : 1650);};
  controller.signal.addEventListener("abort",()=>{for(const resolve of publish.values())resolve();publish.clear();},{once:true});
  progress();
  void (async () => {
    try {
      const res = source ? plazaStream(source,controller.signal) : await fetch(pack.url,{signal:controller.signal});
      if (!res.ok || !res.body) throw Error("City asset pack unavailable");
      let reader = res.body.getReader();
      let resumed=false;
      async function nextChunk(){
        try {
          const next=await reader.read();
          if (!next.done) return next.value;
        } catch (cause) {
          if (controller.signal.aborted) throw cause;
        }
        // Recover a broken prefix once, at the exact byte boundary. Never
        // reinterpret a proxy's 200 response as the missing suffix.
        if (!size || resumed) throw Error("Incomplete asset pack");
        resumed=true;
        const response = await fetch(pack.url,{
          headers:{Range:"bytes="+size+"-"},signal:controller.signal, cache:"no-store"
        });
        if (response.status!==206 || !response.body ||
            !response.headers.get("content-range")?.startsWith("bytes "+size+"-")) {
          void response.body?.cancel().catch(()=>undefined);
          throw Error("Range unavailable");
        }
        reader.releaseLock();
        reader=response.body.getReader();
        const next=await reader.read();
        if(next.done)throw Error("Empty asset range");
        return next.value;
      }
      let chunk: Uint8Array = new Uint8Array(0), offset = 0;
      try {
        for (const [url, { length, type, preview }] of entries) {
          const bytes = new Uint8Array(length);
          let written = 0;
          while (written < length) {
            if (offset === chunk.length) {
              chunk = await nextChunk();
              size+=chunk.length;
              progress();
              received?.();
              offset = 0;
            }
            const count = Math.min(chunk.length - offset, length - written);
            bytes.set(chunk.subarray(offset, offset + count), written);
            written += count;offset += count;
          }
          const response=new Response(bytes,{headers:{"content-type":type,"x-city-preview":preview?"1":"0"}});
          if(publish.has(url) && !controller.signal.aborted)warmImage(url,bytes,type,response);
          publish.get(url)?.(response);
          publish.delete(url);
        }
        sample(size,start);
      } finally {
        void reader.cancel().catch(() => undefined);
        reader.releaseLock();
      }
    } catch {
      // Abort or corrupted/truncated data must always release the barrier.
      for (const resolve of publish.values()) resolve();
    } finally {
      clearTimeout(timer);
      if(packs.get(pack.url)===controller)packs.delete(pack.url);
    }
  })();
}

function cancelPack(pack:Pack){
  packs.get(pack.url)?.abort();
  for(const [url] of pack.entries){pending.delete(String(url));discard(String(url),unclaimed.get(String(url)))}
  started.delete(pack.url);
}
const openingPacks: Pack[] = [pack,...spatial.packs];
export function warmStartupAssets(progress?:()=>void,source?:MessagePort,index?:number){
  if(source) warmPack(openingPacks[index??0],progress,source);
  else warmPack(pack,progress);
}
// Only open a material stream when a consumer binds its first tile. The
// immutable individual sources are still usable if a stream is interrupted.
export function demandOpeningLayer(url:string) {
  if(!started.has(pack.url))return;
  const layer=spatial.packs.find(p=>p.entries.some(([key])=>key===url));
  if(layer)warmPack(layer);
}
export const cancelStartupAssets=()=>openingPacks.forEach(cancelPack);
export const warmHouseAssets=(source?:MessagePort,progress?:()=>void)=>warmPack(housePack,progress,source);
export const warmHallAssets=()=>warmPack(hallPack);
export const cancelHouseAssets=()=>{cancelPack(housePack);cancelPack(hallPack)};

export async function startupAsset<T>(url:string,read:(response:Response)=>Promise<T>,signal?:AbortSignal,master?:string):Promise<T>{
  const prepared=pending.get(url);
  pending.delete(url);
  if(prepared){
    const response=await prepared;
    if(signal?.aborted)throw new DOMException("Aborted","AbortError");
    if(response){
      try{return await read(response)}catch(cause){if(signal?.aborted)throw cause;}finally{discard(url,response)}
    }
  }
  // A broken preview mip has an independent, full-resolution source from
  // the very same address. Do not wait for a retry of a known bad mip.
  if(master && master!==url){
    try { return await readAsset(url,read,signal); }
    catch(cause) {
      if(signal?.aborted)throw cause;
      return retryAsset(master,read,signal);
    }
  }
  return retryAsset(url,read,signal);
}
