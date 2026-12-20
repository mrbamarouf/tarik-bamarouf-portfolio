import * as T from "three";
import heroURL from "../../assets/cinematic-hero.webp";
import type { Kit } from "./houseKit";
import type { Craft } from "./houseCraft";
import { landing, doorX, gateX } from "./houseRoute";

export function plaza(group: T.Group, k: Kit, f: Craft) {
  const { box, local, rnd, beam, cylinder, tile, caption, disc, shade, orb, arch } = k;
  const { palm, bay, plant, sconce, lamp } = f;
  const wall = -21.56,
    pi = Math.PI;
  box(0, -0.14, -58, 150, 0.28, 158, "paving");
  const hero = k.image(heroURL);
  k.material("classic", {
    map: hero,
    emissiveMap: hero,
    emissive: 0xffffff,
    emissiveIntensity: 0.94,
  });
  const shutters: T.Group[] = [];
  for (const side of [-1, 1]) {
    const gate = side * gateX;
    local(gate, 0, -19.81, 0, () => {
      arch(0, 0, -0.8, 4.65, 3.82, 2.37, 1.7, "cream", 1.76, "wall");
      for (let j = 0; j < 4; j++)
        arch(
          0,
          0,
          0.91 + j * 0.072,
          4.67 + j * 0.236,
          3.82,
          2.38 + j * 0.116,
          0.074,
          j === 1 ? "stone" : "cream",
          0.121,
        );
      box(0, 7.485, 0, 8.17, 1.65, 1.81, "cream");
      for (const d of [-1, 1]) {
        const px = d * 3.51;
        box(px, 4, 0.9, 0.64, 8, 0.29, "cream");
        for (const y of [0.18, 3.8, 7.99]) box(px, y, 1, 0.84, 0.18, 0.48, "stone");
        sconce(px, 2.64, 1.065);
        if (d === side) box(d * 6.8, 3.37, -0.45, 5.5, 6.75, 1.57, "stone");
        if (d === side) bay(d * 5.31, 3.13, 0.34, 1.47, 2.6);
        if (d === side) box(d * 5.31, 3.08, 0.48, 1.88, 0.2, 0.83, "wood");
      }
      for (const [y, w, d] of [
        [8.29, 8.51, 2.22],
        [8.49, 8.73, 2.4],
        [0.12, 1, 0.7],
      ])
        if (y > 1) box(0, y, 0, w, 0.18, d, "cream");
      for (let i = -10; i <= 10; i++) box(i * 0.385, 8.11, 0.96, 0.19, 0.32, 0.34, "stone");
      caption("gate" + side, 0, 7.22, 1, 5.48, 0.86, side < 0 ? "PORTFOLIO 26" : "CITY 27 · 3D");
      cylinder(0, 5.72, 0, 0.024, 0.97, "bronze");
      lamp(0, 4.81, 0, 0.48);
      for (const t of [-1, 1]) {
        shade(t * 3.6, 0, 1, 3.75, 4.5);
        disc(t * 3.36, 0.009, 1.37, 1.78, 1.76, "halo");
      }
      if (side < 0) {
        box(0, 3.21, -5.53, 10, 6.42, 0.4, "wood");
        box(0, 2.51, -5.28, 8.22, 4.73, 0.097, "gold");
        tile(0, 2.51, -5.22, 8.1, 4.56, "classic");
        for (const d of [-1, 1]) box(d * 4.25, 3, -3.03, 0.4, 6, 5, "wood");
        box(0, 6, -3.03, 8.59, 0.31, 5, "wood");
      }
    });
    const x = side * Math.abs(doorX);
    // Seven 150mm risers, 323mm stone treads and a full, level landing.
    box(x, landing / 2, -21.01, 2.62, landing, 1.56, "cream");
    for (let i = 0; i < 7; i++) {
      const y = (i + 1) * 0.15,
        z = -18.15 - (i + 0.5) * 0.323;
      box(x, y * 0.5, z, 2.62, y, 0.324, "cream");
      box(x, y - 0.024, z + 0.014, 2.64, 0.048, 0.387, "cream");
      box(x, y - 0.063, z + 0.168, 2.48, 0.021, 0.012, "bronze");
    }
    for (const d of [-1, 1]) {
      const u = x + d * 1.265;
      for (let i = 0; i < 7; i++)
        box(
          u,
          (0.82 + i * 0.15) / 2,
          -18.15 - (i + 0.5) * 0.323,
          0.23,
          0.82 + i * 0.15,
          0.325,
          "cream",
        );
      local(
        u,
        1.34,
        -19.28,
        0,
        () => box(0, 0, 0, 0.277, 0.119, 2.57, "stone"),
        Math.atan(0.15 / 0.323),
      );
      beam([u, 0.961, -18.15], [u, 2.013, -20.41], 0.04, "bronze");
      beam([u, 2.013, -20.41], [u, 2.013, wall], 0.04, "bronze");
      for (const [z, y] of [
        [-18.15, 0.952],
        [-20.4, 2.01],
        [wall, 2.01],
      ])
        cylinder(u, y / 2, z, 0.035, y, "gold");
      box(u, 0.935, -20.95, 0.244, 1.87, 1.1, "cream");
      box(u, 0.5, -18.18, 0.345, 1, 0.34, "cream");
      lamp(u, 1.19, -18.18, 0.18);
    }
    const wing = side * 6.55;
    box(wing, 4.72, wall - 0.48, 7.08, 9.45, 0.94, "rose");
    box(wing, 6.14, wall + 0.12, 6.29, 3.89, 0.43, "cream");
    for (let j = -2; j <= 2; j++) bay(wing + j * 1.221, 4.73, wall + 0.36, 0.83, 2.9);
    for (const j of [-1, 1]) bay(wing + j * 0.74, 1.16, wall + 0.04, 1.06, 2.31);
    for (const j of [-1, 1]) sconce(wing + j * 2.48, 2.35, wall + 0.04);
    box(side * 3.25, 4.7, wall - 0.13, 0.49, 9.4, 0.69, "rose");
    if (side > 0) {
      box(x, 2.56, wall + 0.15, 1.91, 2.99, 0.14, "wood");
      tile(x, 2.56, wall + 0.227, 1.91, 2.99, "door");
    }
    for (const d of [-1, 1]) {
      box(x + d * 1.187, 2.7, wall, 0.43, 3.31, 0.84, "cream");
      box(x + d * 1.028, 2.553, wall + 0.373, 0.123, 3.02, 0.18, "wood");
      box(x + d * 1.18, 3.793, wall + 0.539, 0.145, 0.66, 0.36, "wood");
      beam([x + d * 1.18, 3.23, wall + 0.48], [x + d * 1.18, 4.02, wall + 1.13], 0.069, "bronze");
    }
    box(x, 4.07, wall + 0.69, 2.8, 0.18, 1.53, "wood");
    for (const d of [-1, 1])
      local(
        x + 0.67 * d,
        4.32,
        wall + 0.72,
        0,
        () => box(0, 0, 0, 1.48, 0.13, 1.52, "wood"),
        0,
        -d * 0.254,
      );
    lamp(x, 3.737, wall + 0.81, 0.237);
    for (const d of [-1, 1]) {
      tile(x + 1.182 * d, 3.777, wall + 0.727, 0.154, 0.566, "relief");
      box(x + d * 1.064, 3.861, wall + 1.178, 0.084, 0.248, 0.117, "bronze");
    }
    for (let i = -8; i <= 8; i++)
      box(x + 0.15 * i, 3.981, wall + 1.372, 0.071, 0.079, 0.222, "wood");
    tile(x, 3.722, wall + 0.366, 1.776, 1.094, "halo");
    disc(x, landing + 0.018, -20.776, 2.353, 1.456, "halo");
    for (const d of [-1, 1]) {
      local(wing + d * 1.78, 0, wall + 0.36, 0, () => {
        for (let j = 0; j < 11; j++) {
          local(
            0,
            3.5 + j * 0.097,
            0.041,
            0,
            () => box(0, 0, 0, 0.069, 0.069, 0.152, "bronze"),
            0,
            pi * 0.25,
          );
        }
      });
    }
    const garden = side * 6.65;
    box(garden, 0.101, -18.77, 6.82, 0.21, 4.49, "cream");
    box(garden, 0.22, -18.78, 6.62, 0.046, 4.34, "grass");
    for (let j = 0; j < 46; j++)
      plant(
        garden + (rnd() - 0.5) * 5.91,
        0.244,
        -16.94 - rnd() * 3.39,
        0.38 + rnd() * 0.91,
        false,
        j % 4 === 0 ? 0xa80942 : j % 3 ? 0 : 0xffefd4,
      );
    for (let j = 0; j < 4; j++) {
      const x = side * (3.89 + j * 1.547);
      plant(
        x,
        0.241,
        -19.8 + 0.195 * Math.sin(j * 4.12 + side),
        1.87 + 0.52 * Math.cos(j * 2.74 + side),
        false,
        j % 2 ? 0xffecd3 : 0,
      );
      shade(x, 0.245, -19.85, 2.19, 2.46);
    }
    for (let j = 0; j < 7; j++) {
      const x = garden - 2.95 + j;
      tile(x, 1.74, wall + 0.503, 1.621, 3.25, "halo", 0xdfa775);
      disc(x, 0.261, -18.71, 2.15, 3.59, "halo");
    }
    for (let j = 0; j < 5; j++) {
      const p = side * (3.87 + j * 1.42);
      cylinder(p, 0.43, -16.67, 0.087, 0.48, "bronze");
      lamp(p, 0.747, -16.67, 0.126);
      disc(p, 0.014, -16.27, 1.42, 2.24, "halo");
    }
    for (const [xx, z, h] of [
      [8.78, -17.72, 9.24],
      [11.14, -26, 9.2],
      [7.67, -26, 11.9],
      [18.67, -13.69, 10.01],
      [6.18, -3.68, 7.34],
      [20.5, -24, 9.1],
    ]) {
      const tree = palm(xx * side, z, h);
      tree.castShadow = true;
      group.add(tree);
    }
    for (let j = 0; j < 4; j++) {
      local(
        side * (4.82 + j * 1.36),
        0.85,
        -16.75 - rnd() * 0.18,
        side * (0.12 + rnd() * 0.25),
        () => tile(0, 0, 0, 1.72, 0.86, "bloom"),
        -0.33,
      );
    }
    for (let i = 0; i < 4; i++) {
      const u = side * (5.92 + i * 0.69);
      plant(u, 0, -3.75 - rnd() * 0.8, 0.95 + rnd() * 0.65, true, i % 2 ? 0xd41666 : 0xd54871);
    }
    // Continuous perimeter garden outside the lateral portals.
    local(side * 25, 0, -11, (-side * pi) / 2, () => {
      box(0, 3.75, 0, 24, 7.5, 1.25, "cream");
      for (let j = -3; j <= 3; j++) {
        bay(j * 3, 3.61, 0.69, 1.714, 2.88);
        sconce(j * 3, 2.35, 0.69);
        plant(j * 3, 0, 1.93, 2.71, true);
      }
    });
    box(side * 24, 2.98, -19.93, 12, 5.96, 1.41, "cream");
    for (let j = 0; j < 5; j++) {
      const x = side * (19.25 + 2.27 * j);
      bay(x, 1.85, -19.18, 1.51, 3.01);
      plant(x, 0, -18.13, 1.92, true);
    }
    for (let j = 0; j < 5; j++)
      plant(side * (15.89 + rnd() * 2), 0, -15 - rnd() * 2, 1.3 + rnd(), true, 0xd21551);
    tile(side * 17.5, 5, -18.57, 1.94, 0.96, "bloom");
    box(side * 10.25, 3.176, -22.46, 1.425, 6.35, 1.28, "stone");
    // At the edge of the forecourt, side gardens extend behind the colonnade.
    for (let j = 0; j < 3; j++) {
      const x = side * (3.82 + j * 0.42),
        z = -3.93 - j * 0.38;
      plant(x, 0, z, 0.842 + j * 0.19, true, 0xb40738);
      local(x, 0.663, z, side * 0.5, () => tile(0, 0, 0.31, 1.037, 0.641, "bloom"), -0.56);
    }
  }
  box(0, 6.76, wall - 0.083, 6.11, 5.43, 0.83, "cream");
  box(0, 2.56, wall, 0.935, 3.14, 0.73, "cream");
  for (let i = 0; i < 4; i++) bay((i - 1.5) * 1.48, 4.85, wall + 0.38, 1.142, 3.8);
  box(0, 9.5, -24.12, 21.69, 0.46, 8.62, "cream");
  box(0, 9.18, -22.7, 21.45, 0.167, 5.7, "wood");
  for (let j = -24; j <= 24; j++) {
    const x = j * 0.402;
    box(x, 10.11, -20.43, 0.032, 0.79, 0.032, "bronze");
    if (j < 24)
      for (const m of [-1, 1])
        beam([x, 10.12, -20.43], [x + 0.201, 10.12 + 0.289 * m, -20.43], 0.019, "bronze");
    if (j > -24)
      for (const m of [-1, 1])
        beam([x, 10.12, -20.43], [x - 0.201, 10.12 + 0.289 * m, -20.43], 0.019, "bronze");
  }
  for (const y of [9.8, 10.43]) box(0, y, -20.43, 19.4, 0.045, 0.058, "bronze");
  box(0, 0.154, -14.33, 3.87, 0.32, 1.42, "cream");
  box(0, 0.324, -14.33, 3.72, 0.048, 1.29, "grass");
  for (let j = 0; j < 12; j++)
    plant(
      (rnd() - 0.5) * 3.3,
      0.35,
      -14.6,
      0.49 + rnd() * 0.46,
      false,
      j % 2 ? 0xffffff : 0xca3e5a,
    );
  for (const d of [-1, 1]) {
    plant(d * 1.607, 0.344, -13.97, 0.87, false, 0xffecbf);
    lamp(d * 1.661, 0.497, -13.748, 0.139);
    disc(d * 1.629, 0.013, -13.364, 1.43, 1.71, "halo");
  }
  box(0, 0.896, -13.91, 2.73, 1.16, 0.32, "cream");
  caption("dar", 0, 0.924, -13.695, 2.47, 0.937, "دار طارق", "TARIK’S HOUSE");
  for (const x of [-1.24, 1.24]) lamp(x, 0.505, -13.62, 0.14);
  for (const dir of [-1, 1]) {
    const door = new T.Group();
    door.position.set(doorX + dir * 0.954, landing, wall + 0.21);
    shutters.push(door);
    k.zone(door, () => {
      box(-dir * 0.476, 1.46, 0, 0.95, 2.92, 0.131, "wood");
      k.doorLeaf(dir);
      const pull = -dir * 0.89;
      cylinder(pull, 1.493, 0.119, 0.016, 0.376, "gold");
      for (const y of [1.305, 1.681]) {
        orb(pull, y, 0.074, 0.035, 0.041, 0.016, "bronze");
        beam([pull, y, 0.067], [pull, y, 0.122], 0.017, "gold");
      }
    });
  }
  return shutters;
}
