import * as T from "three";
import { getProjectImageMetadata } from "@/lib/projectImages";
import { imagesOf, type Entry } from "./collection";
import type { Palette } from "./architecture";

// Keep just the current work and its neighbors on the GPU.
const layouts = {
  fan: [-0.64, 0.105, 0.87, 0.46],
  curve: [-0.93, 0.074, 0.84, 0.43],
  suite: [-1.29, 0.1, 0.89, 0.42],
  stage: [0, 0, 0.79, 0.16],
  float: [0, 0, 0.87, 0.44],
  solo: [0, 0, 0.98, 0],
  niche: [0.24, -0.04, 0.83, 0.6],
  stack: [0.64, -0.08, 0.82, 0.38],
} as const;
export function exhibition(entry: Entry, host: T.Group, m: Palette) {
  const screens = imagesOf(entry.study),
    n = screens.length;
  const loader = new T.TextureLoader();
  const plane = new T.PlaneGeometry(),
    slab = new T.BoxGeometry();
  function mount(i: number) {
    const src = screens[i].image;
    const group = new T.Group();
    const face = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }),
    );
    const rail = new T.Mesh(slab, m.metal.clone());
    rail.material.color.setHex(entry.accent);
    const bevel = new T.Mesh(slab, m.warm);
    rail.position.z = -0.121;
    bevel.position.z = -0.036;
    const pedestal = new T.Mesh(slab, rail.material);
    const strip = new T.Mesh(slab, m.warm);
    const base = new T.Mesh(slab, rail.material);
    const glow = new T.Mesh(plane, m.aura);
    group.add(rail, bevel, face, pedestal, strip, base, glow);
    group.visible = false;
    host.add(group);
    const md = getProjectImageMetadata(src);
    const set = md?.srcSet?.split(", ").map((v) => v.split(" ")[0]);
    const optimized = set?.[1] ?? set?.[0] ?? src;
    let disposed = false,
      ratio = 0;
    function request(path: string) {
      loader.load(
        path,
        (tex) => {
          if (disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = T.SRGBColorSpace;
          tex.anisotropy = 4;
          const { width, height } = tex.image;
          ratio = width / height;
          const factor = 2048 / Math.max(width, height);
          if (factor < 1) {
            const small = document.createElement("canvas");
            small.width = Math.round(width * factor);
            small.height = Math.round(height * factor);
            const context = small.getContext("2d");
            if (context) {
              context.imageSmoothingQuality = "high";
              context.drawImage(tex.image, 0, 0, small.width, small.height);
              (tex as T.Texture).image = small;
              tex.needsUpdate = true;
            }
          }
          face.material.map = tex;
          face.material.needsUpdate = true;
        },
        undefined,
        () => {
          if (path !== src) request(src);
        },
      );
    }
    request(optimized);
    return {
      group,
      layout(w: number, h: number) {
        group.visible = !!ratio;
        if (!ratio) return;
        const height = Math.min(h, w / ratio),
          width = height * ratio;
        face.scale.set(width, height, 1);
        rail.scale.set(width + 0.113, height + 0.113, 0.16);
        bevel.scale.set(width + 0.043, height + 0.043, 0.054);
        const drop = Math.max(0, group.position.y - height / 2 - 0.37);
        pedestal.position.set(0, -(height + drop) / 2, -0.196);
        const floating =
          entry.layout === "float" || entry.layout === "stack" || entry.layout === "stage";
        const sill =
          entry.style === "ribbon" || entry.style === "rotunda" || entry.style === "canopy";
        pedestal.visible = !floating && w > 2.1;
        pedestal.scale.set(width * (sill ? 0.54 : 0.93), drop + 0.02, 0.18);
        base.position.set(0, -height / 2 - 0.124, -0.116);
        base.scale.set(width + 0.113, 0.144, 0.25);
        glow.position.set(0, -height / 2 - 0.204, 0.033);
        glow.scale.set(width * 1.22, 0.34, 1);
        strip.position.set(0, -height / 2 - 0.18, 0.016);
        strip.scale.set(width + 0.1, 0.028, 0.038);
      },
      dispose() {
        disposed = true;
        host.remove(group);
        face.material.map?.dispose();
        face.material.dispose();
        rail.material.dispose();
      },
    };
  }
  // Shallow rooms use a single screen to avoid intersections with foreground architecture.
  const sideDisplay = [
    "rotunda",
    "fins",
    "ribbon",
    "spectrum",
    "shutter",
    "twin",
    "circuit",
  ].includes(entry.style);
  const panels = new Map<number, ReturnType<typeof mount>>();
  let current = -1;
  const [offset, yaw, span, tilt] = layouts[entry.layout];
  return {
    update(index: number, aspect: number, fov: number, dt: number, reduced: boolean) {
      const age = current < 0 || reduced ? 1 : 1 - Math.exp(-13 * dt);
      const order = [index];
      if (n > 1) order.push((index + 1) % n);
      if (n > 2) order.push((index + n - 1) % n);
      if (index !== current) {
        for (const [i, panel] of panels)
          if (!order.includes(i)) {
            panel.dispose();
            panels.delete(i);
          }
        for (const i of order) if (!panels.has(i)) panels.set(i, mount(i));
        current = index;
      }
      const portrait = aspect < 0.9;
      const base = entry.layout === "float" ? -9.87 : -10.55;
      const width = 2 * (-3.2 - base) * Math.tan((fov * Math.PI) / 360) * aspect;
      const w = portrait
        ? width *
          (["fold", "court", "cliff", "prism", "library", "exchange"].includes(entry.style)
            ? 0.827
            : 0.866)
        : Math.min(8.16, width * 0.718) * span;
      const h = portrait ? 4.36 : Math.min(4.12, (width / aspect) * 0.538);
      for (const [k, i] of order.entries()) {
        const frame = panels.get(i)!,
          side = k === 1 ? 1 : k === 2 ? -1 : 0;
        const x =
          aspect < 1.36 ? 0 : (sideDisplay ? offset : offset * 0.52) * Math.min(1, width / 12);
        const xx = k ? (w / 2 + 1.32) * side + x : x;
        const yy =
          3.19 + (entry.layout === "stack" ? side * 0.65 : entry.layout === "float" ? 0.33 : 0);
        const show =
          !k ||
          (!portrait &&
            tilt > 0 &&
            Math.abs(xx) + 1.04 < Math.min(5.43, width * 0.492) &&
            sideDisplay);
        const obj = frame.group;
        const f = obj.visible && show ? age : 1;
        obj.position.lerp(new T.Vector3(xx, yy, k ? base - 0.26 : base), f);
        obj.rotation.y = T.MathUtils.lerp(obj.rotation.y, k ? -side * tilt : portrait ? 0 : yaw, f);
        frame.layout(k ? 2.04 : w, k ? 3.27 : h);
        if (!show) obj.visible = false;
      }
      return panels.get(index)?.group.visible;
    },
    dispose() {
      for (const p of panels.values()) p.dispose();
      plane.dispose();
      slab.dispose();
    },
  };
}
