import * as T from "three";

type Loader = {
  load(
    url: string,
    ready?: (texture: T.Texture) => void,
    progress?: (event: ProgressEvent) => void,
    error?: (cause: unknown) => void,
  ): T.Texture;
};

// Main-thread rendering can use HTML images. The worker needs a decoded
// ImageBitmap with the same orientation and alpha treatment as WebGL upload.
export function textureLoader(manager?: T.LoadingManager): Loader {
  if (typeof document !== "undefined") return new T.TextureLoader(manager);
  return {
    load(url, ready, _progress, error) {
      const texture = new T.Texture<ImageBitmap>();
      let disposed = false;
      texture.addEventListener("dispose", () => {
        disposed = true;
        texture.image?.close();
      });
      // Start I/O immediately. Three reads the alpha mode at decode time, after
      // the caller has configured the texture returned below.
      const decoder = new T.ImageBitmapLoader(manager);
      decoder.setOptions({
        imageOrientation: "flipY",
        get premultiplyAlpha(): PremultiplyAlpha {
          return texture.premultiplyAlpha ? "premultiply" : "none";
        },
      });
      decoder.load(
        url,
        (image) => {
          if (disposed) return image.close();
          texture.image = image;
          texture.needsUpdate = true;
          ready?.(texture);
        },
        undefined,
        error,
      );
      return texture;
    },
  };
}
