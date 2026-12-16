import * as T from "three";
import type { kit } from "./architecture";
import type { Finishes } from "./finishes4";
import { zoneAt, isVenue, type Plot } from "./road3";

type Tools = ReturnType<typeof kit>;
const both = [-1, 1];

// Only the floors above the shop are built here. Plot coordinates are local
// to each entrance, so the upper floors follow its actual street alignment.
export function upperStoreys(
  tools: Tools,
  m: Finishes,
  plot: Plot,
  top: number,
  upper: number,
  frame: number,
  brass: number,
  floors: number,
) {
  const id = plot.slug ?? "";
  if (isVenue(plot.at)) return;
  const zone = zoneAt(plot.at);
  if (zone === "al-balad") townhouse(tools, m, id, top, upper, Math.min(3, floors));
  if (zone === "waterfront") terrace(tools, m, id, top, upper, frame, brass);
  if (zone === "towers") offices(tools, m, id, top, upper, frame, brass, Math.max(7, floors));
}

function townhouse(k: Tools, m: Finishes, id: string, top: number, upper: number, floors: number) {
  const { box, put, beam } = k;
  // The larger dual bays belong to the shallow, one-storey roof apartments.
  const styles: Record<string, [number, number, number]> = {
    "circle-section": [3, 0xfff2d9, 0xbcdace],
    "tarta-de-amor": [4, 0xffe8c9, 0xffc49e],
    "opal-stones": [0, 0xe2d6bc, 0x74b6a4],
    "couture-experience": [5, 0xf0ecdc, 0xb4b6bd],
    "norx-paints": [2, 0xebd8be, 0x8aadc6],
    pakman: [1, 0xe7cdb7, 0xe8b391],
    "noor-bamarouf": [4, 0xf9dfce, 0xc68d6d],
  };
  const [style, lime, oak] = styles[id] ?? [1, 0xebdac3, 0xdda480];
  const carving = m.windowTypes[style];
  const pitch = 3.23;
  const height = pitch * floors;
  const roof = top + height;
  const cy = top + height / 2;
  box(0, cy, -3.25, 8.24, height, 6.18, lime, m.stucco);
  // A recessed shadow joint and stone drip edge separate the two trades.
  box(0, top + 0.064, -3.07, 8.43, 0.128, 6.52, 0x7f7364, m.limestone);
  box(0, top + 0.174, -3.07, 8.48, 0.102, 6.6, lime, m.marble);
  for (const sign of both) {
    box(sign * 4.07, cy, -0.226, 0.196, height, 0.262, lime, m.limestone);
    // Narrow rain pipes return at the side, away from each carved window.
    const x = sign * 4.172;
    put(k.cylinder, m.metal, 0x6a5040, x, cy, -0.48, 0.054, height, 0.054);
    for (let j = 0; j < floors; j++) {
      put(k.cylinder, m.metal, 0x402c21, x, top + 0.85 + pitch * j, -0.48, 0.063, 0.11, 0.063);
    }
  }
  for (let floor = 0; floor < floors; floor++) {
    const y = top + pitch * (floor + 0.51);
    const wide = floors === 1 || (floor === floors - 1 && floors === 3);
    const bays = wide ? 2 : 3;
    const span = 7.69 / bays;
    if (floor > 0) {
      box(0, y - 1.52, -3.18, 8.45, 0.124, 6.43, lime, m.limestone);
      box(0, y - 1.61, -3.18, 8.36, 0.059, 6.38, 0xa08264, m.wood);
    }
    for (let j = 0; j < bays; j++) {
      const center = !wide && j === 1;
      const x = span * (j - (bays - 1) / 2);
      const w = span - (wide ? 0.78 : 0.44);
      const front = (center ? 0.72 : 0.43) + 0.047 * (floor % 2);
      const z = (front - 0.156) / 2;
      const d = front + 0.19;
      // Shadowed wood return, through-tenons, sill, jambs and ventilated sides.
      box(x, y, z, w, 2.4, d, oak, m.wood);
      box(x, y, front + 0.044, w - 0.049, 2.385, 0.072, carving, m.rawshan);
      for (const s of both) {
        const u = x + (s * w) / 2;
        box(u, y, front + 0.099, 0.08, 2.425, 0.078, oak, m.wood);
        box(u, y + 0.112, z, 0.052, 1.77, d - 0.106, upper, m.wood);
        for (let t = 0; t < 4; t++)
          box(
            u + s * 0.042,
            y + 0.118,
            z + ((t - 1.5) * (d - 0.09)) / 4,
            0.071,
            1.84,
            0.053,
            oak,
            m.wood,
          );
        box(x, y + s * 1.199, z + 0.078, w + 0.245, 0.103, d + 0.28, oak, m.wood);
        box(x, y + s * 1.269, z + 0.06, w + 0.112, 0.049, d + 0.186, upper, m.wood);
        const u1 = x + s * (w / 2 - 0.193);
        beam([u1, y - 1.52, -0.099], [u1, y - 1.231, front + 0.078], 0.135, oak, m.wood);
        box(u1, y - 1.32, front - 0.024, 0.176, 0.13, 0.198, oak, m.wood);
      }
      box(x, y + 1.349, z + 0.117, w + 0.28, 0.084, d + 0.43, oak, m.wood);
      box(x, y - 0.672, front + 0.091, w, 0.042, 0.052, oak, m.wood);
      if (
        floor === 0 &&
        ((id === "tarta-de-amor" && j === 0) ||
          (id === "noor-bamarouf" && !center) ||
          (id === "opal-stones" && j === 2))
      ) {
        box(x, y - 1.16, front + 0.228, 1.41, 0.213, 0.367, 0xb47e60, m.limestone);
        put(
          m.spray,
          m.blossom,
          0xffebdd,
          x,
          y - 1.124,
          front + 0.413,
          2.43,
          1.02,
          1,
          -0.39,
          0,
          0.064,
        );
      }
    }
    for (const s of both)
      for (const z of [-1.97, -4.77]) {
        box(s * 4.269, y, z, 0.36, 2.24, 1.93, oak, m.wood);
        box(s * 4.476, y, z, 0.076, 2.17, 1.914, carving, m.rawshan);
        for (const sign of both) {
          box(s * 4.301, y + sign * 1.138, z, 0.686, 0.109, 2.15, oak, m.wood);
          box(s * 4.523, y, z + sign * 0.954, 0.088, 2.24, 0.084, oak, m.wood);
        }
      }
  }
  // Alternating open and closed parapets, with a recessed stairwell behind.
  box(0, roof, -3.22, 8.58, 0.218, 6.68, lime, m.limestone);
  for (const s of both) box(s * 4, roof + 0.397, -3.24, 0.23, 0.65, 6.15, lime, m.stucco);
  box(0, roof + 0.278, -0.12, 8.24, 0.36, 0.29, lime, m.stucco);
  if (style % 2) {
    for (let i = -8; i <= 8; i++)
      box(i * 0.48, roof + 0.606, -0.12, 0.29, 0.32, 0.29, lime, m.limestone);
    box(0, roof + 0.799, -0.12, 8.315, 0.091, 0.35, lime, m.limestone);
  } else {
    box(0, roof + 0.52, -0.12, 8.351, 0.12, 0.38, lime, m.limestone);
    box(-1.12, roof + 1, -3.41, 3.55, 2.15, 2.75, lime, m.stucco);
    box(-1.12, roof + 2.06, -3.41, 3.82, 0.17, 3.02, lime, m.limestone);
  }
}

function terrace(
  k: Tools,
  m: Finishes,
  id: string,
  top: number,
  upper: number,
  frame: number,
  brass: number,
) {
  const { box, beam, put } = k;
  const spa = id === "lily-home-spa";
  const travel = id === "giraffe-travel-tourism";
  const cafe = id === "sip";
  const h = spa ? 1.21 : travel ? 2.29 : cafe ? 1.74 : 0.94;
  box(0, top + 0.083, -3.316, 7.98, 0.166, 5.9, frame, m.metal);
  box(0, top + 0.194, -3.289, 7.98, 0.058, 5.84, 0xc9c3b1, m.marble);
  box(0, top + 0.295, -0.414, 7.47, 0.177, 0.233, frame, m.metal);
  // A second, recessed skin behind the deck. The canopy projects on slim
  // columns and leaves an open shadow line between shop and roof garden.
  const deck = top + 0.21;
  if (travel || cafe) box(0, deck + h / 2, -4.769, 6.8, h, 2.52, upper, m.curtain);
  for (const s of both) {
    box(s * 3.813, deck + 0.358, -3.38, 0.26, 0.716, 5.56, upper, m.metal);
    if (travel || cafe) {
      for (const z of [-1.06, -3.22, -5.74])
        box(s * 3.43, deck + h / 2, z, 0.089, h, 0.095, frame, m.metal);
      box(s * 3.43, deck + h, -3.24, 0.106, 0.147, 5.63, frame, m.metal);
    }
  }
  if (travel) {
    // An asymmetric cable-stayed tensile roof, reusing the plaster weave.
    const fabric = new T.PlaneGeometry(7.61, 5.72, 16, 10);
    const p = fabric.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 3.805,
        z = p.getY(i) / 2.86;
      p.setZ(i, 0.46 * x * z + 0.21 * (x * x + z * z) + 0.24);
    }
    fabric.computeVertexNormals();
    fabric.rotateX(-Math.PI / 2);
    put(fabric, m.linen, 0xfff4de, 0, deck + h, -3.28, 1, 1, 1);
    for (const s of both)
      for (const t of both) {
        const y = deck + h + 0.66 + 0.46 * s * t;
        beam(
          [3.43 * s, deck + h, -3.24 - 2.42 * t],
          [3.805 * s, y, -3.28 - 2.86 * t],
          0.065,
          brass,
          m.metal,
        );
      }
  } else if (cafe) {
    box(0, deck + h - 0.037, -1.05, 7.316, 0.164, 0.176, frame, m.metal);
    for (let i = -11; i <= 11; i++)
      box(i * 0.323, deck + h + 0.079, -3.15, 0.106, 0.141, 5.57, 0xe1b27e, m.wood);
  }
  const y = deck + 0.339;
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 1.71;
    box(x, y, -0.829, 1.702, 0.358, 0.54, spa ? 0xe7dbbe : 0x8d795f, m.limestone);
    for (let j = 0; j < 5; j++)
      k.shrub(
        x + (j - 2) * 0.333,
        -0.814,
        y + 0.177,
        (spa ? 0.72 : 0.43) + 0.135 * Math.sin(3 * i + 1.574 * j),
        j * 0.75 + i,
      );
    if (spa && i !== 2)
      put(m.spray, m.blossom, 0xdcdfbf, x, y + 0.16, -0.5, 2.13, 0.731, 0.91, -0.37, 0, 0.08);
  }
  if (!travel && !cafe)
    for (let j = -20; j <= 20; j++)
      box(
        j * 0.177,
        deck + h / 2 + 0.14,
        -1.53,
        0.064,
        h,
        0.145,
        upper,
        spa ? m.wood : m.metal,
        0.32,
      );
}

function offices(
  k: Tools,
  m: Finishes,
  id: string,
  top: number,
  upper: number,
  frame: number,
  brass: number,
  floors: number,
) {
  const { box } = k;
  const pitch = 3.08;
  const limestone = id === "first-advance" || id === "osama-bin-mahfouz-law-firm";
  const terraces =
    id === "khalid-bamarouf" || id === "bamarouf-studio" || id === "mohammed-bawazir-trading";
  const twin = id === "double-act";
  const ribs = id === "sultan-maarouf-law-office" || id === "mahn-platform";
  const concrete = 0xd5caba;
  // Stacked floors are grouped into actual setbacks. One continuous core
  // and mullion per segment avoids unnecessary joints and repeated faces.
  const segments = [floors - 4, 2, 2];
  const apex = top + pitch * floors;
  let base = top;
  for (let n = 0; n < segments.length; n++) {
    const h = pitch * segments[n];
    const mid = base + h / 2;
    const half = 3.916 - n * (twin ? 0.64 : limestone ? 0.19 : 0.395);
    const depth = 2.98 - n * (ribs ? 0.066 : 0.254);
    const z = -3.24 + depth;
    const x = twin ? n * 0.49 : terraces ? -0.22 * n : 0;
    const width = half * 2;
    const strip = limestone ? 0xb5a180 : terraces ? 0x846f5f : 0x798793;
    box(x, mid, -3.24, width, h, depth * 2, upper, m.curtain);
    for (let i = 0; i < segments[n]; i++) {
      const y = base + pitch * i;
      const balcony = terraces && (n > 0 || i % 2 === 0);
      const ledge = balcony ? 0.618 : limestone ? 0.27 : 0.096;
      box(x, y + 0.106, -3.24, width + 0.276, 0.212, depth * 2 + 0.212, frame, m.metal);
      if (limestone || balcony || i === 0) {
        box(
          x,
          y + 0.245,
          -3.24,
          width + 0.54,
          balcony ? 0.261 : 0.134,
          depth * 2 + 2 * ledge,
          concrete,
          m.marble,
        );
      }
      if (balcony) {
        box(x, y + 0.56, z + 0.36, width - 0.28, 0.38, 0.47, 0xbaac98, m.limestone);
        box(x, y + 0.764, z + 0.369, width - 0.4, 0.047, 0.365, 0x30271e, m.wood);
        if (n === 0 && i < 5)
          for (let plant = -7; plant <= 7; plant++)
            k.shrub(
              x + plant * 0.46,
              z + 0.36,
              y + 0.77,
              0.38 + 0.148 * Math.sin(i * 2.32 + plant),
              i + plant * 2.4,
            );
        else box(x, y + 0.87, z + 0.321, width - 0.486, 0.226, 0.355, 0x374931, m.stucco);
      }
    }
    for (const s of both) {
      for (let j = -3; j <= 3; j++) {
        const u = x + (j * half) / 3;
        const edge = Math.abs(j) === 3;
        const pier = limestone && j % 2 !== 0;
        const fin = ribs && (edge || j % 2 !== 0);
        box(
          u,
          mid,
          -3.24 + s * (depth + 0.035),
          pier ? 0.361 : fin ? 0.122 : 0.058,
          h,
          pier ? 0.474 : fin ? 0.648 : 0.108,
          pier ? concrete : fin ? brass : strip,
          pier ? m.marble : m.metal,
        );
      }
      for (let j = -1; j <= 1; j++) {
        const u = -3.24 + (j * depth) / 2;
        const pier = limestone && j === 0;
        box(
          x + s * (half + 0.026),
          mid,
          u,
          pier ? 0.291 : 0.132,
          h,
          pier ? 0.436 : 0.071,
          pier ? concrete : strip,
          pier ? m.marble : m.metal,
        );
      }
      if (twin) box(x + s * 0.37, mid, z + 0.078, 0.182, h, 0.32, 0x756a67, m.metal);
    }
    if (twin) box(x, mid, z + 0.034, 0.631, h, 0.13, 0x16191e, m.metal);
    base += h;
  }
  const r = twin ? 1.24 : 1.86;
  box(0, apex + 0.75, -3.21, 2 * r, 1.5, 3.44, frame, m.metal);
  for (let i = 0; i < 6; i++)
    box(0, apex + 0.19 + i * 0.223, -3.21, 2 * r + 0.17, 0.066, 3.58, 0xa79f8e, m.metal);
  if (ribs || limestone) {
    for (const s of both) box(s * 2.97, apex + 0.97, -1.1, 0.089, 1.95, 0.112, brass, m.metal);
    box(0, apex + 1.94, -1.1, 6.018, 0.084, 0.114, brass, m.metal);
  }
}
