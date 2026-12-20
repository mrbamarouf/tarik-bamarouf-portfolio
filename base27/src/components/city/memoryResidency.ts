import * as T from "three";

// Only the GPU copy is disposable here. Canvas-backed signs remain available
// for a reversal at native resolution, with no new fetch or decode.
export function canvasResidency(scene: T.Scene, renderer: T.WebGLRenderer) {
  const byMaterial = new Map<T.Material, T.CanvasTexture[]>();
  const active = new Map<T.CanvasTexture, number>();
  const falloffs = new Map<string, T.CanvasTexture>();
  let tick = 0;
  const index=(root:T.Object3D)=>root.traverse((node) => {
    const material = (node as T.Mesh).material;
    if (!material) return;
    for (const mat of Array.isArray(material) ? material : [material]) {
      if (byMaterial.has(mat)) continue;
      const textures: T.CanvasTexture[] = [];
      for (const [key, value] of Object.entries(mat)) {
        if (!(value instanceof T.CanvasTexture)) continue;
        if (value.name === "district-falloff") {
          const shared = falloffs.get(value.name);
          if (shared) Reflect.set(mat, key, shared);
          else falloffs.set(value.name, value);
          continue;
        }
        textures.push(value);
      }
      if (textures.length) byMaterial.set(mat, textures);
    }
  });
  index(scene);
  function sweep() {
    const list = renderer.renderLists.get(scene, 0);
    ++tick;
    for (const batch of [list.opaque, list.transparent, list.transmissive]) {
      for (const item of batch) {
        const textures = byMaterial.get(item.material);
        if (textures) for (const texture of textures) active.set(texture, tick);
      }
    }
    // Keep a grace interval so the frustum edge cannot churn allocations.
    if (tick % 3 === 0)
      for (const [texture, last] of active) {
        if (tick - last < 80) continue;
        active.delete(texture);
        texture.dispose();
        break;
      }
  }
  return Object.assign(sweep,{index});
}
