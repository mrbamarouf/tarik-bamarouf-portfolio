import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { nameplate } from "./signage";
import { kit, type Palette } from "./architecture";
import type { Stop } from "./legacy-route";

const both = [-1, 1];
export function buildWorld(stop: Stop, m: Palette) {
  const group = new T.Group();
  group.position.set(stop.x, 0, stop.z);
  group.rotation.y = stop.yaw;
  const { shrub, box, beam, put, ring, glow, palm, finish, shadow, cylinder, sphere } = kit(
    group,
    m,
  );
  const { accent: a, stone: s, primary: p, style, layout, panel } = stop.entry;
  const { metal, mirror, warm, marble, glass, wood, stucco, limestone, lamp } = m;
  const gild = (x: number, y: number, z: number, w: number, h: number) =>
    box(x, y, z, w, h, 0.046, 0xffffff, warm);
  const wall =
    style === "cliff" || style === "court"
      ? limestone
      : style === "library" || style === "atelier"
        ? wood
        : stucco;
  const dark = ["stage", "circuit", "orbit", "twin", "shutter", "studio"].includes(style);
  const height =
    style === "fins"
      ? 15.2
      : style === "prism"
        ? 16.4
        : style === "rotunda"
          ? 10.4
          : 10.8 + (stop.entry.order % 4) * 0.7;
  const cap = style === "prism" || style === "fins" ? 8.52 : 7.87;
  const sign = panel === "light" ? 0xf2e5ca : 0x111921;
  const end = -13;
  const screenWall = dark ? p : s;
  const curve = (points: number[][], radius: number, color: number, material: T.Material) => {
    const spline = new T.CatmullRomCurve3(points.map((x) => new T.Vector3().fromArray(x)));
    put(new T.TubeGeometry(spline, 56, radius, 8, false), material, color, 0, 0, 0, 1, 1, 1);
  };
  const disc = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    material: T.Material,
  ) => put(cylinder, material, c, x, y, z, r, h, r);
  const chamfer = new RoundedBoxGeometry(1, 1, 1, 1, 0.044);
  // Recessed foyer, returns, lintel, sliding glazing and continuous threshold.
  for (const side of both) {
    box(
      5.95 * side,
      (style === "fins" || style === "prism" ? height * 0.75 : height) / 2,
      -6.74,
      0.36,
      style === "fins" || style === "prism" ? height * 0.75 : height,
      13.55,
      p,
      wall,
    );
    box(5.69 * side, 4.44, -6.75, 0.14, 8.65, 13, screenWall, wall);
    box(side * 5.05, 2.8, 0.04, 1.65, 5.52, 0.96, p, wall);
    box(side * 3.52, 2.7, -0.18, 1.53, 4.98, 0.08, 0xf2e4d2, glass);
    for (const u of [2.67, 4.34, 4.95, 5.66]) {
      put(chamfer, metal, a, side * u, 2.79, 0.21, 0.14, 5.58, 0.32);
      box(side * (u + 0.083), 2.79, 0.17, 0.048, 5.5, 0.25, 0x302a23, mirror);
      if (u === 2.67) gild(side * u, 2.8, 0.39, 0.031, 5.55);
    }
    glow(side * 2.7, 2.69, 0.44, 0.65, 6);
    for (const y of [1.11, 4.75]) {
      box(side * 4.28, y, 0.421, 0.168, 0.21, 0.112, a, metal);
      box(side * 4.28, y, 0.481, 0.145, 0.143, 0.047, 0xffffff, lamp);
      glow(side * 4.28, y, 0.55, 1.32, 2.25);
    }
    shadow(side * 4.8, 0.34, 4.2, 2.5);
    for (let k = 0; k < 5; k++) {
      box(side * 5.48, 3.95, -1.8 - k * 2.34, 0.22, 7.5, 0.16, a, metal);
      box(side * 5.37, 3.89, -1.8 - k * 2.34, 0.024, 7.48, 0.042, 0xffffff, warm);
    }
  }
  for (let j = 0; j < 4; j++) {
    box(0, 0.061 + j * 0.091, 1.38 - j * 0.46, 8.98 - j * 0.14, 0.12, 1.02, s, marble);
    gild(0, 0.075 + j * 0.091, 1.91 - j * 0.46, 8.68 - j * 0.14, 0.022);
  }
  box(0, 0.16, -6.76, 11.88, 0.42, 13.56, screenWall, marble);
  box(0, 4.21, end - 0.25, 12.2, 8.59, 0.5, screenWall, wall);
  box(0, 8.38, -6.8, 12, 0.44, 13.33, p, wall);
  const lintel = style === "prism" ? 11 : style === "fins" ? 12 : height;
  box(0, (lintel + 5.4) / 2, -1.16, 11.8, lintel - 5.4, 2, p, wall);
  if (style !== "fins" && style !== "prism") box(0, height - 0.22, -7, 12, 0.44, 12, p, metal);
  for (const side of both) {
    // Deep window bays with bronze mullions around the sides of the storefront.
    for (let k = 0; k < 5; k++) {
      const z = -1.59 - k * 2.38;
      const x = side * 6.18;
      box(x, 3.27, z, 0.11, 4.54, 1.98, 0x344553, mirror);
      box(x + 0.063 * side, 3.22, z, 0.036, 4.26, 1.7, 0x754723, lamp);
      for (let l = -3; l <= 3; l++)
        box(x + 0.08 * side, 3.28, z + l * 0.256, 0.13, 4.48, 0.067, a, wood);
      for (let l = 0; l < 3; l++)
        box(x + 0.12 * side, 1.06 + l * 2.19, z, 0.2, 0.104, 2.18, a, metal);
      box(x, 7.65, z, 0.19, 3.14, 1.98, p, mirror);
    }
    for (let j = 0; j < 6; j++)
      box(side * (4.42 + j * 0.276), 2.87, 0.63, 0.133, 5.35, 0.16, a, metal);
  }
  put(chamfer, metal, a, 0, 5.48, 0.075, 8.94, 0.36, 0.52);
  box(0, 5.38, 0.22, 8.91, 0.054, 0.245, 0x4c3421, mirror);
  for (const q of both) {
    box(3.48 * q, 2.68, -0.32, 1.58, 4.81, 0.064, 0x465463, glass);
    box(q * 3.46, 0.45, 0.13, 1.64, 0.15, 0.64, s, marble);
    put(chamfer, metal, a, q * 3.51, 5.13, 0.052, 1.68, 0.14, 0.68);
    for (let i = 0; i < 5; i++)
      box(q * (2.97 + i * 0.278), 2.75, -0.36, 0.032, 4.67, 0.17, a, metal);
  }
  gild(0, 5.28, 0.34, 8.74, 0.041);
  glow(0, 5.36, 0.41, 11, 0.86);
  for (let j = 0; j < 8; j++)
    box(0, 5.17, -0.15 - j * 0.34, 9, 0.12, 0.17, j % 3 ? 0xa1653e : 0xffffff, j % 3 ? wood : warm);
  const frames = new Map<string, T.BufferGeometry>();
  const doors = both.map((side) => {
    const leaf = new T.Group();
    const frame = (x: number, y: number, w: number, h: number, mat: T.Material, depth = 0.074) => {
      const key = [w, h, depth].join("/");
      let geo = frames.get(key);
      if (!geo) {
        geo = new RoundedBoxGeometry(w, h, depth, 1, Math.min(w, h, depth) * 0.21);
        frames.set(key, geo);
      }
      const part = new T.Mesh(geo, mat);
      part.castShadow = part.receiveShadow = mat !== glass;
      part.position.set(x, y, 0);
      leaf.add(part);
      return part;
    };
    frame(0, 2.79, 2.61, 4.84, glass);
    for (const q of both) {
      frame(1.29 * q, 2.79, 0.07, 4.92, mirror);
      frame(0, 2.79 + 2.4 * q, 2.6, 0.075, metal);
    }
    frame(-1.1 * side, 2.42, 0.067, 1.3, metal, 0.11).position.z = 0.156;
    for (const y of [1.91, 2.93]) frame(-1.1 * side, y, 0.085, 0.071, mirror, 0.275);
    leaf.position.set(1.33 * side, 0, 0.036);
    group.add(leaf);
    return leaf;
  });
  // The silhouette, ceiling structure and exhibits belong to the same architectural motif.
  switch (style) {
    case "prism": {
      for (const side of both) {
        for (let i = 0; i < 8; i++) {
          const x = side * (3.99 + i * 0.19);
          const h = 5.36 + 1.4 * Math.sin(0.91 * i);
          box(x, h / 2, -11.98, 0.18, h, 0.28, i % 2 ? p : 0x495667, mirror, side * 0.31);
          beam([side * 4.15, 0.45, -11.73], [x, h, -11.69], 0.022);
        }
      }
      for (let j = 0; j < 3; j++) ring(0, 0.41, -9.2, 3.71 + j * 0.13, true);
      const gem = new T.OctahedronGeometry(1);
      for (const q of both) {
        beam([5.94 * q, 0, 0.76], [5.94 * q, 11, 0.76], 0.062);
        beam([4.34 * q, 0.42, 0.78], [4.34 * q, 5.5, 0.78], 0.056);
        box(5.14 * q, 2.86, 0.69, 1.41, 5.27, 0.12, 0x495667, mirror);
      }
      const points = [
        [-5.8, 5.53, 0.68],
        [-5.8, 11, 1.24],
        [-0.6, 17.7, 0.15],
        [5.7, 14, 0.63],
        [5.84, 5.44, 0.77],
        [0.6, 6, 1.26],
      ];
      const center = [0.65, 11.54, 1.56];
      for (let j = 0; j < points.length; j++) {
        const u = points[j],
          v = points[(j + 1) % points.length];
        const tri = new T.BufferGeometry();
        tri.setAttribute("position", new T.Float32BufferAttribute([...v, ...u, ...center], 3));
        tri.computeVertexNormals();
        put(
          tri,
          mirror,
          [0x8597af, 0x566679, 0x364362, 0x64574a, 0x273948, 0x917e65][j],
          0,
          0,
          0,
          1,
          1,
          1,
        );
        // Inner mullions follow the cut of the reflective panes.
        const at = (corner: number[], weight: number) =>
          corner.map((n, i) => n + (center[i] - n) * weight + (i === 2 ? 0.01 : 0));
        for (const k of [0.33, 0.66]) beam(at(u, k), at(v, k), 0.022, 0x584839, metal);
        for (const k of [0.33, 0.66])
          beam(
            at(
              u.map((n, i) => n + (v[i] - n) * k),
              0,
            ),
            center,
            0.023,
            0x624b34,
            metal,
          );
        beam(u, v, 0.065, a, metal);
        beam(u, center, 0.026);
      }
      for (const side of both)
        for (let j = 0; j < 9; j++) {
          put(
            gem,
            mirror,
            j % 2 ? a : 0x74889d,
            side * (5.24 + 0.09 * Math.sin(j)),
            2.5 + (j % 4),
            -3.9 - j,
            0.64,
            1.41,
            0.66,
            0.21,
            j,
            j * 0.21,
          );
          beam([side * 5.41, 6, -5 - j], [side * 2.6, 8, -3 - j], 0.042);
        }
      for (let j = 0; j < 6; j++)
        put(
          gem,
          mirror,
          a,
          Math.cos(j) * 3,
          7.25 + 0.3 * Math.sin(j),
          -8 + Math.sin(j) * 2,
          0.46,
          0.62,
          0.62,
          0.34,
          j,
        );
      break;
    }
    case "rotunda":
      for (let j = -23; j <= 23; j++) {
        const t = j * 0.053;
        for (const y of [5.46, 10.31]) {
          box(6.32 * Math.sin(t), y, 6.32 * Math.cos(t) - 4.64, 0.37, 0.136, 0.57, a, metal, t);
          box(
            6.58 * Math.sin(t),
            y + 0.054,
            6.58 * Math.cos(t) - 4.64,
            0.37,
            0.04,
            0.11,
            0xffffff,
            warm,
            t,
          );
        }
      }
      for (let j = 0; j < 7; j++) {
        const x = -4.95 + j * 1.65;
        ring(x, 3.56, -12.65, 1.64).material = metal;
        ring(x, 3.56, -12.61, 1.55);
      }
      for (let j = 0; j < 3; j++) {
        ring(0, 0.49 + 0.093 * j, -9, 5.67 - j * 0.36, true);
        ring(0, 5.66 + 0.15 * j, -8.37, 3.85 - j * 0.47, true);
      }
      for (let j = -20; j <= 20; j++) {
        const theta = 0.055 * j;
        box(
          Math.sin(theta) * 6.71,
          3.44,
          -6.13 - Math.cos(theta) * 6.71,
          0.28,
          6.12,
          0.35,
          p,
          stucco,
          theta,
        );
      }
      for (let j = -23; j <= 23; j++) {
        const t = j * 0.053,
          x = 6.32 * Math.sin(t),
          z = 6.32 * Math.cos(t) - 4.64;
        box(x, 7.88, z, 0.37, 4.93, 0.39, p, metal, t);
        for (let k = 0; k < 5; k++)
          put(
            sphere,
            k % 2 ? lamp : mirror,
            a,
            x + Math.sin(t) * 0.24,
            5.96 + k * 0.94,
            z + Math.cos(t) * 0.24,
            0.034,
            0.034,
            0.034,
          );
      }
      for (let j = 0; j < 6; j++) {
        ring(0, 6.18 + j * 0.34, -8, 3.99 - j * 0.54, true);
        disc(0, 0.39 + j * 0.045, -9, 5.65 - j * 0.29, 0.057, j % 2 ? p : a, metal);
      }
      for (const q of both) disc(q * 4.6, 2.32, -12.04, 0.88, 4.21, p, stucco);
      break;
    case "fins":
      for (let j = -19; j <= 19; j++) {
        const x = j * 0.31,
          h = 15.82 - Math.abs(x + 1.6) * 0.49;
        box(x, (h + 5.46) / 2, 0.37, 0.132, h - 5.46, 0.66, j % 3 ? p : 0x18745a, mirror);
        if (Math.abs(x) > 4.38) box(x, 2.79, 0.52, 0.12, 5.52, 0.72, p, mirror);
      }
      for (let j = -6; j <= 6; j++) {
        const h = 6.68 + j * 0.21,
          z = -11.89 - j * 0.12;
        box(j * 0.92, h / 2, z, 0.9, h, 0.21, p, mirror, -0.22);
        beam([j * 0.92 - 0.46, h - 0.11, z + 0.05], [j * 0.92 + 0.46, h + 0.11, z + 0.25], 0.051);
        gild(j * 0.92 + 0.41, h / 2, z + 0.25, 0.027, h);
      }
      for (let j = 0; j < 4; j++) box(-4.12 + j * 2.63, 7.44, -7, 0.16, 1.27, 11.2, a, metal);
      ring(0, 0.405, -8, 5.04, true);
      break;
    case "ribbon": {
      // Swept plaster waves behind the pastry counter, with a fine bronze reveal.
      for (let row = 0; row < 3; row++) {
        const pts = Array.from({ length: 15 }, (_, i) => [
          -6.2 + 0.89 * i,
          5.68 + row * 0.44 + 0.62 * Math.cos(i * 0.62 + row * 0.43),
          -11.61 + Math.sin(i * 0.54 + row * 0.1) * 0.46,
        ]);
        curve(pts, 0.32, row === 0 ? p : s, row === 0 ? stucco : marble);
        curve(
          pts.map(([x, y, z]) => [x, y - 0.24, z + 0.23]),
          0.024,
          0xffffff,
          warm,
        );
      }
      for (const side of both) {
        for (let j = 0; j < 13; j++) {
          const x = side * (4.11 + 0.122 * j);
          disc(x, 3.7, -11.3 + 0.22 * Math.sin(j * 0.38), 0.066, 6.7, j % 3 ? a : p, metal);
        }
        gild(side * 4.01, 3.75, -11.23, 0.038, 7);
        glow(side * 4.01, 3.68, -11.2, 1.94, 8.94);
        for (let j = 0; j < 6; j++) {
          const v = 0.81 + j * 0.25;
          ring(side * (4.98 + 0.4 * Math.cos(j)), 8 + Math.sin(j) * 1.36, 0.21, v * 0.41).material =
            metal;
        }
      }
      for (let j = 0; j < 4; j++) {
        const h = 0.42 + 0.135 * j;
        ring(0, h, -9, 4.54 - j * 0.18, true);
      }
      for (let j = 0; j < 17; j++) {
        const pts = Array.from({ length: 10 }, (_, k) => [
          k * 1.29 - 5.8,
          6.45 + 0.77 * Math.sin(k * 0.88 + j * 0.26) + j * 0.066,
          -4 - j * 0.46 + 0.5 * Math.sin(k),
        ]);
        curve(pts, j % 4 ? 0.23 : 0.058, j % 4 ? s : 0xffffff, j % 4 ? marble : warm);
      }
      for (let j = 0; j < 3; j++)
        disc(
          0,
          0.48 + j * 0.135,
          -9,
          4.45 - j * 0.18,
          0.157,
          j === 1 ? a : s,
          j === 1 ? metal : marble,
        );
      for (let j = 0; j < 12; j++)
        ring(-5.5 + j, 10.31 + 0.29 * Math.cos(j), 0.43, 0.79).material = m.metal;
      for (const side of both) disc(side * 4.98, 2.71, 0.25, 0.94, 5.37, s, marble);
      break;
    }
    case "stage":
      // An arched glass clerestory, projecting soffit and radial rafters.
      for (let j = -23; j <= 23; j++) {
        const x = j * 0.265,
          y = 13.04 - 0.0605 * x * x - x * 0.022;
        box(
          x,
          (y + 5.53) / 2,
          0.44,
          0.269,
          y - 5.53,
          0.21,
          j % 4 ? 0x434b60 : a,
          j % 4 ? mirror : metal,
        );
        box(x, y - 0.21, -0.95, 0.29, 0.38, 4.62, s, metal, 0, -0.12 * x);
        if (j % 4 === 0) box(x, y - 0.429, -0.95, 0.049, 0.047, 4.63, 0xffffff, warm);
      }
      for (const q of both) {
        disc(q * 5.63, 5.44, 0.91, 0.18, 10.89, s, mirror);
        gild(q * 5.43, 5.44, 1.05, 0.048, 10.88);
      }
      for (let j = 0; j < 7; j++) {
        const z = 0.84 - j * 2,
          y = j ? 6.35 : 11.5;
        curve(
          [
            [-6, y - 0.4, z],
            [-2, y + 1.53, z],
            [2, y + 1.34, z],
            [6, y - 0.66, z],
          ],
          0.36,
          s,
          metal,
        );
        for (let k = 0; k < 8; k++)
          beam([-5.6 + k * 1.4, y, z], [-4.2 + k * 1.4, y + 0.83, z], 0.073, a, metal);
        for (const d of both) {
          glow(d * 3.61, y - 0.2, z, 1.32, 1.32);
          disc(d * 3.61, y, z, 0.28, 0.73, a, mirror);
        }
      }
      for (let i = 0; i < 4; i++)
        box(0, 0.46 + i * 0.11, -10, 10 - i * 0.4, 0.115, 7 - i * 0.48, s, metal);
      break;
    case "soda":
      for (const q of both)
        for (let j = 0; j < 6; j++) {
          const z = 0.25 - j * 2.11,
            h = 3.86 + 1.06 * Math.sin(j),
            x = q * 4.89;
          disc(x, h / 2, z, 0.81, h, j % 2 ? s : p, metal);
          disc(x, h, z, 0.83, 0.1, a, mirror);
          disc(x, h + 0.37, z, 0.51, 0.67, s, mirror);
          ring(x, h - 0.21, z, 0.82, true);
        }
      for (let j = 0; j < 21; j++)
        put(
          sphere,
          mirror,
          j % 2 ? s : a,
          Math.sin(j * 4.1) * 4.42,
          6.49 + Math.sin(j) * 0.92,
          -5 - j * 0.31,
          0.13 + j * 0.012,
          0.13 + j * 0.012,
          0.13 + j * 0.012,
        );
      break;
    case "spectrum":
      for (let j = -15; j <= 15; j++) {
        const tint = new T.Color().setHSL((j + 16) / 32, 0.55, 0.49).getHex();
        box(j * 0.38, 10.32 + 0.64 * Math.sin(j * 0.33), 0.46, 0.33, 2.7, 0.44, tint, metal, 0.39);
        box(
          j * 0.364,
          7.38 - Math.cos(j * 0.32) * 0.45,
          -7.6,
          0.336,
          1,
          10,
          tint,
          stucco,
          0,
          j * 0.022,
        );
        gild(j * 0.364, 6.91 - Math.cos(j * 0.32) * 0.45, -2.55, 0.23, 0.03);
      }
      break;
    case "garden":
      for (const q of both)
        for (let j = 0; j < 4; j++)
          palm(q * (4.82 - 0.32 * Math.sin(j)), 1.35 - j * 4.31, 3.46 + 0.91 * Math.cos(j));
      for (let j = 0; j < 12; j++)
        curve(
          [
            [-5.5, 0.44, -j],
            [-5, 5, -j],
            [0, 8, -j],
            [5, 5, -j],
            [5.5, 0.44, -j],
          ],
          0.104,
          a,
          wood,
        );
      disc(0, 0.4, -9, 4.55, 0.06, 0x5f9f9e, mirror);
      break;
    case "cliff":
      for (const q of both)
        for (let j = 0; j < 16; j++) {
          box(
            q * 5.62,
            j * 0.46 + 0.42,
            -5,
            1.68 + 0.52 * Math.sin(j),
            0.425,
            12 + Math.cos(j) * 1.44,
            j % 3 ? s : 0x8b9899,
            limestone,
            0.037 * Math.sin(j),
          );
        }
      for (let j = -11; j <= 11; j++)
        box(j * 0.44, 4.08, -12, 0.29, 7.41, 0.16, j % 2 ? 0x82cddd : p, mirror, 0.27);
      ring(0, 0.48, -8, 3.62, true);
      break;
    case "fold":
      for (let k = 0; k < 9; k++) {
        const z = 0.96 - k * 1.63;
        for (const side of both)
          box(
            side * 2.74,
            k ? (k >= 6 ? 7.86 : 7.18) : 11.18,
            z,
            5.95,
            0.24,
            1.92,
            k % 2 ? s : a,
            wood,
            0,
            0.34 * side * (k % 2 ? 1 : -1),
          );
      }
      for (let j = 0; j < 12; j++)
        box(
          (j % 2 ? 1 : -1) * 5.04,
          0.94 + Math.floor(j / 2) * 0.82,
          -10.72,
          1.31,
          0.79,
          1.32,
          j % 3 ? s : a,
          wood,
          j * 0.81,
        );
      break;
    case "orbit":
      for (let j = 0; j < 5; j++) {
        const hoop = ring(0, 6.4, -8, 2 + j * 0.78, true);
        hoop.rotation.y = j * 0.11;
        for (const q of both)
          put(
            sphere,
            mirror,
            [p, a, s][j % 3],
            q * (4.84 + 0.22 * Math.cos(j)),
            1.36 + j * 1.11,
            -5.8 - j * 0.85,
            0.51,
            0.51,
            0.51,
          );
      }
      for (const q of both) ring(q * 4.74, 9.75, 0.74, 1.19);
      break;

    case "bridge":
      for (const q of both) {
        curve(
          [
            [q * 4.4, 11, 0.4],
            [q * 5, 6, -4],
            [q * 4, 6, -11],
            [q * 4, 8, -13],
          ],
          0.075,
          a,
          metal,
        );
        for (let j = 0; j < 14; j++) {
          beam([q * 5, 0.36, -j], [q * 4, 7.55, -j], 0.04);
          box(q * 4.55, 0.53 + j * 0.26, -j, 1.94, 0.19, 1.08, j % 2 ? p : a, wood);
        }
      }
      break;
    case "court":
      for (const q of both)
        for (let j = 0; j < 5; j++) {
          const x = q * (j ? 4.96 : 4.24),
            z = j ? 1 - j * 3 : 1.05;
          disc(x, 3.16, z, 0.58, 6.17, s, marble);
          for (const h of [0.34, 0.64, 5.52, 5.76]) disc(x, h, z, 0.83, 0.16, a, metal);
        }
      for (let j = 0; j < 3; j++)
        for (const q of both)
          beam([q * 6, 10 + j * 0.26, 0.82], [0, 12.51 + j * 0.26, 0.82], 0.23, s, marble);
      for (let j = 0; j < 6; j++) box(0, 7.6, -2 - j * 1.88, 11.2, 0.83, 0.32, a, wood);
      break;
    case "studio":
      for (let j = 0; j < 7; j++) {
        const z = 1 - j * 2.2,
          y = j ? 6.82 : 10.57,
          w = 5.45 - j * 0.14;
        for (const q of both) box(w * q, y * 0.5, z, 0.21, y, 0.32, a, metal);
        box(0, y, z, 2 * w, 0.21, 0.34, p, wood);
        gild(0, y - 0.12, z + 0.11, w * 2, 0.062);
      }
      break;
    case "shutter":
      for (let j = 0; j < 27; j++) {
        const x = -5.46 + j * 0.42;
        box(x, 8.57, 0.44, 0.55, 6.26, 0.21, j % 3 ? p : s, mirror, 0.95);
        box(x, 7.36, -7, 0.32, 1.26, 11, j % 2 ? p : s, metal, 0, j * 0.093);
      }
      for (let j = 0; j < 9; j++) box(0, 1 + j * 0.79, -12.41, 11, 0.58, 0.72, s, mirror, 0.06 * j);
      break;
    case "canopy":
      for (let j = 0; j < 10; j++) {
        curve(
          [
            [-5.7, 7.67, -2 - j],
            [-2, 6.41, -2 - j],
            [2, 7.8, -2 - j],
            [5.7, 6.6, -2 - j],
          ],
          0.61,
          j % 2 ? a : s,
          stucco,
        );
      }
      for (const q of both)
        for (let k = 0; k < 7; k++)
          disc(q * (3.89 + k * 0.31), 3.31, 0.5 + Math.cos(k) * 0.22, 0.23, 6.16, s, marble);
      disc(0, 0.53, -8, 4.51, 0.31, s, marble);
      break;
    case "twin":
      for (const q of both) {
        for (let j = 0; j < 4; j++) {
          ring(q * (j ? 2.61 : 3.46), j ? 4.06 : 8.12, j ? -11.51 - j * 0.36 : 1, j ? 3.11 : 2.16);
          disc(q * 4.92, 2.42, -2 - j * 2.91, 0.29, 4.66, a, metal);
        }
        box(q * 2.83, 0.41, -8, 5.59, 0.054, 9, q < 0 ? p : a, mirror);
      }
      break;
    case "terminal":
      for (let j = 0; j < 9; j++) {
        const z = 0.69 - j * 1.46;
        for (const q of both) {
          beam([q * 5.34, 0.4, z], [q * 4.88, 6.92, z - 1.44], 0.19, s, metal);
          beam([q * 5.34, 6.96, z], [0, 7.81, z - 1.44], 0.085);
          box(q * 2.74, j ? 7.24 : 11.64, z, 5.74, 0.21, 1.58, a, mirror, 0, q * 0.19);
        }
      }
      break;
    case "library":
      for (const q of both)
        for (let k = 0; k < 8; k++) {
          const x = q * 4.99,
            y = 0.77 + k * 0.69;
          box(x, y, -6, 1.48, 0.13, 13, a, wood);
          for (let j = 0; j < 47; j++) {
            box(
              x,
              y + 0.32,
              -12 + j * 0.27,
              1.22,
              0.38 + 0.182 * Math.cos(j * 4 + k) ** 2,
              0.245,
              [p, 0x88402e, a, 0x38271e][(j + 3 * k) % 4],
              wood,
            );
          }
        }
      for (let j = 0; j < 10; j++) box(0, 7.11, -j * 1.41, 11, 0.64, 0.43, a, wood);
      break;
    case "circuit":
      for (const q of both)
        for (let j = 0; j < 10; j++) {
          const x = q * (4.62 + 0.66 * Math.sin(j)),
            z = 1 - j * 1.41,
            y = 2.4 + 2 * Math.cos(j);
          put(sphere, metal, a, x, y, z, 0.23, 0.23, 0.23);
          beam([x, y, z], [x, 6.73, z], 0.044, 0x4ebaff, m.enamel);
          beam([x, 6.73, z], [0, 7.64, z], 0.044, 0x4ebaff, m.enamel);
          glow(x, y, z + 0.23, 1.4, 1.4);
        }
      for (let j = 0; j < 3; j++) ring(0, 0.44, -8, 3.34 + j * 0.26, true).material = m.enamel;
      break;
    case "exchange":
      for (const q of both)
        for (let k = 0; k < 4; k++) {
          box(q * 5, 0.45 + k * 1.57, -6, 1.6, 0.15, 13, a, metal);
          for (let j = 0; j < 8; j++) {
            const z = -11.6 + j * 1.64;
            box(q * 5, 1.2 + k * 1.57, z, 1.3, 1.28, 1.55, s, wood);
            box(q * 5, 1.2 + k * 1.57, z, 1.36, 1.31, 0.15, p, metal);
          }
        }
      for (let j = 0; j < 9; j++)
        for (const q of both) beam([0, 8, -1.5 * j], [q * 5.84, 6, -1.5 * j], 0.17, p, metal);
      break;
    case "atelier":
      for (let j = 0; j < 60; j++)
        disc(
          -5.64 + j * 0.19,
          4.05,
          -12.21 + 0.31 * Math.sin(j * 0.6),
          0.163,
          7.81,
          j % 2 ? s : a,
          stucco,
        );
      for (const q of both) {
        for (let j = 0; j < 8; j++)
          box(q * 4.83, 4, -1 - j * 1.5, 0.09, 7.31, 1.44, p, mirror, 0.29 * q);
        box(q * 2.11, 0.49, -7, 0.06, 0.045, 12, 0xffffff, warm);
      }
      box(0, 0.44, -7, 4.13, 0.11, 12, s, marble);
      break;
    default: {
      const missing: never = style;
      throw Error(missing);
    }
  }
  // Deep cornices, shopfront reveals and lit clerestories above the arcade.
  if (stop.segment !== "sea") {
    const eaves = height - 0.13;
    const classic = ["court", "library", "atelier", "garden"].includes(style);
    const louvres = ["circuit", "exchange", "twin", "bridge", "terminal"].includes(style);
    if (classic) {
      for (let i = 0; i < 3; i++) {
        box(0, eaves + i * 0.135, 0.18, 12.27 + i * 0.24, 0.14, 0.68 + i * 0.23, s, marble);
        for (const q of both)
          box(q * 6.01, eaves + i * 0.135, -6.43, 0.4 + i * 0.2, 0.14, 13.5, s, marble);
      }
    }
    if (louvres) {
      for (let j = -14; j <= 14; j++) {
        const x = j * 0.405,
          h = eaves - 5.46;
        box(x, 5.46 + h / 2, 0.32, 0.096, h, 0.81, j % 3 ? p : a, mirror, 0.26);
        if (j % 3 === 0) gild(x, 5.46 + h / 2, 0.742, 0.016, h);
      }
    } else if (!["spectrum", "shutter", "fold"].includes(style)) {
      for (const q of both) {
        for (let j = 0; j < 3; j++) {
          const x = q * (3.9 + 0.79 * j);
          box(x, 7.92, 0.092, 0.71, 4.41, 0.19, 0x443428, mirror);
          box(x, 7.92, 0.201, 0.58, 4.21, 0.048, 0xa36c40, lamp);
          for (let k = -2; k <= 2; k++) box(x + k * 0.128, 7.92, 0.28, 0.056, 4.27, 0.11, p, wood);
          for (let k = -2; k <= 2; k++) box(x, 7.92 + k * 0.8, 0.28, 0.63, 0.06, 0.14, a, metal);
        }
      }
    }
    for (const q of both) {
      const x = q * 5.66;
      box(x, 3.82, 0.83, 0.264, 1.34, 0.27, 0xffffff, lamp);
      for (const k of [-1, 1]) box(x, 3.82 + k * 0.68, 0.83, 0.41, 0.17, 0.4, a, metal);
      glow(x, 3.8, 1.04, 1.28, 3.18);
    }
  }
  const circular = ["fins", "prism", "orbit", "garden", "soda"].includes(style);
  const ratio = (stop.entry.crop[2] / stop.entry.crop[3]) * (stop.entry.crop[2] <= 1 ? 1.96 : 1);
  const markWidth = circular ? 3.76 : Math.min(5.56, ratio * 3.11);
  const surroundWidth = Math.max(3.24, markWidth + 1.19);
  const faceZ = style === "rotunda" ? 2.1 : style === "prism" ? 1.73 : 1.24;
  if (style === "rotunda" || style === "ribbon") {
    // Raised, curved porcelain lettering bed, following the sweep of the facade.
    const width = surroundWidth + 0.21,
      h = style === "rotunda" ? 3.06 : 3.92;
    const rect = new T.Shape(),
      r = style === "rotunda" ? 1.51 : 0.45,
      u = width / 2,
      v = h / 2;
    rect.moveTo(-u + r, -v);
    rect.lineTo(u - r, -v);
    rect.quadraticCurveTo(u, -v, u, -v + r);
    rect.lineTo(u, v - r);
    rect.quadraticCurveTo(u, v, u - r, v);
    rect.lineTo(-u + r, v);
    rect.quadraticCurveTo(-u, v, -u, v - r);
    rect.lineTo(-u, -v + r);
    rect.quadraticCurveTo(-u, -v, -u + r, -v);
    for (const edge of [true, false]) {
      const geom = new T.ExtrudeGeometry(rect, {
        depth: 0.15,
        bevelSize: 0.04,
        bevelThickness: 0.025,
        bevelSegments: 2,
      });
      put(
        geom,
        edge ? metal : m.signage,
        edge ? a : sign,
        0,
        cap,
        faceZ - (edge ? 0.29 : 0.053),
        edge ? 1.04 : 1,
        edge ? 1.07 : 1,
        1,
      );
    }
  } else if (circular) {
    put(
      new T.CylinderGeometry(1, 1, 1, 96),
      m.signage,
      sign,
      0,
      cap,
      faceZ,
      2.41,
      0.23,
      2.41,
      Math.PI / 2,
    );
    ring(0, cap, faceZ + 0.125, 2.39);
    ring(0, cap, faceZ + 0.06, 2.47).material = metal;
    put(cylinder, metal, a, 0, cap, faceZ - 0.23, 2.44, 0.38, 2.44, Math.PI / 2);
    for (let i = 0; i < 36; i++) {
      const theta = (Math.PI * i) / 18;
      glow(Math.cos(theta) * 2.15, cap + Math.sin(theta) * 2.15, faceZ + 0.055, 1.04, 1.04);
    }
  } else {
    const signHeight = ["bridge", "twin", "exchange", "terminal", "fold", "canopy"].includes(style)
      ? 3.66
      : 4.12;
    const band = Math.min(signHeight, markWidth / ratio + 1.29);
    box(0, cap, faceZ - 0.4, surroundWidth + 0.08, band + 0.09, 0.77, a, metal);
    put(chamfer, m.signage, sign, 0, cap, faceZ, surroundWidth, band, 0.2);
    for (const side of both)
      for (const y of both)
        put(
          sphere,
          metal,
          a,
          side * (surroundWidth / 2 - 0.176),
          cap + y * (band / 2 - 0.179),
          faceZ + 0.102,
          0.044,
          0.044,
          0.03,
        );
    for (const q of both) {
      gild(0, cap + q * (band / 2 - 0.02), faceZ + 0.12, surroundWidth, 0.036);
      box(q * (surroundWidth / 2 + 0.035), cap, faceZ - 0.3, 0.058, band + 0.13, 0.88, a, mirror);
    }
  }
  for (const d of both) {
    const x = d * 4.93;
    disc(x, 0.44, 1.95, 0.54, 0.86, s, marble);
    disc(x, 0.856, 1.95, 0.553, 0.056, a, metal);
    disc(x, 0.893, 1.95, 0.48, 0.039, 0x3d281b, m.plaster);
    for (let j = 0; j < 16; j++)
      shrub(
        x + 0.264 * Math.sin(j * 2.4),
        1.95 + 0.264 * Math.cos(j * 2.4),
        0.902,
        0.33 + 0.32 * Math.sin(j * 14) ** 2,
        j * 1.89,
      );
    shrub(x, 1.95, 0.9, 1, 0);
  }

  // Inset soffit and stepped drip edge. The shadow remains behind the open doorway.
  for (const q of both) {
    box(q * 3.55, 5.138, -0.697, 1.665, 0.204, 1.996, p, wood);
    box(q * 3.55, 5.055, 0.36, 1.72, 0.038, 0.267, a, metal);
    glow(q * 3.58, 4.977, 0.05, 1.59, 0.54);
  }
  // Glazed corners and an illuminated ceiling recess above the threshold.
  for (const q of both) {
    for (const z of [-0.94, -2.62, -4.3, -5.98, -7.66, -9.34, -11.02]) {
      box(q * 5.455, 3.2, z, 0.135, 5.34, 1.42, 0x473626, mirror);
      box(q * 5.37, 3.26, z, 0.062, 5.18, 0.055, 0xffffff, lamp);
    }
    for (let j = 0; j < 6; j++) {
      const x = q * (0.59 + j * 0.76);
      box(x, 5.04, -1.18, 0.061, 0.09, 2.71, 0xffffff, warm);
      glow(x, 4.95, -0.04, 0.34, 0.45);
    }
    // Warm brass accents inset along the exposed opening.
    box(q * 2.82, 2.79, 0.384, 0.093, 5.52, 0.21, a, metal);
    gild(q * 2.82, 2.79, 0.499, 0.021, 5.51);
    for (const y of [1.57, 3.23, 4.95]) {
      box(q * 3.47, y, 0.21, 1.31, 0.048, 0.095, a, metal);
    }
  }
  if (style === "fins") {
    // A sloped green stone canopy, brass reveals and full-depth fins.
    for (let n = -18; n <= 18; n++) {
      const x = n * 0.22;
      const base = Math.max(5.53, 5.5 + x * 0.338);
      const top = 12.38 + x * 0.338;
      box(x, (base + top) / 2, 0.86, 0.226, top - base, 0.25, p, marble);
    }
    beam([-4.04, 11.01, 1.025], [4.04, 13.75, 1.025], 0.068, 0xffffff, warm);
    beam([0, 5.53, 1.025], [4.04, 6.87, 1.025], 0.068, 0xffffff, warm);
    gild(-2.02, 5.53, 1.025, 4.04, 0.052);
    gild(4.04, 10.31, 1.025, 0.047, 6.88);
    gild(-4.04, 8.27, 1.025, 0.047, 5.48);
  }
  // Bronze light wells and inlaid steps lead to each exhibition.
  // Light pools at the threshold and the rear wall anchor the displays.
  for (const q of both) {
    box(q * 4.11, 1.22, -3.21, 1.24, 1.7, 0.71, s, marble);
    box(q * 4.11, 2.09, -3.21, 1.28, 0.045, 0.78, a, metal);
    box(q * 4.11, 2.16, -3.21, 1.2, 0.042, 0.69, 0xffffff, lamp);
    glow(q * 4.11, 2.24, -3.17, 2.44, 1.22);
    for (let k = 0; k < 3; k++) {
      const x = q * (4.07 + k * 0.27);
      box(x, 2.51 + k * 0.16, -3.21, 0.21, 0.68 + k * 0.33, 0.25, p, mirror, Math.PI / 4);
    }
  }
  if (style === "fins") {
    for (let j = -19; j <= 19; j++) {
      const x = j * 0.31,
        h = 15.82 - Math.abs(x + 1.6) * 0.49;
      box(x, h - 0.078, 0.73, 0.314, 0.068, 0.15, 0xffffff, warm);
      if (Math.abs(j) === 19) gild(x, (h + 5.46) / 2, 0.76, 0.039, h - 5.46);
    }
    for (let j = 0; j < 3; j++) {
      const line = Array.from({ length: 9 }, (_, k) => [
        -5.45 + k * 1.36,
        5.93 + 0.42 * Math.sin(k * 0.78 + j * 0.48),
        -6.15 + j * 0.35,
      ]);
      curve(line, 0.029, 0xffffff, warm);
    }
  }
  const floorHeight =
    style === "ribbon"
      ? 0.84
      : style === "rotunda"
        ? 0.7
        : style === "stage"
          ? 0.92
          : style === "twin"
            ? 0.452
            : 0.387;
  if (layout === "fan" || layout === "suite" || layout === "stage" || layout === "niche") {
    for (const q of both) {
      for (let j = 0; j < 7; j++) {
        const z = -5 - j;
        box(q * 4.89, 6.39, z, 0.54, 0.1, 0.5, a, metal);
        box(q * 4.89, 6.33, z, 0.37, 0.028, 0.37, 0xffffff, lamp);
        glow(q * 4.89, 6.25, z, 1.53, 1.53);
      }
      beam(
        [q * 1.9, floorHeight + 0.016, -3],
        [q * 3.9, floorHeight + 0.016, -10],
        0.028,
        0xffffff,
        warm,
      );
    }
  }
  if (style === "ribbon" || style === "canopy" || style === "atelier") {
    for (const q of both) {
      disc(q * 3.4, 0.76, -7.1, 0.83, 1.04, s, marble);
      disc(q * 3.4, 1.29, -7.1, 0.85, 0.046, a, metal);
      for (let k = 0; k < 3; k++) {
        const x = q * (3.4 + k * 0.08),
          z = -7.1 - 0.09 * k;
        box(
          x,
          1.5 + k * 0.33,
          z,
          0.79 - k * 0.16,
          0.32,
          0.71 - k * 0.17,
          k === 1 ? p : s,
          stucco,
          0.35 * k,
        );
        box(x, 1.5 + k * 0.33, z, 0.072, 0.335, 0.74 - k * 0.17, a, mirror, 0.35 * k);
      }
    }
  }
  if (style === "fins" || style === "prism" || style === "rotunda") {
    for (const q of both) {
      box(q * 3.45, 0.62, -5.03, 1.79, 0.46, 0.79, p, wood);
      box(q * 3.45, 0.88, -5.03, 1.81, 0.13, 0.84, s, stucco);
      box(q * 3.45, 0.55, -5.03, 1.82, 0.038, 0.85, a, metal);
    }
  }
  // Inset floor lights, projected shadows and stone plinths stay behind the work.
  for (const side of both) {
    for (let k = 0; k < 4; k++) {
      const z = -5.98 - 1.57 * k;
      const x = side * (style === "library" || style === "exchange" ? 4.05 : 4.89);
      disc(x, 0.425, z, 0.19, 0.058, a, metal);
      disc(x, 0.459, z, 0.127, 0.032, 0xffffff, warm);
      glow(x, 0.623, z, 1.15, 1.36);
    }
    if (style === "library" || style === "exchange") {
      for (let k = 0; k < 4; k++)
        box(side * 4.21, 0.89 + k * 1.56, -7, 0.044, 0.03, 10.32, 0xffffff, lamp);
    }
    for (let k = 0; k < 3; k++) {
      const z = -3.62 - k * 3.88;
      box(side * 5.476, 3.02, z, 0.06, 5.47, 0.24, a, metal);
      glow(side * 5.39, 2.62, z + 0.16, 0.91, 6.14);
    }
    box(side * 3.24, 0.392, -6.59, 0.04, 0.023, 11.7, a, metal);
    box(side * 3.17, 0.393, -6.59, 0.022, 0.024, 11.7, 0xffffff, warm);
    // A hospitality desk and low seating visible through the doors.
    const x = side * 3.74;
    shadow(x, -7.98, 4.05, 2.8, floorHeight + 0.023);
    box(x, 0.693, -7.98, 1.74, 0.64, 0.78, p, stucco);
    box(x, 1.03, -7.98, 1.78, 0.09, 0.81, s, marble);
    box(x, 0.437, -7.98, 1.78, 0.073, 0.8, a, metal);
  }
  const signKit = nameplate(stop.entry, m, sign);
  const { logo, mount: plaqueMount } = signKit;
  logo.position.set(0, cap, faceZ + 0.21);
  group.add(logo, plaqueMount);
  finish();
  return { group, doors, logo, plaqueMount, signKit, floorHeight, width: circular ? 3.76 : 5.56 };
}
