import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Entry } from "./collection";
import type { Palette } from "./architecture";

// Trim before downsampling. In particular, the large transparent margins in
// several originals must not count against the texture budget.
export function prepareMark(entry: Entry, texture: T.Texture, limit: number, anisotropy: number) {
  const image = texture.image as HTMLImageElement;
  const [x, y, w, h] = entry.crop;
  const sx = w <= 1 ? image.width : 1,
    sy = h <= 1 ? image.height : 1;
  const s = Math.min(1, limit / Math.max(w * sx, h * sy));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * sx * s);
  canvas.height = Math.round(h * sy * s);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, x * sx, y * sy, w * sx, h * sy, 0, 0, canvas.width, canvas.height);
  if (entry.slug === "couture-experience") {
    // Only this wordmark has a photographic black background.
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rgba = pixels.data;
    for (let i = 0; i < rgba.length; i += 4) {
      const a = T.MathUtils.smoothstep(rgba[i], 28, 132);
      rgba[i + 3] = 255 * a;
      if (a > 0 && a < 1) for (let j = 0; j < 3; j++) rgba[i + j] /= Math.max(0.58, a);
    }
    ctx.putImageData(pixels, 0, 0);
  }
  texture.image = canvas;
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return (w * sx) / (h * sy);
}

export function nameplate(entry: Entry, m: Palette, color: number) {
  const foil = new T.MeshBasicMaterial({
    transparent: true,
    fog: false,
    toneMapped: false,
    depthWrite: false,
  });
  // Preserve the original color on the face. A narrow directional bevel uses
  // the real alpha contour, including fine Arabic strokes and letter counters.
  foil.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      vec4 ink = texture2D(map, vMapUv, -.45);
      float edge = dFdx(ink.a)*.22 + dFdy(ink.a)*.43;
      ink.rgb = mix(ink.rgb, vec3(1.,.96,.85), max(0.,-edge)) * (1.-max(0.,edge));
      diffuseColor *= ink;
    `,
    );
  };
  const face = new T.PlaneGeometry();
  const back = new T.MeshBasicMaterial({
    color: 0x251c15,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
  });
  const logo = new T.Mesh(face, foil);
  logo.renderOrder = 4;
  const rim = new T.Mesh(face, back);
  rim.renderOrder = 3;
  logo.add(rim);
  const brand = logo.clone();
  const mount = new T.Group();
  mount.visible = logo.visible = brand.visible = false;
  const material = m.signage.clone();
  material.color.setHex(color);
  material.onBeforeCompile = m.signage.onBeforeCompile;
  const edge = m.metal.clone();
  edge.onBeforeCompile = m.metal.onBeforeCompile;
  edge.color.setHex(entry.accent);
  edge.metalness = 0.64;
  edge.roughness = 0.26;
  const shape = new RoundedBoxGeometry(1, 1, 1, 2, 0.072);
  const body = new T.Mesh(shape, material),
    trim = new T.Mesh(shape, edge);
  body.receiveShadow = true;
  mount.add(trim, body, brand);
  const hangers = [-1, 1].map((side) => {
    const rod = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 1, 8), edge);
    const stud = new T.Mesh(new T.SphereGeometry(0.019, 12, 8), edge);
    mount.add(rod, stud);
    return { side, rod, stud };
  });
  function fit(ratio: number, width: number) {
    const outer = Math.min(width, ratio * 3.11);
    logo.scale.set(outer, outer / ratio, 1);
    rim.position.set(-0.013 / outer, (-0.026 * ratio) / outer, -0.064);
    const w = Math.min(3.88, ratio),
      h = w / ratio;
    brand.scale.set(w, h, 1);
    brand.children[0].position.set(-0.004 / w, -0.009 / h, -0.022);
    const plateWidth = w + 0.37,
      plateHeight = h + 0.19;
    body.scale.set(plateWidth, plateHeight, 0.086);
    body.position.z = -0.074;
    trim.scale.set(plateWidth + 0.046, plateHeight + 0.042, 0.112);
    trim.position.z = -0.112;
    for (const { side, rod, stud } of hangers) {
      const x = side * (plateWidth / 2 - 0.095);
      rod.position.set(x, 5, -0.095);
      rod.scale.y = 10;
      stud.position.set(x, 0, -0.029);
    }
  }
  function apply(map: T.Texture | null) {
    foil.map = back.map = map;
    foil.needsUpdate = back.needsUpdate = true;
    logo.visible = brand.visible = !!map;
  }
  return { logo, brand, mount, fit, apply };
}
