import { signSize } from "./signSize";
import { upperStoreys } from "./upper5";
import { dressRoom } from "./rooms5";
import { venueExterior } from "./venue5";
import * as T from "three";
import type { Loader } from "./textureLoader";
import { kit } from "./architecture";
import type { Finishes as Palette } from "./finishes4";
import { zoneAt, isVenue, type Plot } from "./road3";

// Structural finish, sign ground, metalwork, upper-storey finish, storeys.
// The sign ground is part of the lintel. Its contrast follows
// the actual, unmodified artwork in collection.ts.
type Finish = [number, number, number, number, number];
const finishes: Record<string, Finish> = {
  "circle-section": [0xb73324, 0x321e1b, 0xe1c4a0, 0xe34e2c, 2],
  "tarta-de-amor": [0x7a4533, 0xffe3b7, 0xc18b50, 0xa45e46, 1],
  "opal-stones": [0x103a34, 0x07352d, 0xc9ad6d, 0x286057, 3],
  "couture-experience": [0x31252b, 0x241d20, 0xe0c5a2, 0x443328, 2],
  "norx-paints": [0x254043, 0x223436, 0xd69a3f, 0x425451, 1],
  pakman: [0x645644, 0xe8d5b4, 0xe5a54c, 0x624437, 2],
  "noor-bamarouf": [0x763e42, 0x61353c, 0xe5a886, 0x65372c, 3],
  sip: [0x372618, 0x0e0d09, 0xf9a547, 0xb47434, 1],
  "giraffe-travel-tourism": [0x95613e, 0x061429, 0xd8a552, 0x11365c, 1],
  jorof: [0x10465a, 0xead4ae, 0xa9b7ac, 0x245e6a, 1],
  "lily-home-spa": [0x44554d, 0x384d45, 0xd1af85, 0x7f986e, 1],
  "pikmon-store": [0x163c78, 0x0e3061, 0xf3c446, 0xc84837, 1],
  "ex-events-exhibitions": [0x16202e, 0x080f1c, 0x907561, 0x224772, 12],
  "first-advance": [0x064835, 0xefe5cb, 0xceaa64, 0x1b5150, 16],
  "mahn-platform": [0x283d58, 0x202a42, 0xe2ae53, 0x3d566f, 8],
  "osama-bin-mahfouz-law-firm": [0x26252d, 0x17171e, 0xc9a269, 0x37444c, 11],
  "bamarouf-studio": [0x302822, 0x241e1a, 0xffce91, 0x674e40, 9],
  "khalid-bamarouf": [0x202020, 0x14161c, 0xd9a050, 0x313946, 14],
  "double-act": [0x291d37, 0x1d1727, 0xd98f38, 0x443954, 13],
  "sultan-maarouf-law-office": [0x0b313a, 0x082c35, 0xb98950, 0x284953, 7],
  "bama-smart-solution": [0x102c4e, 0xdae8ed, 0x33b8fb, 0x2c6486, 15],
  "mohammed-bawazir-trading": [0x0a4e40, 0xe3ddcb, 0x99b9a8, 0x2a5a56, 10],
};

export function buildShop(...args:Parameters<typeof shopStages>) {
  const work=shopStages(...args);
  for(;;){const step=work.next();if(step.done)return step.value}
}
export function* shopStages(
  plot: Plot,
  m: Palette,
  room: T.Texture,
  night: { value: number },
  secondary: T.Texture,
  details: Loader,
) {
  const group = new T.Group();
  const tools = kit(group, m);
  const { box, put, beam, shadow, glow, cylinder, finish } = tools;
  const id = plot.slug!;
  group.name = "shop:" + id;
  const zone = isVenue(plot.at) ? "venue" : zoneAt(plot.at);
  const balad = zone === "al-balad",
    sea = zone === "waterfront";
  // The centreline in local coordinates also anchors the camera and hit box.
  // Keep both door leaves, adjoining glazing, hardware and steps on this axis.
  const entry = 0;
  const [frame, fascia, brass, upper, floors] = finishes[id] ?? [
    0x473423,
    0x31271e,
    0xc59752,
    0x4d493c,
    balad ? 2 : 8,
  ];
  const trim = balad ? m.wood : m.metal;
  const h = zone === "towers" || zone === "industrial" || zone === "aviation" || zone === "legal" ? 3.58 : 3.33;
  const { lintel, logoWidth, logoHeight } = signSize(id, zone);
  const top = h + lintel;
  const D = 6.35,
    R = 4.15,
    edge = sea ? -1.03 : 0;
  const front = sea ? 0.37 : 0.2;
  const sides = [-1, 1];
  const cool = id === "ex-events-exhibitions" || id === "bama-smart-solution";
  const light = cool ? 0x71caff : 0xfff1cf;
  const wall = balad ? 0xffe2b7 : frame;
  const body = balad ? m.limestone : m.metal;
  let can: T.Mesh | undefined;

  // Closed shell with a real reveal, wrapped returns and recessed display.

  if (!sea) {
    box(0, 0.07, -D / 2, 2 * R, 0.14, D, brass, m.marble);
    box(0, h + lintel / 2, -D / 2, 2 * R, lintel, D, frame, trim);
  }
  box(entry, 0.094, 0.1, 2.36, 0.17, 0.8, 0xf5e5d3, m.marble);
  box(entry, 0.073, 0.3, 2.62, 0.14, 0.76, 0xf5e5d3, m.marble);
  box(0, h / 2, -D + 0.09, 2 * R, h, 0.18, wall, body);

  yield;
  group.add(dressRoom(id, room, h, sea, night));
  // A recessed window around the corner reveals real shelves, downlights
  // and deep jambs. Its second line of sight uses a separate, tighter angle.
  const corner = new T.Group();
  corner.name = "window:" + id;
  if (zone !== "venue") group.add(corner);
  const bayMat = new T.MeshBasicMaterial({ map: secondary, toneMapped: false, color: 0xe3dcd8 });
  const shell = balad ? m.stucco : m.marble;
  for (const side of sides) {
    const span = D + edge;
    const z0 = (edge - D) / 2;
    const x = side * R;
    box(x, h * 0.5, z0, 0.19, h, span, balad ? 0xebd5b8 : frame, shell);
    box(x + side * 0.052, 0.16, z0, 0.32, 0.32, span + 0.04, frame, trim);
    box(x, h - 0.08, z0, 0.33, 0.16, span + 0.04, frame, trim);
    if (zone !== "venue") {
      const window = new T.PlaneGeometry(span - 0.24, h - 1.02);
      const aspect = (span - 0.24) / (h - 1.02);
      const uv = window.getAttribute("uv");
      const v = Math.min(1, 1.72 / aspect);
      for (let i = 0; i < uv.count; i++) uv.setY(i, (1 - v) * 0.37 + uv.getY(i) * v);
      const view = new T.Mesh(window, bayMat);
      view.position.set(x + side * 0.17, 1.72, z0);
      view.rotation.y = (side * Math.PI) / 2;
      corner.add(view);
    }
    for (let i = 0; i < 3; i++) {
      const pitch = span / 3;
      const z = edge - (i + 0.5) * pitch;
      const atCorner = i === 0;
      const pane = atCorner && balad ? m.wood : sea ? m.curtain : m.mirror;
      box(x + side * 0.11, 1.82, z, 0.06, h - 0.96, pitch - 0.18, frame, trim);
      box(x + side * 0.147, 1.82, z, 0.026, h - 1.12, pitch - 0.32, sea ? 0x637181 : upper, pane);
      box(x + side * 0.2, 0.5, z, 0.28, 0.081, pitch - 0.08, balad ? 0xe9d3bc : frame, shell);
      for (const k of [-1, 1])
        box(x + side * 0.19, 1.76, z + k * (pitch * 0.5 - 0.12), 0.19, h - 0.63, 0.09, frame, trim);
      if (i === 2) {
        const count = balad ? 7 : 5;
        for (let n = 0; n < count; n++) {
          const t = (n + 0.5) / count - 0.5;
          box(
            x + side * 0.213,
            1.82,
            z + t * (pitch - 0.28),
            0.12,
            h - 1.06,
            0.047,
            frame,
            trim,
            side * 0.45,
          );
        }
      }
      box(x + side * 0.22, 1.76, z, 0.067, h - 0.96, pitch - 0.27, 0xcbdce6, m.glass);
      box(x + side * 0.2, 2.91, z, 0.18, 0.095, pitch - 0.15, frame, trim);
      box(x + side * 0.14, h + lintel * 0.5, z, 0.18, lintel - 0.026, pitch - 0.03, frame, trim);
    }
    box(side * 4.088, 1.74, edge - 0.44, 0.117, h - 0.13, 1.03, frame, trim);
  }
  const newFloorLight = new T.PlaneGeometry();
  // Narrow contact occlusion under the shoe and both stone returns.
  shadow(0, -1.9, 14, 11);
  shadow(0, -0.06, 10.46, 1.3);
  for (const side of sides) shadow(side * R, -3.2, 1.7, 8.97);
  for (const x of [-2.63, 0, 2.63])
    put(
      newFloorLight,
      m.aura,
      cool ? 0x446480 : 0x63442d,
      x,
      0.029,
      0.32,
      3.32,
      4.11,
      1,
      -Math.PI / 2,
    );
  shadow(entry, 0.38, 4.52, 1.56);

  // The curved pavilions keep a flat double door and a continuous canopy.
  // Every glazed bay is a chord. The same profile is extruded for both
  // floor and ceiling, closing the corners without overlapping slab faces.
  const knots = [
    -R,
    ...(sea ? [-3.9, -3.52, -3.1] : []),
    entry - 0.94,
    entry,
    entry + 0.94,
    ...(sea ? [3.1, 3.52, 3.9] : []),
    R,
  ];
  const curve = (x: number) =>
    sea ? 0.13 - 1.16 * Math.pow(Math.max(0, Math.abs(x) - 2.7) / (R - 2.7), 2) : 0;
  if (sea) {
    function slab(offset: number) {
      const footprint = new T.Shape();
      footprint.moveTo(-R, D);
      for (const x of knots) footprint.lineTo(x, -curve(x) - offset);
      footprint.lineTo(R, D);
      footprint.closePath();
      return new T.ExtrudeGeometry(footprint, { depth: 1, bevelEnabled: false }).rotateX(
        -Math.PI / 2,
      );
    }

    put(slab(0.06), m.marble, brass, 0, 0, 0, 1, 0.14, 1);
    put(slab(0.24), m.signage, fascia, 0, h, 0, 1, lintel, 1);
  }
  for (let j = 0; j < knots.length; j++) {
    const a = knots[j]!,
      z = curve(a);
    const pier = j === 0 || j === knots.length - 1;
    const jamb = Math.abs(Math.abs(a - entry) - 0.94) < 0.001;
    const width = pier ? 0.18 : jamb ? 0.073 : 0.034;
    box(a, h / 2, z, width, h, width + 0.11, frame, trim);
    if (pier || jamb) {
      box(a, 0.24, z, width + 0.085, 0.45, width + 0.19, frame, trim);
    }
    if (j + 1 === knots.length) break;
    const b = knots[j + 1]!,
      x = (a + b) / 2,
      p = (z + curve(b)) / 2;
    const w = Math.hypot(b - a, z - curve(b)),
      yaw = Math.atan2(z - curve(b), b - a);
    const door = Math.abs(x - entry) < 0.94;
    box(x, h / 2 + 0.066, p - 0.037, w, h - 0.14, 0.023, 0xe4f1f9, m.glass, yaw);
    if (door) {
      box(x, 0.23, p, w, 0.12, 0.095, brass, m.metal, yaw);
      box(x, 2.8, p, w, 0.085, 0.105, frame, trim, yaw);
      const grip = entry + Math.sign(x - entry) * 0.138;
      put(cylinder, m.metal, brass, grip, 1.34, p + 0.09, 0.052, 0.91, 0.052);
      for (const y of [1.015, 1.76])
        put(cylinder, m.metal, brass, grip, y, p + 0.02, 0.089, 0.023, 0.089, Math.PI / 2);
    } else {
      const sill = balad ? 0.235 : 0.19;
      box(x, sill / 2, p, w, sill, 0.19, frame, trim, yaw);
      box(x, sill, p + 0.015, w, 0.043, 0.23, brass, m.metal, yaw);
      if (w > 4.2) box(x, h / 2, p, 0.016, h, 0.056, frame, trim);
    }
  }
  // A single unframed architectural sign with letters mounted on standoffs.
  if (!sea) box(0, h + lintel / 2, 0.085, 8.3, lintel, 0.23, fascia, m.signage);
  upperStoreys(tools, m, plot, top, upper, frame, brass, floors);
  if (zone === "venue") venueExterior(tools, m, top);
  if (balad) {
    for (const side of sides) {
      const x = side * 4.046;
      box(x, 2.44, 0.186, 0.045, 0.61, 0.06, brass, m.metal);
      put(cylinder, m.warm, 0xfff9ea, x, 2.37, 0.258, 0.092, 0.304, 0.092);
      for (const t of sides)
        put(cylinder, m.metal, brass, x, 2.37 + t * 0.17, 0.258, 0.112, 0.04, 0.112);
      glow(x, 2.39, 0.37, 0.83, 1.02);
    }
    if (id === "tarta-de-amor" || id === "couture-experience") {
      const span = id === "tarta-de-amor" ? 4.98 : 5.07;
      const x = entry,
        c = id === "tarta-de-amor" ? 0x531c23 : 0x3a2928;
      const fabric = new T.PlaneGeometry(span, 1, 62, 14);
      const vertex = fabric.getAttribute("position");
      for (let i = 0; i < vertex.count; i++) {
        const u = vertex.getX(i),
          v = 0.5 - vertex.getY(i);
        vertex.setXYZ(
          i,
          u,
          -0.25 * v - 0.065 * Math.sin(Math.PI * v) + 0.012 * Math.cos(u * 16),
          v * 0.89,
        );
      }
      fabric.computeVertexNormals();
      put(fabric, m.linen, c, x, h - 0.015, 0.036, 1, 1, 1);
      box(x, h - 0.319, 0.93, span, 0.123, 0.021, c, m.linen);
      for (const t of sides)
        beam([x + t * 2.39, h - 0.56, 0], [x + t * 2.39, h - 0.26, 0.91], 0.026, brass, m.metal);
    }
  }
  yield;
  // Luminous soffits, door stops and metal pull handles stand in front
  // of the photographed rooms. Details vary by actual shop function.
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.66;

    box(x, h - 0.035, -0.32, 0.076, 0.029, 0.095, light, m.enamel);
  }
  for (const s of sides) {
    for (const y of [1.015, 1.76])
      box(entry + s * 0.138, y, 0.05 + (sea ? 0.13 : 0), 0.038, 0.044, 0.153, brass, m.metal);
    for (const y of [0.35, 2.57])
      box(entry + s * 0.91, y, 0.079 + (sea ? 0.13 : 0), 0.117, 0.092, 0.044, brass, m.metal);
  }
  if (id === "sip") {
    // Product artwork is the same transparent cutout used in the transition.
    const x = 1.84;
    put(cylinder, m.marble, 0x755340, x, 0.37, -0.85, 0.79, 0.47, 0.79);
    for (const y of [0.21, 0.56]) put(cylinder, m.metal, brass, x, y, -0.85, 0.799, 0.023, 0.799);
    put(cylinder, m.metal, brass, x, 0.61, -0.85, 0.81, 0.048, 0.81);
    put(cylinder, m.enamel, 0xffce84, x, 0.594, -0.85, 0.802, 0.016, 0.802);
    const map = details.load("/walk/can.webp");
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    can = new T.Mesh(
      new T.PlaneGeometry(1.52, 2.28),
      new T.MeshBasicMaterial({ map, alphaTest: 0.38, toneMapped: false }),
    );
    can.name = "sip-can";
    can.position.set(x, 1.72, -0.54);
    group.add(can);
  } else if (sea) {
    // Low-profile stainless sunshade. Keep all projected parts below the sign.
    const reach = id === "giraffe-travel-tourism" ? 1.04 : 0.66;
    box(0, h - 0.064, 0.31, 5.84, 0.078, reach, frame, m.metal);
    for (let j = -3; j <= 3; j++)
      put(cylinder, m.enamel, light, j * 0.82, h - 0.11, 0.41, 0.043, 0.013, 0.043);
    if (id === "lily-home-spa")
      for (const s of sides)
        put(m.spray, m.blossom, 0xaacc84, s * 4.01, top - 0.12, -0.45, 1.62, 1.52, 1, 0, s * 1.1);
  } else if (zone === "towers" || zone === "aviation" || zone === "industrial") {
    const bench = [
      "first-advance",
      "sultan-maarouf-law-office",
      "osama-bin-mahfouz-law-firm",
    ].includes(id);
    const rods = bench ? 5 : cool ? 2 : 3;
    const reach = bench ? 1.31 : 1.08;
    for (const s of sides) {
      for (let j = 0; j < rods; j++) {
        const x = s * (4.16 - j * 0.11);
        box(x, 1.75, 0.192, 0.067, 3.47, 0.349, bench ? brass : frame, m.metal);
        if (j === 0 || j === rods - 1) box(x, 1.76, 0.374, 0.011, 3.45, 0.016, light, m.enamel);
      }
    }
    box(0, h - 0.078, reach / 2, 8.68, 0.12, reach, frame, m.metal);
    box(0, h - 0.073, reach, 8.68, 0.047, 0.045, brass, m.metal);
    box(0, h - 0.142, reach - 0.086, 8.34, 0.023, 0.026, light, m.enamel);
    for (let j = -4; j <= 4; j++)
      box(j * 0.93, h - 0.146, reach * 0.52, 0.085, 0.022, 0.085, light, m.enamel);
  }
  yield;
  finish();
  yield;
  return {
    group,
    anchor: new T.Vector3(0, h + lintel / 2 + (zone === "venue" ? 0.16 : 0), front + 0.056),
    aperture: {halfWidth:R, sill:.07, lintel:top},
    logoWidth,
    logoHeight,
    can,
    bayMat,
    fascia,
  };
}
