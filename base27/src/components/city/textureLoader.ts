import * as T from "three";
import { startupFetch } from "./startupAssets";

type Upgrade = () => Promise<(() => void) | undefined>;
const upgrades = new WeakMap<T.LoadingManager, Upgrade[]>();

// The opening gate uses appropriately sized mip levels. Prepare the original
// textures concurrently once the first frame is available, then upload just
// one completed texture per render so movement remains responsive.
export function textureUpgrades(manager: T.LoadingManager, wake: () => void) {
  const queue: Upgrade[] = [];
  const ready: (() => void)[] = [];
  upgrades.set(manager, queue);
  let loading = 0, completed = 0, stopped = false;
  function pump() {
    while (!stopped && loading + ready.length < 2 && queue.length) {
      const job = queue.shift()!;
      loading++;
      void job().then(apply => {
        if (apply) {
          if (stopped) apply();
          else ready.push(apply);
        }
      }).catch(() => undefined).finally(() => {
        loading--;
        if (!stopped) wake();
      });
    }
  }
  return {
    flush() {
      if (ready.length) { ready.shift()!(); completed++; }
      pump();
      if (ready.length) wake();
    },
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
  ): T.Texture;
};

// Main-thread rendering can use HTML images. The worker needs a decoded
// ImageBitmap with the same orientation and alpha treatment as WebGL upload.
export function textureLoader(manager?: T.LoadingManager, schedule?: (start: () => void) => void): Loader {
  if (typeof document !== "undefined" && !schedule) return new T.TextureLoader(manager);
  return {
    load(url, ready, _progress, error) {
      const texture = new T.Texture();
      let disposed = false;
      function onDispose() {
        disposed = true;
        if (typeof ImageBitmap !== "undefined" && texture.image instanceof ImageBitmap)
          texture.image.close();
      }
      texture.addEventListener("dispose", onDispose);
      const owner=manager ?? T.DefaultLoadingManager;
      function start() {
        if (disposed) return;
        if (typeof document !== "undefined") {
          new T.ImageLoader(owner).load(url, image => {
            if (disposed) return;
            texture.image = image;
            texture.needsUpdate = true;
            ready?.(texture);
          }, undefined, error);
          return;
        }
        owner.itemStart(url);
        const transfer = performance.now();
        const signal = owner.abortController.signal;
        async function decode(response: Response, measure = true) {
          if (!response.ok) throw Error("Texture request failed: " + url);
          const blob = await response.blob();
          const fetched = performance.now();
          const image = await createImageBitmap(blob, {
            imageOrientation: "flipY",
            premultiplyAlpha: texture.premultiplyAlpha ? "premultiply" : "none",
            colorSpaceConversion: "none",
          });
          if (manager && measure) {
            performance.measure("city:asset-transfer", {start:transfer,end:fetched});
            performance.measure("city:asset-decode", {start:fetched,end:performance.now()});
          }
          return image;
        }
        void (async () => {
          let response = await startupFetch(url, signal);
          const preview = response.headers.get("x-city-preview") === "1";
          const queue = upgrades.get(owner);
          if (preview && !queue) response = await fetch(url, {signal});
          // Recover independently from a damaged packed image.
          const image = await decode(response).catch(cause => {
            if (signal.aborted || response.url) throw cause;
            return fetch(url, {signal}).then(decode);
          });
          if (disposed) { image.close(); return; }
          texture.image = image;
          texture.needsUpdate = true;
          ready?.(texture);
          if (preview && queue && !response.url) {
            queue.push(async () => {
              let full: ImageBitmap | undefined;
              for (let i=0; i<2 && !full && !signal.aborted; i++) {
                try { full = await decode(await fetch(url, {signal, priority:"low"}), false); }
                catch (cause) { if (i===1) throw cause; }
              }
              if (!full) return;
              const image = full;
              return () => {
                if (disposed || signal.aborted) { image.close(); return; }
                const previous = texture.image;
                // WebGL allocates immutable texture storage. Release the
                // old GPU allocation before changing dimensions, keeping
                // every material's existing Texture reference intact.
                texture.removeEventListener("dispose", onDispose);
                texture.dispose();
                texture.source = new T.Source(image);
                texture.addEventListener("dispose", onDispose);
                texture.needsUpdate = true;
                if (previous instanceof ImageBitmap) previous.close();
                ready?.(texture);
              };
            });
          }
        })()
          .catch(cause => {
            if (!disposed) {
              error?.(cause);
              owner.itemError(url);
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
