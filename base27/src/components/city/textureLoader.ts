import * as T from "three";
import { startupFetch } from "./startupAssets";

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
      texture.addEventListener("dispose", () => {
        disposed = true;
        if (typeof ImageBitmap !== "undefined" && texture.image instanceof ImageBitmap)
          texture.image.close();
      });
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
        void startupFetch(url, owner.abortController.signal)
          .then(response => {
            if (!response.ok) throw Error("Texture request failed: " + url);
            return response.blob();
          })
          .then(async blob => {
            const fetched = performance.now();
            const image = await createImageBitmap(blob, {
              imageOrientation: "flipY",
              premultiplyAlpha: texture.premultiplyAlpha ? "premultiply" : "none",
              colorSpaceConversion: "none",
            });
            if (manager) {
              performance.measure("city:asset-transfer", {start:transfer,end:fetched});
              performance.measure("city:asset-decode", {start:fetched,end:performance.now()});
            }
            if (disposed) {
              image.close();
              return;
            }
            texture.image = image;
            texture.needsUpdate = true;
            ready?.(texture);
          })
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
