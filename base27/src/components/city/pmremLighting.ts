import * as T from "three";
import { startupFetch } from "./startupAssets";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

// This is the unchanged Three r182 PMREM CubeUV texture, including every
// roughness level. The signed deltas below operate on half-float bit patterns.
const source = "/walk/baked/radiance-54326a247e10.hdr";
const cache = "/walk/baked/lighting-24b10dc1f609.bin";
const width = 384,
  height = 512,
  pixels = width * height;

async function fromCache(signal: AbortSignal) {
  const res = await startupFetch(cache, signal);
  if (!res.ok) throw new Error("Missing PMREM");
  const bytes =
    res.body && typeof DecompressionStream !== "undefined"
      ? new Uint8Array(
          await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(),
        )
      : gunzipSync(new Uint8Array(await res.arrayBuffer()));
  if (bytes.length !== pixels * 8) throw new Error("Incomplete PMREM");
  const words = new Uint16Array(pixels * 4);
  for (let channel = 0; channel < 4; channel++) {
    let previous = 0;
    for (let i = 2 * channel * pixels, j = channel; j < words.length; i++, j += 4) {
      const value = bytes[i] | (bytes[i + pixels] << 8);
      previous += (value >>> 1) ^ -(value & 1);
      words[j] = previous;
    }
  }
  for (let j = 0; j < words.length; j += 4) {
    words[j] += words[j + 1];
    words[j + 2] += words[j + 1];
  }
  const tex = new T.DataTexture(words, width, height, T.RGBAFormat, T.HalfFloatType);
  tex.mapping = T.CubeUVReflectionMapping;
  tex.colorSpace = T.LinearSRGBColorSpace;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

// Hold the same loading barrier through both the fast path and HDR fallback.
export async function loadLighting(
  manager: T.LoadingManager,
  url: string,
  signal: AbortSignal,
  ready: (texture: T.Texture) => void,
) {
  manager.itemStart(url);
  try {
    let texture: T.Texture | undefined;
    if (url === source && T.REVISION === "182") {
      texture = await fromCache(signal).catch(() => undefined);
    }
    if (!texture && !signal.aborted) {
      texture = await new HDRLoader().loadAsync(url);
      texture.mapping = T.EquirectangularReflectionMapping;
    }
    if (signal.aborted) texture?.dispose();
    else if (texture) ready(texture);
  } catch {
    if (!signal.aborted) manager.itemError(url);
  } finally {
    manager.itemEnd(url);
  }
}
