import * as T from "three";
import { takeImage, demandOpeningLayer, startupAsset, retryAsset } from "./startupAssets";

import plans from "./streetMaps.json";
type Upgrade = () => Promise<(() => void) | undefined>;
const retries=new WeakMap<T.LoadingManager,Map<string,()=>void>>();
export function retryTexture(manager:T.LoadingManager,url:string) {
  const jobs=retries.get(manager),retry=jobs?.get(url);
  if(!retry)return false;
  jobs!.delete(url);retry();return true;
}
const urgent=new WeakMap<T.LoadingManager,Upgrade>();
const upgrades = new WeakMap<T.LoadingManager, Upgrade[]>();

// The opening gate uses appropriately sized mip levels. Prepare the original
// textures concurrently once the first frame is available, then upload just
// one completed texture per render so movement remains responsive.
export function textureUpgrades(manager: T.LoadingManager, wake: () => void, activity?:T.LoadingManager) {
  const queue: Upgrade[] = [];
  const ready: (() => void)[] = [];
  upgrades.set(manager, queue);
  let loading = 0, completed = 0, stopped = false, nextUpload=0;
  let promoting:Promise<void>|undefined,commit:(()=>void)|undefined,failed=false;
  function pump(limit: number) {
    while (!stopped && loading + ready.length < limit && queue.length) {
      const job = queue.shift()!;
      loading++;
      activity?.itemStart("refinement");
      void job().then(apply => {
        if (apply) {
          if (stopped) apply();
          else ready.push(apply);
        }
      }).catch(() => undefined).finally(() => {
        activity?.itemEnd("refinement");
        loading--;
        if (!stopped) wake();
      });
    }
  }
  return {
    promote(required:boolean,mayUpload:boolean) {
      const job=urgent.get(manager);
      if(!job)return true;
      if(!promoting && !failed){
        activity?.itemStart(plans.windows);
        promoting=job().then(apply=>{if(!stopped)commit=apply;else apply?.()})
          .catch(()=>{failed=true;promoting=undefined})
          .finally(()=>{activity?.itemEnd(plans.windows);if(!stopped)wake()});
      }
      if(commit && (mayUpload||required)){
        commit();commit=undefined;urgent.delete(manager);completed++;
      }
      return !urgent.has(manager);
    },
    retry(){failed=false},
    get failed(){return failed},
    flush(mayUpload=true, limit=2) {
      const now=performance.now();
      if (mayUpload && ready.length && (limit>1 || now>=nextUpload)) {
        ready.shift()!();
        completed++;
        nextUpload=now+(limit===1?180:0);
      }
      pump(limit);
      if (mayUpload && limit>1 && ready.length) wake();
    },
    get pending(){return loading+ready.length+queue.length>0},
    get completed() { return completed; },
    dispose() {
      stopped = true;
      queue.length = 0;
      upgrades.delete(manager);urgent.delete(manager);commit?.();
      // In-flight callbacks see their texture disposed by the scene owner.
      for (const apply of ready.splice(0)) apply();
    },
  };
}

export type Loader = {
  load(
    url: string,
    ready?: (texture: T.Texture) => void,
    progress?: (event: ProgressEvent) => void,
    error?: (cause: unknown) => void,
    band?: {top:number;height:number},
  ): T.Texture;
};

// Main-thread rendering can use HTML images. The worker needs a decoded
// ImageBitmap with the same orientation and alpha treatment as WebGL upload.
export function textureLoader(manager?: T.LoadingManager, schedule?: (start: () => void) => void, measureStartup = Boolean(manager)): Loader {
  // A shared room image contains three different storefronts. Hold its
  // compressed source once per detail manager, not three decoded RGBA sheets.
  // Also coalesce concurrent requests when a user reverses rapidly.
  const sources=new Map<string,Promise<Blob>>();
  // Keep only the current and neighbouring compressed sheets. Pending reads
  // still coalesce, and a decoding consumer owns its Blob independently.
  const resident = new Set<string>();
  function retain(url: string) {
    resident.delete(url);
    resident.add(url);
    if (resident.size > 3) {
      const oldest = resident.values().next().value!;
      resident.delete(oldest);
      sources.delete(oldest);
    }
  }
  function roomSource(url:string,signal:AbortSignal) {
    const existing=sources.get(url);
    if(existing){if(resident.has(url)) retain(url);return existing;}
    const job=retryAsset(url,r=>r.blob(),signal);
    sources.set(url,job);
    void job.then(() => {
      if (!signal.aborted && sources.get(url) === job) retain(url);
    }, () => { if (sources.get(url) === job) sources.delete(url); });
    return job;
  }
  return {
    load(url, ready, _progress, error, band) {
      const texture = new T.Texture();
      let disposed = false;
      function onDispose() {
        disposed = true;
        if(retries.get(owner)?.get(url)===start)retries.get(owner)?.delete(url);
        if (typeof ImageBitmap !== "undefined" && texture.image instanceof ImageBitmap)
          texture.image.close();
      }
      texture.addEventListener("dispose", onDispose);
      const owner=manager ?? T.DefaultLoadingManager;
      function start() {
        if (disposed) return;
        owner.itemStart(url);
        const transfer = performance.now();
        const signal = owner.abortController.signal;
        type Decoded=HTMLImageElement|ImageBitmap;
        const close=(image:unknown)=>{if(typeof ImageBitmap!=="undefined"&&image instanceof ImageBitmap)image.close()};
        async function decode(response: Response|Blob, measure = true):Promise<Decoded> {
          const blob = response instanceof Blob ? response : await response.blob();
          if(signal.aborted || disposed) throw new DOMException("Aborted","AbortError");
          const fetched = performance.now();
          let image:Decoded|undefined;
          if(typeof createImageBitmap==="function"){
            try{
              image=await new Promise<ImageBitmap>((resolve,reject)=>{
                let expired=false;
                const timeout=setTimeout(()=>{expired=true;reject(Error("Bitmap decode timed out"))},4500);
                const options: ImageBitmapOptions = {imageOrientation:"flipY",premultiplyAlpha:texture.premultiplyAlpha?"premultiply":"none",colorSpaceConversion:"none"};
                // Native-resolution subimage, including bleed. WebKit without
                // the cropping overload can still use the complete source.
                const decodeFull=()=>createImageBitmap(blob,options);
                const decoding=Promise.resolve().then(async () => {
                  if (band) {
                    try { return await createImageBitmap(blob,0,band.top,1254,band.height,options); }
                    catch (cause) { if (signal.aborted || disposed || expired) throw cause; }
                  }
                  return decodeFull();
                });
                decoding.then(bitmap=>{
                  clearTimeout(timeout);
                  if(expired||signal.aborted){bitmap.close();if(!expired)reject(new DOMException("Aborted","AbortError"));}
                  else resolve(bitmap);
                },cause=>{clearTimeout(timeout);reject(cause)});
              });
            }catch(cause){if(signal.aborted || disposed || typeof document==="undefined")throw cause;}
          }
          if(!image){
            const source=URL.createObjectURL(blob);
            try{
              image=await new Promise<HTMLImageElement>((resolve,reject)=>{
                const img=new Image(),deadline=setTimeout(()=>reject(Error("Image decode timed out")),4000);
                img.onload=()=>{clearTimeout(deadline);resolve(img)};
                img.onerror=()=>{clearTimeout(deadline);reject(Error("Image decode failed"))};
                img.src=source;
              });
            }finally{URL.revokeObjectURL(source);}
          }
          if (measureStartup && measure) {
            try {
              performance.measure("city:asset-transfer", {start:transfer,end:fetched});
              performance.measure("city:asset-decode", {start:fetched,end:performance.now()});
            } catch { /* Timing is optional, never retry a successful decode. */ }
          }
          return image;
        }
        void (async () => {
          const queue=upgrades.get(owner);
          if(queue)demandOpeningLayer(url);
          const loaded=band?await (async()=>{
            const source=roomSource(url,signal);
            try{return {image:await decode(await source),preview:false}}
            catch(error){
              if(sources.get(url)===source){sources.delete(url);resident.delete(url);}
              if(signal.aborted)throw error;
              const image=await retryAsset(url,r=>decode(r),signal);
              return {image,preview:false};
            }
          })():await startupAsset(url,async response=>{
            const preview=response.headers.get("x-city-preview")==="1";
            if(preview&&!queue)throw Error("Full texture required for this address");
            const prepared=!texture.premultiplyAlpha && await takeImage(url,response);
            return {image:prepared||await decode(response),preview};
          },signal);
          const {image,preview}=loaded;
          if (disposed||signal.aborted) { close(image); return; }
          texture.image = image;
          texture.needsUpdate = true;
          ready?.(texture);
          if (preview && queue) {
            const job=async () => {
              const full=await retryAsset(url,response=>decode(response,false),signal);
              return () => {
                if (disposed || signal.aborted) { close(full); return; }
                const previous = texture.image;
                texture.removeEventListener("dispose", onDispose);
                texture.dispose();
                texture.source = new T.Source(full);
                texture.addEventListener("dispose", onDispose);
                texture.needsUpdate = true;
                close(previous);
                ready?.(texture);
              };
            };
            if(url===plans.windows)urgent.set(owner,job);
            else queue.push(job);
          }
        })()
          .catch(cause => {
            if (!disposed) {
              const jobs=retries.get(owner)??new Map<string,()=>void>();
              jobs.set(url,start);retries.set(owner,jobs);
              owner.itemError(url);
              error?.(cause);
            }
          })
          .finally(() => owner.itemEnd(url));
      }
      if(schedule)schedule(start);
      else start();
      return texture;
    },
  };
}
