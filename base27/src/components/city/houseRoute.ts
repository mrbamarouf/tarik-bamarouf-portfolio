export type Destination = "house" | "city" | "classic";
export const ROOM_STOPS = { about: 55, services: 72, process: 89, contact: 106 } as const;
export type HouseRoom = keyof typeof ROOM_STOPS;
export type HousePose = {
  x: number;
  z: number;
  eye: number;
  yaw: number;
  pitch: number;
  focal: number;
  s: number;
};
export const HOUSE_END = 106;
export const houseRooms = Object.keys(ROOM_STOPS) as HouseRoom[];
export const roomLabels: Record<HouseRoom, [string, string]> = {
  about: ["عني", "About me"],
  services: ["خدماتي", "Services"],
  process: ["كيف أعمل", "My process"],
  contact: ["تواصل", "Contact"],
};
export function houseRoom(page: string): HouseRoom | undefined {
  return page === "/about"
    ? "about"
    : page === "/about#services"
      ? "services"
      : page === "/about#process"
        ? "process"
        : page === "/contact"
          ? "contact"
          : undefined;
}
export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
type Node = [number, number, number, number, number, number];
function sample(nodes: Node[], s: number): Node {
  let i = 0;
  while (i < nodes.length - 2 && s > nodes[i + 1][0]) i++;
  const a = nodes[i - 1] ?? nodes[i],
    b = nodes[i],
    c = nodes[i + 1],
    d = nodes[i + 2] ?? c;
  const len = c[0] - b[0],
    t = clamp((s - b[0]) / len),
    f = smooth(t);
  const slope = (u: number, v: number) => (u * v <= 0 ? 0 : (2 * u * v) / (u + v));
  return [
    s,
    ...[1, 2, 3, 4, 5].map((j) => {
      const sec = (c[j] - b[j]) / len;
      const lo = slope((b[j] - a[j]) / (b[0] - a[0] || 1), sec),
        hi = slope(sec, (d[j] - c[j]) / (d[0] - c[0] || 1));
      return b[j] + (c[j] - b[j]) * f + len * t * (1 - t) * ((1 - t) * lo - t * hi);
    }),
  ] as Node;
}
// All distances are in the same coordinate system as the architectural meshes.
// +yaw turns toward the right-hand gallery. Node order is s, x, z, eye, yaw, pitch.
export const landing = 4.5 - (626 - 470.5) * 0.0215;
export const hallZ = -26;
export const hallEye = landing + 0.0092 * (782 - 470.5);
export const doorX = -1.1395;
export const entries: Record<HouseRoom, { x: number; z: number; yaw: number; width: number }> = {
  about: { x: -3.78, z: hallZ - 6.57, yaw: -Math.PI / 2, width: 2.08 },
  services: { x: -1.75, z: hallZ - 9.2, yaw: 0, width: 2.04 },
  process: { x: 1.815, z: hallZ - 9.2, yaw: 0, width: 2.08 },
  contact: { x: 3.78, z: hallZ - 6.58, yaw: Math.PI / 2, width: 2.04 },
};
const house: Node[] = [
  [0, 0, 0, 4.5, 0, 0],
  [10, -2.75, -7.6, 2.64, 0.103, 0.098],
  [17, -3.43, -13.6, 1.69, 0.232, 0.103],
  [21, -3.11, -15.96, 1.67, 0.27, 0.123],
  [26, -1.69, -18.48, 1.79, 0.17, 0.115],
  [32, doorX, -20.35, 2.62, 0, 0.012],
  [36, doorX, -21.92, 2.69, 0.07, 0.07],
  [42, -0.46, -24.3, 3.33, 0.046, 0.073],
  [48, 0, hallZ, hallEye, 0, 0],
  [55, -0.8, -30.78, landing + 1.61, -1.045, 0.066],
  [63, -1.27, -31.35, landing + 1.59, -0.57, 0.022],
  [72, -1.75, -32.2, landing + 1.54, 0, 0.038],
  [80, 0, -32.05, landing + 1.58, 0, 0.057],
  [89, 1.815, -32.2, landing + 1.54, 0, 0.038],
  [98, 1.18, -31.35, landing + 1.59, 0.57, 0.022],
  [106, 0.8, -30.78, landing + 1.61, 1.045, 0.066],
];
export type Excursion = { room: HouseRoom; progress: number };
export function houseCamera(
  s: number,
  w: number,
  h: number,
  destination: Destination = "house",
  visit?: Excursion,
): HousePose {
  const side = destination === "city" ? 1 : -1;
  const sideX = side === 1 ? 13.53 : -13.02;
  const nodes: Node[] =
    destination === "house"
      ? house
      : [
          house[0],
          [6, side * 5.2, -5.6, 2.88, side * 0.51, 0.06],
          [13, side * 11.68, -12.9, 1.78, side * 0.3, 0.07],
          [18, sideX, -18.4, 1.67, 0, 0.01],
          [20, sideX, -20.55, 1.67, 0, 0],
        ];
  const origin = sample(nodes, s);
  let pose = origin;
  const t = visit?.progress ?? 0;
  if (visit && t > 0) {
    const entry = entries[visit.room],
      a = entry.yaw,
      dx = Math.sin(a),
      dz = -Math.cos(a);
    // Travel inside the clear centre of the hall before turning into a side bay.
    // A single reversible spline prevents diagonal shortcuts through piers.
    const through = (u: number, d: number, yaw: number): Node => [
      u,
      entry.x + d * dx,
      entry.z + d * dz,
      landing + 1.5,
      yaw,
      0.012,
    ];
    pose = sample(
      [
        [0, ...origin.slice(1)] as Node,
        [
          0.4,
          entry.x - 2.65 * dx,
          entry.z - 2.65 * dz + (a ? 1.28 : 0),
          landing + 1.69,
          a * 0.76,
          0.045,
        ],
        through(0.72, -0.62, a),
        through(1, 1.09, a),
      ],
      t,
    );
  }
  const [, x, z, eye, yaw, pitch] = pose;
  const wide = Math.min(w / 1.672, h * 1.29);
  const portrait = smooth((1.02 - w / h) * 2);
  const enter = smooth((t - 0.42) / 0.58);
  const normal = Math.max(wide, h * (0.69 - 0.17 * enter * portrait));
  const focus =
    destination === "house"
      ? smooth(s / 23) * (1 - smooth((s - 37) / 11)) + smooth((s - 48) / 9)
      : smooth(s / 13);
  return {
    s,
    x,
    z,
    eye,
    yaw,
    pitch: pitch - (0.028 + 0.373 * portrait) * enter,
    focal: wide + (normal - wide) * Math.max(focus, smooth(t / 0.56)),
  };
}
export function nearestRoom(s: number): HouseRoom | undefined {
  return houseRooms.find((room) => Math.abs(s - ROOM_STOPS[room]) < 4.8);
}
