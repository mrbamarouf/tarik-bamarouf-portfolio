import type { kit } from "./architecture";
import type { Finishes } from "./finishes4";

// A fan-shaped titanium EX Events auditorium, separate from the office
// towers. The stepped canopy overhangs the glass and keeps the sign clear.
export function venueExterior(k: ReturnType<typeof kit>, m: Finishes, top: number) {
  const { box, beam, put, cylinder, shadow } = k;
  const iron = 0x202329,
    bronze = 0x62768a;
  box(0, top + 1.3, -4.54, 12.15, 2.64, 7.2, iron, m.metal);
  box(0, top + 2.6, -5.8, 9.42, 1.85, 5.25, 0x202838, m.wood);
  for (const side of [-1, 1]) {
    const x = side * 5.18;
    box(x, top * 0.5, -3.43, 2.06, top, 6.92, 0x101b29, m.marble);
    box(x, 2, -0.17, 2, 4, 0.33, 0x1a212b, m.mirror);
    for (let j = 0; j < 8; j++) {
      const x = side * (4.28 + j * 0.259);
      box(x, top / 2, 0.16, 0.105, top, 0.45, bronze, m.metal);
      box(x, top / 2, 0.4, 0.024, top - 0.21, 0.026, 0x7acfff, m.enamel);
    }
    for (let j = 0; j < 16; j++) {
      const z = -j * 0.485;
      box(side * 6.198, top / 2, z, 0.24, top, 0.118, bronze, m.metal);
    }
    shadow(x, -2.57, 6.75, 12);
    shadow(x, 0.18, 5.72, 2);
  }
  // Recessed, raked light towers frame the stage without crossing the logo.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (3.15 + i * 0.23);
      beam([x, 3.65, 0.22], [x + side * 0.24, top - 0.06, 0.22], 0.108, iron, m.metal);
      beam(
        [x, 3.68, 0.28],
        [x + side * 0.24, top - 0.09, 0.28],
        0.029,
        i % 2 === 0 ? 0x61cbff : 0xc9f4ff,
        m.enamel,
      );
    }
  }
  for (let j = -30; j <= 30; j++) {
    const f = j / 30,
      x = f * 6.1;
    const crest = top + 2.15 + 1.36 * Math.cos(f * 2.14);
    const z = 1.23 - 0.47 * f * f;
    beam([x, top - 0.06, 0.11], [x * 1.13, crest, z], 0.158, bronze, m.metal);
    beam([x * 1.13, crest, z], [x * 1.08, top + 2.33, -6.5], 0.16, 0x304359, m.metal);
    if (j % 2 === 0)
      beam([x, top, 0.145], [x * 1.13, crest - 0.06, z + 0.06], 0.031, 0xbfeaff, m.enamel);
  }
  for (let i = 0; i < 3; i++) {
    const width = 9.4 + i * 0.34,
      reach = 1.53 + i * 0.19;
    box(0, 3.32 + i * 0.096, reach / 2 - 0.12, width, 0.101, reach, 0x172536, m.metal);
    box(0, 3.32 + i * 0.096, reach - 0.121, width, 0.02, 0.027, 0xb6e8ff, m.enamel);
  }
  for (let j = -9; j <= 9; j++)
    for (const z of [0.42, 0.85, 1.26])
      put(cylinder, m.warm, 0xdefaff, 0.46 * j, 3.26, z, 0.045, 0.028, 0.045);
}
