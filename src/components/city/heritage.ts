import * as T from "three";
import type { kit, Palette } from "./architecture";

// A non-interactive paired timber door, built into the set-back bays rather
// than the path. The pointed arch consists of two intersecting circular arcs.
export function heritageDoor(
  tools: Pick<ReturnType<typeof kit>, "box" | "beam" | "put" | "cylinder" | "shadow">,
  m: Palette,
  x: number,
  z: number,
  face: number,
  teal: boolean,
) {
  const { box, beam, put, cylinder, shadow } = tools;
  const timber = teal ? 0x37a79b : 0xe4ae81,
    trim = teal ? 0x116e64 : 0xae6d40;
  const stone = 0xffe9cf;
  const Z = (depth: number) => z + face * depth;
  shadow(x, Z(0.44), 3.78, 2.98);
  box(x, 0.09, Z(0.29), 2.47, 0.18, 0.83, stone, m.marble);
  box(x, 1.64, Z(0.035), 2.14, 3.23, 0.1, 0x291f17, m.wood);
  box(x, 1.82, Z(0.16), 0.083, 3.32, 0.11, trim, m.wood);
  for (const d of [-1, 1]) {
    const u = x + d * 0.469;
    box(x + 1.03 * d, 1.28, Z(0.21), 0.24, 2.58, 0.45, stone, m.stucco);
    box(x + 1.03 * d, 0.35, Z(0.23), 0.33, 0.37, 0.53, stone, m.limestone);
    box(x + 0.927 * d, 1.28, Z(0.275), 0.061, 2.58, 0.42, 0xd1ae82, m.marble);
    box(u, 1.66, Z(0.114), 0.822, 2.97, 0.065, timber, m.wood);
    for (const y of [0.76, 1.67, 2.58]) {
      box(u, y, Z(0.149), 0.72, 0.8, 0.034, trim, m.wood);
      box(u, y, Z(0.18), 0.615, 0.698, 0.053, timber, m.wood);
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        const node = (r: number, l: number) => [
          u + Math.sin(l) * r,
          y + Math.cos(l) * r * 1.14,
          Z(0.218),
        ];
        beam(node(0.064, a - 0.22), node(0.259, a), 0.035, j % 2 ? 0xb8793e : 0xd9a056, m.metal);
        beam(node(0.259, a), node(0.259, a + Math.PI / 6), 0.024, 0xffcb73, m.metal);
      }
      put(cylinder, m.metal, 0xc8934e, u, y, Z(0.235), 0.086, 0.079, 0.086, Math.PI / 2);
    }
    for (let i = 0; i < 6; i++)
      put(
        cylinder,
        m.metal,
        0x6d4721,
        x + d * 0.814,
        0.42 + i * 0.47,
        Z(0.18),
        0.026,
        0.046,
        0.026,
        Math.PI / 2,
      );
    for (const [r, width, depth] of [
      [1.32, 0.21, 0.34],
      [1.46, 0.076, 0.407],
      [1.2, 0.048, 0.443],
    ]) {
      const node = (i: number) => [
        x + d * (Math.cos((i * 1.33) / 12) * r - 0.303),
        2.48 + Math.sin((i * 1.33) / 12) * r,
        Z(depth),
      ];
      for (let j = 0; j < 12; j++) beam(node(j), node(j + 1), width, stone, m.stucco);
    }
    for (let i = 0; i <= 9; i++) {
      const dx = i * 0.084;
      const h = Math.sqrt(1.25 ** 2 - (dx + 0.303) ** 2);
      box(x + dx * d, 2.48 + h / 2, Z(0.055), 0.09, h, 0.084, trim, m.wood);
    }
  }
}
