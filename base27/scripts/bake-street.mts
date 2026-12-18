import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { FloatType } from "three";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
// Offline asset compiler. Run with Node 24 and sharp available, then commit
// the versioned resources and manifest together. No native code on the site.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { signSize } from "../src/components/city/signSize.ts";
import { rooms } from "../src/components/city/exposures5.ts";
const require = createRequire(import.meta.url);
const sharp = require("sharp");
const { projects } = require("../PORTFOLIO_2027_INVENTORY.json");
const dir = "public/walk/baked";
mkdirSync(dir, { recursive: true });
function save(name: string, data: Buffer, extension = "webp") {
  const sum = createHash("sha256").update(data).digest("hex").slice(0, 12);
  const file = name + "-" + sum + "." + extension;
  writeFileSync(dir + "/" + file, data);
  return "/walk/baked/" + file;
}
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
  data: Uint8Array,
  w: number,
  h: number,
  width: number,
  height: number,
  depth: number,
  bold: boolean,
) {
  const scale = w / width;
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
  const tol = (0.34 / scale) ** 2;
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

  // Millimetre fractions in local metres. All attributes stay packed on GPU.
  if (vertices.length / 3 > 65535 || vertices.some((x) => Math.abs(x) >= 4))
    throw Error("steel range");
  const position = Int16Array.from(vertices, (x) => Math.round(x * 8192));
  const normal = Int8Array.from(normals, (x) => Math.round(x * 127));
  const color = Uint8Array.from(colors, (x) => Math.round(x * 255));
  const index = Uint16Array.from(indices);
  // Transpose the lanes before deflating. Adjacent positions are correlated
  // and almost all triangle offsets repeat along each extruded loop.
  const count = vertices.length / 3;
  const bytes = Buffer.alloc(count * 20);
  let at = 0;
  for (const [array, stride] of [
    [position, 6],
    [normal, 3],
    [color, 3],
    [index, 24],
  ] as const) {
    const src = Buffer.from(array.buffer);
    for (let i = 0; i < stride; i++) {
      let prev = 0;
      for (let j = i; j < src.length; j += stride) {
        bytes[at++] = src[j] - prev;
        prev = src[j];
      }
    }
  }
  return { count, bytes };
}

async function trim(project: { crop: number[]; logo: string; slug: string }) {
  const { crop, logo, slug } = project;
  const master = sharp(logo);
  const { width, height } = await master.metadata();
  const [left, top, w, h] = crop.map((v: number, i: number) =>
    Math.round(v * (crop[2] > 1 ? 1 : i % 2 ? height : width)),
  );
  const out = await master
    .extract({ left, top, width: w, height: h })
    .toColourspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer();
  const rgba = new Uint8ClampedArray(out.buffer, out.byteOffset, out.length);
  let x = 0,
    y = 0,
    cw = w,
    ch = h;
  if (slug === "circle-section") {
    const i = (Math.floor(h * 0.1) * w + Math.floor(w * 0.1)) * 4;
    const [r, g, b] = rgba.subarray(i, i + 3);
    if (r < b + 100) throw Error("Circle ink sample");
    for (let j = 0; j < out.length; j += 4) {
      const coverage = rgba[j + 3] * Math.min(1, (255 - rgba[j + 2]) / (255 - b));
      rgba[j + 3] = coverage < 5 ? 0 : coverage;
      rgba[j] = r;
      rgba[j + 1] = g;
      rgba[j + 2] = b;
    }
  } else if (slug === "couture-experience") {
    let right = 0,
      bottom = 0;
    x = w;
    y = h;
    for (let i = 0; i < out.length; i += 4) {
      const v = Math.min(1, Math.max(0, (rgba[i] - 28) / 104));
      const a = v * v * (3 - 2 * v);
      rgba[i + 3] = 255 * a;
      if (a > 0 && a < 1) for (let k = 0; k < 3; k++) rgba[i + k] /= Math.max(0.58, a);
      if (a < 0.1) continue;
      const u = (i / 4) % w,
        t = Math.floor(i / 4 / w);
      x = Math.min(x, u);
      right = Math.max(right, u);
      y = Math.min(y, t);
      bottom = Math.max(bottom, t);
    }
    cw = right - x + 1;
    ch = bottom - y + 1;
  }
  const pad = Math.max(4, Math.ceil(Math.max(cw, ch) * 0.014));
  const input = await sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left: x, top: y, width: cw, height: ch })
    .extend({ left: pad, top: pad, right: pad, bottom: pad, background: "#0000" })
    .webp({ lossless: true, effort: 5 })
    .toBuffer();
  return { input, ratio: cw / ch, uScale: (cw + 2 * pad) / cw, vScale: (ch + 2 * pad) / ch };
}

// Independent gutters around every tile keep oblique mip samples in bounds.
function sheet(size: number, alpha: boolean) {
  let x = 8,
    y = 8,
    row = 0;
  const tiles: { input: Buffer; left: number; top: number }[] = [];
  return {
    async add(file: string | Buffer, side: number) {
      const { data, info } = await sharp(file)
        .resize(side, side, { fit: "inside", withoutEnlargement: true })
        .extend({ left: 8, right: 8, top: 8, bottom: 8, extendWith: "copy" })
        .png()
        .toBuffer({ resolveWithObject: true });
      if (x + info.width > size) {
        x = 8;
        y += row;
        row = 0;
      }
      if (y + info.height > size) throw Error("atlas overflow");
      const rect = [x + 8, size - y - info.height + 8, info.width - 16, info.height - 16].map(
        (i) => i / size,
      );
      tiles.push({ input: data, left: x, top: y });
      x += info.width;
      row = Math.max(row, info.height);
      return rect;
    },
    async finish(name: string) {
      const canvas = sharp({
        create: { width: size, height: size, channels: 4, background: alpha ? "#0000" : "#000" },
      }).composite(tiles);
      return save(name, await canvas.webp(alpha ? { lossless: true } : { quality: 78 }).toBuffer());
    },
  };
}
const fronts = sheet(1536, true),
  interiors = sheet(1536, false);
const bays: Record<string, object> = {},
  sheets: Record<string, number[]> = {};
const steel: Buffer[] = [];
let offset = 0;
for (const [name] of Object.values(rooms)) {
  if (!sheets[name]) sheets[name] = await interiors.add("public/walk/v5/" + name + ".webp", 312);
}
for (const project of projects) {
  const { slug, id, walk } = project;
  const { input, ratio, uScale, vScale } = await trim(project);
  const bold = ["circle-section", "sip", "ex-events-exhibitions"].includes(slug);
  const { logoWidth, logoHeight } = signSize(slug, walk.at === 252 ? "venue" : walk.zone);
  const width = Math.min(logoWidth, logoHeight * ratio),
    height = width / ratio;
  const depth = bold
    ? Math.max(0.072, Math.min(0.112, width * 0.028))
    : Math.max(0.022, Math.min(0.041, width * 0.012));
  const { data, info } = await sharp(input)
    .resize(1152, 1152, { fit: "inside", withoutEnlargement: true })
    .extend({ left: 1, top: 1, right: 1, bottom: 1, background: "#0000" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { count, bytes } = foldedSteel(
    data,
    info.width - 2,
    info.height - 2,
    width * uScale,
    height * vScale,
    depth,
    bold,
  );
  if (!count) throw Error(slug);
  const face = save(slug, input);
  // Constrain only unusually large masters on mobile GPUs. Never resize on scroll.
  const meta = await sharp(input).metadata();
  const span = Math.max(meta.width, meta.height);
  const limit = Math.min(2048, Math.floor(span * Math.sqrt(1550000 / (meta.width * meta.height))));
  const compact =
    span <= limit
      ? face
      : save(
          slug + "-mobile",
          await sharp(input)
            .resize(limit, limit, { fit: "inside" })
            .webp({ lossless: true })
            .toBuffer(),
        );
  steel.push(bytes);
  const rect = await fronts.add(input, 288);
  const side = "public/district/i" + (id - 1);
  const day = await interiors.add(side + ".webp", 176),
    night = await interiors.add(side + "-night.webp", 176);
  bays[slug] = {
    face,
    compact,
    offset,
    rect,
    count,
    bold,
    depth,
    ratio,
    uScale,
    vScale,
    room: sheets[rooms[slug][0]],
    day,
    night,
  };
  offset += bytes.length;
  console.log(slug, count, input.length, bytes.length);
}
// Integrate in linear light before RGBE packing. PMREM uses these radiances
// for specular lighting only; the sky, water and street are separate geometry.
const source = readFileSync("public/materials/venice_sunset-hdri.hdr");
const env = new HDRLoader()
  .setDataType(FloatType)
  .parse(source.buffer.slice(source.byteOffset, source.byteOffset + source.length));
const w = env.width / 2,
  h = env.height / 2;
const rgbe = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const pos = (y * w + x) * 4;
    const a = (y * w * 4 + x * 2) * 4,
      b = a + w * 8;
    const pixel = [0, 1, 2].map(
      (i) => (env.data[a + i] + env.data[a + i + 4] + env.data[b + i] + env.data[b + i + 4]) * 0.25,
    );
    const power = Math.ceil(Math.log2(Math.max(...pixel, 0.000001)));
    for (let i = 0; i < 3; i++) rgbe[pos + i] = Math.round((pixel[i] * 255) / 2 ** power);
    rgbe[pos + 3] = power + 128;
  }
const header = Buffer.from("#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y " + h + " +X " + w + "\n");
const sky = save("radiance", Buffer.concat([header, rgbe]), "hdr");
const materials: Record<string, string> = {};
for (const [base, key, res] of [
  ["pavement_02", "nor_gl", 1024],
  ["pavement_02", "arm", 768],
  ["wood_table_001", "arm", 768],
  ["wood_table_001", "nor_gl", 1024],
  ["stone_wall_03", "nor_gl", 768],
] as const) {
  const id = base + "-" + key;
  materials[id] = save(
    id,
    await sharp("public/materials/" + id + ".jpg")
      .resize(res)
      .webp({ quality: 89, effort: 6, smartSubsample: true })
      .toBuffer(),
  );
}
const marks = await fronts.finish("marks"),
  windows = await interiors.finish("rooms");
const metal = save("relief", gzipSync(Buffer.concat(steel), { level: 9 }), "bin");
writeFileSync(
  "src/components/city/streetMaps.json",
  JSON.stringify({ marks, windows, metal, sky, materials, bays }, null, 2) + "\n",
);
