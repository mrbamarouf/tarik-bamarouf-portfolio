import * as T from "three";
import { takeImage, demandOpeningLayer, startupAsset, retryAsset } from "./startupAssets";


type Upgrade = () => Promise<(() => void) | undefined>;
const retries=new WeakMap<T.LoadingManager,Map<string,()=>void>>();
export function retryTexture(manager:T.LoadingManager,url:string) {
  const jobs=retries.get(manager),retry=jobs?.get(url);
  if(!retry)return false;
  jobs!.delete(url);retry();return true;
}
const upgrades = new WeakMap<T.LoadingManager, Upgrade[]>();

// The opening gate uses appropriately sized mip levels. Prepare the original
// textures concurrently once the first frame is available, then upload just
// one completed texture per render so movement remains responsive.
export function textureUpgrades(manager: T.LoadingManager, wake: () => void, activity?:T.LoadingManager) {
  const queue: Upgrade[] = [];
  const ready: (() => void)[] = [];
  upgrades.set(manager, queue);
  let loading = 0, completed = 0, stopped = false, nextUpload=0;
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
      upgrades.delete(manager);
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
    cancel?: AbortSignal,
    master?: string,
  ): T.Texture;
};

// Main-thread rendering can use HTML images. The worker needs a decoded
// ImageBitmap with the same orientation and alpha treatment as WebGL upload.
export function textureLoader(manager?: T.LoadingManager, schedule?: (start: () => void) => void, measureStartup = Boolean(manager)): Loader {
  return {
    load(url, ready, _progress, error, cancel, master) {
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
        const signal = cancel ?? owner.abortController.signal;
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
                // ImageBitmap ignores UNPACK_FLIP_Y_WEBGL. Apply the orientation
                // exactly once here, or at upload for an HTMLImageElement.
                const decoding=Promise.resolve().then(()=>createImageBitmap(blob,options));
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
          const loaded=await startupAsset(url,async response=>{
            const preview=response.headers.get("x-city-preview")==="1";
            if(preview&&!queue)throw Error("Full texture required for this address");
            const prepared=!texture.premultiplyAlpha && await takeImage(url,response);
            return {image:prepared||await decode(response),preview};
          },signal,master);
          const {image,preview}=loaded;
          if (disposed||signal.aborted) { close(image); return; }
          texture.flipY=!(typeof ImageBitmap!=="undefined" && image instanceof ImageBitmap);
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
                texture.flipY=!(typeof ImageBitmap!=="undefined" && full instanceof ImageBitmap);
                texture.source = new T.Source(full);
                texture.addEventListener("dispose", onDispose);
                texture.needsUpdate = true;
                close(previous);
                ready?.(texture);
              };
            };
            queue.push(job);
          }
        })()
          .catch(cause => {
            if (!disposed) {
              const jobs=retries.get(owner)??new Map<string,()=>void>();
              if(!cancel){jobs.set(url,start);retries.set(owner,jobs)}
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
