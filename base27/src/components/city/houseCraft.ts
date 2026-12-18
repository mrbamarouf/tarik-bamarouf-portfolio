import * as T from "three";
import type { Kit } from "./houseKit";

export function craft(k: Kit) {
  const { zone, box, arch, orb, cylinder, beam, local, shade, disc, tile, rnd } = k;
  const pi = Math.PI;
  function lamp(x: number, y: number, z: number, a = 0.34) {
    cylinder(x, y, z, a * 0.31, a * 1.22, "bulb", 1, 8);
    for (const t of [-1, 1]) {
      cylinder(x, y + t * a * 0.63, z, a * 0.42, a * 0.11, "gold", 1, 8);
      cylinder(
        x,
        y + t * a * 0.836,
        z,
        a * (t > 0 ? 0.41 : 0.12),
        a * 0.32,
        "bronze",
        t > 0 ? 0.29 : 3.4,
        8,
      );
      orb(x, y + t * a, z, a * 0.098, a * 0.17, a * 0.098, "gold");
    }
    for (let i = 0; i < 8; i++)
      cylinder(
        x + Math.sin((i * pi) / 4) * a * 0.31,
        y,
        z + Math.cos((i * pi) / 4) * a * 0.31,
        a * 0.022,
        a * 1.26,
        "bronze",
        1,
        6,
      );
    for (const t of [-1, 1]) cylinder(x, y + t * a * 0.49, z, a * 0.339, a * 0.042, "bronze", 1, 8);
    tile(x, y, z + a * 0.34, a * 4, a * 4, "halo");
  }
  function sconce(x: number, y: number, z: number) {
    box(x, y, z + 0.023, 0.13, 0.51, 0.075, "bronze");
    box(x, y - 0.12, z + 0.155, 0.042, 0.055, 0.3, "gold");
    tile(x, y, z + 0.076, 1.28, 2.2, "halo");
    lamp(x, y, z + 0.27, 0.26);
  }
  function bay(x: number, y: number, z: number, w: number, h: number) {
    const s = h - w * 0.52;
    arch(x, y, z, w, s, h - s, 0.06, "lattice", 0.1, "infill");
    arch(x, y, z + 0.075, w, s, h - s, 0.06, "wood", 0.083);
    arch(x, y, z + 0.009, w + 0.19, s, h - s + 0.1, 0.076, "cream", 0.068);
    for (const sign of [-1, 1]) {
      box(x + sign * w * 0.255, y + s * 0.5, z + 0.095, 0.039, s, 0.065, "wood");
      box(x + sign * w * 0.45, y + s * 0.5, z + 0.105, 0.054, s, 0.076, "wood");
    }
    box(x, y + h * 0.49, z + 0.094, 0.055, h * 0.98, 0.092, "wood");
    for (let j = 0; j < 3; j++) {
      const xx = x + (j - 1) * w * 0.292;
      tile(
        xx,
        y + 0.532 * s,
        z + 0.094,
        w * 0.277,
        s * 0.723,
        "carved",
        j % 2 ? 0xede5dd : 0xb48e68,
      );
      tile(xx, y + 0.119 * s, z + 0.098, w * 0.276, s * 0.117, "relief");
    }
    for (let j = 3; j < 6; j += 2) box(x, y + s * 0.146 * j, z + 0.106, w, 0.019, 0.026, "wood");
    for (const f of [0.06, 0.47, 0.92, 1]) box(x, y + s * f, z + 0.113, w, 0.059, 0.078, "wood");
    for (const d of [-1, 1]) {
      box(x + d * w * 0.487, y + s * 0.49, z + 0.131, 0.065, s, 0.123, "wood");
      for (const v of [0.05, 0.48, 0.988])
        box(x + d * w * 0.487, y + s * v, z + 0.131, 0.103, 0.085, 0.133, "bronze");
    }
    box(x, y - 0.045, z + 0.11, w + 0.29, 0.12, 0.34, "cream");
  }
  function plant(x: number, y: number, z: number, h: number, urn = false, flower = 0) {
    shade(x, y, z, h * 1.61, h * 1.49);
    if (urn) {
      orb(x, y + h * 0.205, z, h * 0.171, h * 0.201, h * 0.171, "bronze");
      for (const q of [0.095, 0.267, 0.341])
        cylinder(x, y + h * q, z, h * (q > 0.29 ? 0.143 : 0.164), h * 0.017, "gold", 1, 24);
      cylinder(x, y + 0.373 * h, z, h * 0.159, h * 0.038, "gold");
      cylinder(x, y + 0.03 * h, z, h * 0.123, h * 0.055, "gold");
      cylinder(x, y + h * 0.398, z, h * 0.14, h * 0.014, 0x231c0f);
      for (let j = 0; j < 20; j++) {
        const turn = j * pi * 0.1;
        local(x, y, z, turn, () =>
          box(0, h * 0.184, h * 0.17, h * 0.009, h * 0.129, h * 0.013, "gold"),
        );
      }
      for (let i = 0; i < 13; i++) {
        const a = i * 2.41,
          b = 0.3 + rnd() * 0.23;
        let prior: [number, number, number] = [x, y + 0.375 * h, z];
        const rise = 0.839 + 0.22 * Math.cos(i * 3.84);
        for (let j = 1; j < 8; j++) {
          const t = j / 7,
            u = Math.cos(a) * t * b,
            v = Math.sin(a) * t * b;
          const l = 0.375 + rise * t - 0.46 * t * t;
          const tip: [number, number, number] = [x + u * h, y + l * h, z + v * h];
          beam(prior, tip, h * 0.0033, 0x524827);
          prior = tip;
          local(x + u * h, y + l * h, z + v * h, -a, () => {
            for (const s of [-1, 1])
              local(
                0,
                0,
                0,
                s * 1.018,
                () =>
                  k.leaf(
                    h * 0.092,
                    0,
                    0,
                    h * 0.125,
                    0.016 * h,
                    0.015 * h,
                    (i + j) % 3 ? 0x45632a : 0x2d4418,
                  ),
                0,
                rise - 1.3 * t,
              );
          });
        }
      }
      y += h * 0.38;
      h *= 0.66;
    }
    for (let j = 0; j < 21; j++) {
      const a = j * 2.4,
        b = h * (0.14 + rnd() * 0.53),
        l = h * (0.43 + rnd() * 0.61) * (1 - (b / h) * 0.63);
      const u = x + Math.cos(a) * b,
        v = z + Math.sin(a) * b;
      beam([x, y, z], [u, y + l, v], h * 0.008, 0x455021, 0.3);
      local(u, y + l, v, -a, () => {
        local(
          0,
          0,
          0,
          0,
          () =>
            k.leaf(
              0,
              0,
              0,
              h * 0.164,
              h * 0.022,
              h * 0.057,
              [0x2f431f, 0x688130, 0x66732b, 0x283b11, 0x8e9738][j % 5],
            ),
          0,
          0.14 + rnd() * 0.82,
        );
        if (flower && j % 3 === 0)
          for (let q = 0; q < 4; q++)
            k.leaf(
              Math.cos(q * 1.57) * h * 0.044,
              h * 0.049,
              h * 0.044 * Math.sin(q * 1.57),
              h * 0.041,
              h * 0.041,
              h * 0.043,
              flower,
            );
      });
    }
  }
  function palm(x: number, z: number, h: number) {
    shade(x, 0, z, 5, 5);
    const lean = (rnd() - 0.5) * 0.65;
    for (let i = 0; i < 54; i++)
      cylinder(
        x + lean * (i / 54) ** 2,
        ((i + 0.5) * h) / 54,
        z,
        0.207 + (1 - i / 54) * 0.107,
        h / 48,
        i % 3 ? "wood" : "bronze",
        1.128,
        10,
      );
    // Individual cascading, feathered fronds. All leaflets share one mesh.
    const positions: number[] = [],
      colors: number[] = [];
    function leaf(a: number[], b: number[], c: number[], col: T.Color) {
      positions.push(...a, ...b, ...c);
      colors.push(...col.toArray(), ...col.toArray(), ...col.toArray());
    }
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.4,
        L = (0.29 + (0.79 * i) / 26) * (0.84 + rnd() * 0.21) * h * 0.49;
      const top = 3.18 - i * 0.083,
        fall = 0.56 + i * 0.118;
      const point = (u: number, q = 0, drip = 0) =>
        [
          x + lean + L * u * Math.cos(angle) - q * Math.sin(angle),
          h + top * u - fall * u * u - drip,
          z + L * u * Math.sin(angle) + q * Math.cos(angle),
        ] as [number, number, number];
      for (let j = 0; j < 36; j++) {
        const u = j / 36;
        const color = new T.Color(
          [0x36401d, 0x647332, 0x586929, 0x37441c, 0x798436][i % 5],
        ).multiplyScalar(0.53 + rnd() * 0.84);
        for (const d of [-1, 1]) {
          const spread = (0.075 + Math.sin(u * pi) ** 0.7 * 0.353) * d;
          const b = point(u + 0.093, spread, 0.072 + rnd() * 0.287);
          leaf(point(u), b, point(u + 0.041), color);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return new T.Mesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }));
  }
  return { palm, lamp, sconce, plant, bay };
}
export type Craft = ReturnType<typeof craft>;
