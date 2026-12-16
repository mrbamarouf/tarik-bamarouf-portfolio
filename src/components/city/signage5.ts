import * as T from "three";
import type { Entry } from "./collection";

type Shop = {
  group: T.Group;
  anchor: T.Vector3;
  logoWidth: number;
  logoHeight: number;
};

// Trace the original alpha contour. Each edge crossing belongs to its two
// neighbouring cells. Sharing it keeps curved returns and counters watertight.
const crossings = [
  [],
  [3, 0],
  [0, 1],
  [3, 1],
  [1, 2],
  [3, 0, 1, 2],
  [0, 2],
  [3, 2],
  [2, 3],
  [2, 0],
  [0, 1, 2, 3],
  [2, 1],
  [1, 3],
  [1, 0],
  [0, 3],
  [],
];
function foldedSteel(
  source: HTMLCanvasElement,
  width: number,
  height: number,
  depth: number,
  bold: boolean,
) {
  // Make the contour at metalwork scale. Fine print on the front always
  // uses the full artwork. The clear border closes even a tightly cropped C.
  const grid = document.createElement("canvas");
  const scale =
    Math.min(bold ? 800 : 672, Math.max(source.width, source.height)) / Math.max(width, height);
  const w = Math.max(1, Math.round(width * scale)),
    h = Math.max(1, Math.round(height * scale));
  grid.width = w + 2;
  grid.height = h + 2;
  const ctx = grid.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 1, 1, w, h);
  const data = ctx.getImageData(0, 0, w + 2, h + 2).data;
  const stride = w + 2;
  const ids = new Uint32Array(2 * stride * (h + 2));
  const points: number[] = [],
    next: number[] = [];
  function corner(cell: number, edge: number) {
    const start = cell + (edge === 1 ? 1 : edge === 2 ? stride : 0);
    const vertical = edge & 1;
    const id = start * 2 + vertical;
    if (ids[id]) return ids[id] - 1;
    const a = data[start * 4 + 3];
    const b = data[(start + (vertical ? stride : 1)) * 4 + 3];
    const t = (127.5 - a) / (b - a);
    const x = (start % stride) - 0.5 + (vertical ? 0 : t);
    const y = Math.floor(start / stride) - 0.5 + (vertical ? t : 0);
    const index = points.length / 2;
    ids[id] = index + 1;
    points.push((x / w - 0.5) * width, (0.5 - y / h) * height);
    return index;
  }

  for (let y = 0; y <= h; y++) {
    for (let x = 0; x <= w; x++) {
      const i = x + y * stride,
        p = i * 4 + 3,
        q = p + stride * 4;
      const bits =
        (data[p] >> 7) |
        ((data[p + 4] >> 7) << 1) |
        ((data[q + 4] >> 7) << 2) |
        ((data[q] >> 7) << 3);
      if (bits === 0 || bits === 15) continue;
      const edges = crossings[bits];
      for (let k = 0; k < edges.length; k += 2) {
        const a = corner(i, edges[k]),
          b = corner(i, edges[k + 1]);
        next[a] = b;
      }
    }
  }
  // Compress the closed traces to a fraction of a contour pixel. Long straight
  // sections of a wordmark then cost two endpoints, even on a Retina display.
  const vertices: number[] = [],
    colors: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  const lip = Math.min(depth * 0.22, (bold ? 1.64 : 0.55) / scale);
  const tol = (0.38 / scale) ** 2;
  for (let i = 0; i < next.length; i++) {
    if (next[i] < 0) continue;
    const loop: number[] = [];
    let cursor = i;
    do {
      loop.push(cursor * 2);
      const saved = next[cursor];
      next[cursor] = -1;
      cursor = saved;
    } while (cursor !== i);
    loop.push(loop[0]);
    const path: number[] = [];
    function fit(start: number, end: number) {
      const a = loop[start],
        b = loop[end];
      const x = points[a],
        y = points[a + 1];
      const dx = points[b] - x,
        dy = points[b + 1] - y;
      const den = dx * dx + dy * dy || 1;
      let error = tol,
        split = 0;
      for (let j = start + 1; j < end; j++) {
        const m = loop[j],
          u = points[m] - x,
          v = points[m + 1] - y;
        const t = Math.min(1, Math.max(0, (u * dx + v * dy) / den));
        const d = (u - t * dx) ** 2 + (v - t * dy) ** 2;
        if (d > error) {
          split = j;
          error = d;
        }
      }
      if (split) {
        fit(start, split);
        fit(split, end);
      } else path.push(a);
    }
    fit(0, loop.length - 1);
    const n = path.length;
    if (n < 3) continue;
    const base = vertices.length / 3;
    for (let k = 0; k < n; k++) {
      const prev = path[(k + n - 1) % n],
        index = path[k],
        after = path[(k + 1) % n];
      const x = points[index],
        y = points[index + 1];
      // Bisect the two unit tangents. Long straight runs no longer flatten
      // the normals of their neighbouring curves. A tiny rolled lip catches
      // the HDR light without outlining the front of the letter.
      const ax = x - points[prev],
        ay = y - points[prev + 1];
      const bx = points[after] - x,
        by = points[after + 1] - y;
      const la = Math.hypot(ax, ay) || 1,
        lb = Math.hypot(bx, by) || 1;
      const tx = ax / la + bx / lb,
        ty = ay / la + by / lb;
      const length = Math.hypot(tx, ty) || 1;
      const nx = ty / length,
        ny = -tx / length;
      const radius = Math.min(lip, la * 0.35, lb * 0.35);
      vertices.push(
        x,
        y,
        0.004,
        x + radius * nx,
        y + radius * ny,
        depth - lip,
        x,
        y,
        depth - 0.0003,
      );
      normals.push(nx, ny, 0, nx, ny, 0.12, nx * 0.41, ny * 0.41, 0.91);
      colors.push(0.13, 0.12, 0.1, 0.73, 0.71, 0.69, 1.0, 1.0, 1.0);
      for (let ring = 0; ring < 2; ring++) {
        const u = base + 3 * k + ring,
          v = base + 3 * ((k + 1) % n) + ring;
        indices.push(u, v, u + 1, u + 1, v, v + 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

// Use a software-backed crop for contour extraction. Reading back from the
// street's GPU queue here would interrupt scrolling as each new shop loads.
function prepareMark(
  entry: Entry,
  texture: T.Texture,
  original: boolean,
  limit: number,
  anisotropy: number,
) {
  const image = texture.image as HTMLImageElement | HTMLCanvasElement | ImageBitmap;
  const [left, top, w, h] = entry.crop;
  const normalized = w <= 1 && h <= 1;
  const sx = normalized ? image.width : 1,
    sy = normalized ? image.height : 1;
  const x = original ? left * sx : 0,
    y = original ? top * sy : 0;
  const sw = original ? w * sx : image.width,
    sh = original ? h * sy : image.height;
  // The bitmap decoder rounds the two dimensions independently. Use the
  // master's proportions even when this is a downsampled pre-cropped bitmap.
  let ratio = normalized ? sw / sh : w / h;
  const k = Math.min(1, limit / Math.max(sw, sh));
  const cw = Math.max(1, Math.round(sw * k)),
    ch = Math.max(1, Math.round(sh * k));
  // Allow the last antialiased pixels outside the catalogued crop, then
  // leave a clear gutter for mip filtering. At oblique views a clamped
  // opaque texel at the image boundary used to extend the letter's tip.
  const pad = Math.max(4, Math.ceil(Math.max(cw, ch) * 0.014));
  const bleed = original && !normalized ? 2 : 0;
  const canvas = document.createElement("canvas");
  canvas.width = cw + 2 * pad;
  canvas.height = ch + 2 * pad;
  let faceWidth = cw,
    faceHeight = ch;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    x - bleed,
    y - bleed,
    sw + 2 * bleed,
    sh + 2 * bleed,
    pad - (bleed * cw) / sw,
    pad - (bleed * ch) / sh,
    cw + (2 * bleed * cw) / sw,
    ch + (2 * bleed * ch) / sh,
  );
  // Only the Circle Section transparent PNG has white antialiasing around
  // its solid red lettering. Resolve it without keying other clients' whites.
  const circle = entry.slug === "circle-section";
  if (circle || entry.slug === "couture-experience") {
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rgba = pixels.data;
    if (circle) {
      // Sample inside the left-hand C to respect the image's colour profile.
      const index = ((pad + Math.floor(ch * 0.1)) * canvas.width + pad + Math.floor(cw * 0.1)) * 4;
      const r = rgba[index],
        g = rgba[index + 1],
        b = rgba[index + 2];
      if (r > b + 100)
        for (let i = 0; i < rgba.length; i += 4) {
          if (!rgba[i + 3]) continue;
          const coverage = rgba[i + 3] * Math.min(1, (255 - rgba[i + 2]) / (255 - b));
          rgba[i + 3] = coverage < 5 ? 0 : coverage;
          rgba[i] = r;
          rgba[i + 1] = g;
          rgba[i + 2] = b;
        }
    } else {
      // Couture's approved lettering is embedded in a dark hero photograph.
      let xmin = canvas.width,
        ymin = canvas.height,
        xmax = 0,
        ymax = 0;
      for (let i = 0; i < rgba.length; i += 4) {
        const a = T.MathUtils.smoothstep(rgba[i], 28, 132);
        rgba[i + 3] = 255 * a;
        if (a > 0 && a < 1) for (let j = 0; j < 3; j++) rgba[i + j] /= Math.max(0.58, a);
        if (a < 0.1) continue;
        const column = (i / 4) % canvas.width,
          row = Math.floor(i / 4 / canvas.width);
        xmin = Math.min(xmin, column);
        xmax = Math.max(xmax, column);
        ymin = Math.min(ymin, row);
        ymax = Math.max(ymax, row);
      }
      if (xmax > xmin && ymax > ymin) {
        faceWidth = xmax - xmin + 1;
        faceHeight = ymax - ymin + 1;
        ratio *= faceWidth / cw / (faceHeight / ch);
        canvas.width = faceWidth + 2 * pad;
        canvas.height = faceHeight + 2 * pad;
        ctx.putImageData(pixels, pad - xmin, pad - ymin);
      } else ctx.putImageData(pixels, 0, 0);
    }
    if (circle) ctx.putImageData(pixels, 0, 0);
  }
  texture.image = canvas;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return { ratio, uScale: canvas.width / faceWidth, vScale: canvas.height / faceHeight };
}
export function makeSign(shop: Shop, entry: Entry, night: { value: number }) {
  const sign = new T.Group();
  sign.name = "lettering:" + entry.slug;
  sign.visible = false;
  sign.position.copy(shop.anchor);
  sign.position.z -= 0.048;
  shop.group.add(sign);

  function install(texture: T.Texture, original: boolean, limit: number, anisotropy: number) {
    const circle = entry.slug === "circle-section";
    const bold = circle || entry.slug === "sip" || entry.slug === "ex-events-exhibitions";
    const gilded = entry.slug === "giraffe-travel-tourism" || entry.slug === "lily-home-spa";
    const { ratio, uScale, vScale } = prepareMark(entry, texture, original, limit, anisotropy);
    const canvas = texture.image as HTMLCanvasElement;

    // Filter premultiplied RGB and coverage together. Unassociate per sample
    // before linearising so fine strokes never pick up the colour of the matte.
    texture.colorSpace = T.NoColorSpace;
    texture.premultiplyAlpha = true;
    const width = Math.min(shop.logoWidth, shop.logoHeight * ratio);
    const height = width / ratio;
    const depth = bold
      ? T.MathUtils.clamp(width * 0.028, 0.072, 0.112)
      : T.MathUtils.clamp(width * 0.012, 0.022, 0.041);
    sign.scale.set(width, height, 1);
    const steel = new T.MeshStandardMaterial({
      color: gilded ? 0xeaba68 : bold ? 0xe9e8e1 : 0xb5afa5,
      metalness: 0.86,
      roughness: 0.23,
      envMapIntensity: 1.9,
      vertexColors: true,
    });
    const geometry = foldedSteel(canvas, width * uScale, height * vScale, depth, bold);
    const edges = new T.Mesh(geometry, steel);
    edges.scale.set(1 / width, 1 / height, 1);
    sign.add(edges);

    const face = new T.MeshStandardMaterial({
      map: texture,
      roughness: bold ? 0.24 : 0.29,
      metalness: bold ? 0.66 : 0.47,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      envMapIntensity: 1.35,
    });
    face.customProgramCacheKey = () => "mounted-metal-v6";
    face.onBeforeCompile = (shader) => {
      shader.uniforms.uNight = night;
      shader.uniforms.uWidth = { value: width };
      shader.fragmentShader =
        "uniform float uWidth, uNight;\n" +
        shader.fragmentShader
          .replace(
            "#include <map_fragment>",
            `
          vec4 coverage = texture2D(map,vMapUv,-.24);
          vec3 paint = clamp(coverage.rgb / max(coverage.a,0.0001),0.,1.);
          diffuseColor.rgb = sRGBTransferEOTF(vec4(paint,1.)).rgb;
          // A small coverage correction only on the transition, without
          // clipping gradients or closing the counters of narrow letters.
          float a = coverage.a;
          diffuseColor.a = a + .33 * a * (1. - a);
        `,
          )
          .replace(
            "#include <normal_fragment_maps>",
            `
          #include <normal_fragment_maps>
          // Sample across the cut edge in screen directions so the rolled
          // metal reflects the environment consistently as the camera turns.
          float roll = smoothstep(.52,.62,metalness);
          vec2 grad = vec2(dFdx(a), dFdy(a));
          if (roll > .5) {
            vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
            float span = clamp(.012 / max(uWidth * length(vec2(dx.x,dy.x)),.001),.88,2.4);
            grad = vec2(texture2D(map,vMapUv+dx*span).a - texture2D(map,vMapUv-dx*span).a,
                        texture2D(map,vMapUv+dy*span).a - texture2D(map,vMapUv-dy*span).a);
          }
          normal = normalize(normal - vec3(grad,0.) * mix(.21,.64,roll));
        `,
          )
          .replace(
            "#include <opaque_fragment>",
            `
          // Retain the varnish's moving HDR reflection and the mounted
          // downlights while keeping the original pigment readable at dusk.
          float cone = cos((vMapUv.x-.5)*uWidth*3.785);
          float wash = mix(.59,.67,uNight)+vMapUv.y*(.23+.1*cone);
          // A softly brushed reflection of the eave crosses the polished
          // face. Keep it restrained on artwork with its own metal shading.
          vec3 ray = reflect(-normalize(vViewPosition), normal);
          float band = vMapUv.y + .11*(vMapUv.x-.5) + .18*ray.y + .10*ray.x;
          float d = (band-.69)*10.;
          float glint = exp(-d*d);
          float sheen = .73 + .32*smoothstep(.49,.62,band)
                       + .17*(1.-smoothstep(.04,.35,band)) + .17*glint;
          float bevel = clamp(dot(grad,vec2(-.13,.22)), -.22, .22);
          vec3 reflected = min(outgoingLight,diffuseColor.rgb*.58+vec3(.12));
          vec3 pigment = diffuseColor.rgb * wash + reflected*.63;
          outgoingLight = pigment * mix(1.,sheen + bevel,mix(.36,1.,roll))
              + roll*(.072*glint + max(0.,bevel)*.7);
          outgoingLight /= 1. + .58*max(vec3(0.),outgoingLight-.78);
          #include <opaque_fragment>
        `,
          );
    };
    const front = new T.Mesh(new T.PlaneGeometry(uScale, vScale), face);
    front.position.z = depth;
    front.renderOrder = 6;
    sign.add(front);

    // A soft shadow on the cladding follows the cutouts, even under the
    // canopy where the street's directional light never reaches the wall.
    const shade = new T.MeshBasicMaterial({
      color: 0x0d0805,
      opacity: bold ? 0.74 : 0.56,
      transparent: true,
      depthWrite: false,
      map: texture,
    });
    shade.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
        float contact = texture2D(map,vMapUv,1.22).a;
        diffuseColor.a *= contact;
      `,
      );
    };
    const shadow = new T.Mesh(front.geometry, shade);
    shadow.position.set((0.24 * depth) / width, (-0.65 * depth) / height, 0.004);
    shadow.renderOrder = 3;
    sign.add(shadow);
    sign.visible = true;
  }
  function loadArtwork(
    loader: T.TextureLoader,
    limit: number,
    use: (texture: T.Texture, original: boolean) => void,
    failed: () => void,
  ) {
    const regular = () =>
      loader.load(entry.logo, (texture) => use(texture, true), undefined, failed);
    const [x, y, w, h] = entry.crop;
    // The largest master is 6400 x 4267. Decoding its HTMLImageElement into
    // a canvas blocks the scroll handler. Let the browser decode and crop
    // the compressed source asynchronously, then upload just the lettering.
    if (w * h < 2_000_000 || typeof createImageBitmap !== "function") {
      regular();
      return;
    }
    const scale = Math.min(1, limit / Math.max(w, h));
    void fetch(entry.logo)
      .then((response) => {
        if (!response.ok) throw new Error("Logo source unavailable");
        return response.blob();
      })
      .then((blob) =>
        createImageBitmap(blob, x, y, w, h, {
          resizeWidth: Math.round(w * scale),
          resizeHeight: Math.round(h * scale),
          resizeQuality: "high",
        }),
      )
      .then((bitmap) => {
        try {
          use(new T.Texture(bitmap), false);
        } finally {
          bitmap.close();
        }
      }, regular);
  }
  return { sign, install, loadArtwork };
}
