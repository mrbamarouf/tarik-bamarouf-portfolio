export type Destination = "house" | "city" | "classic";
export const ROOM_STOPS = { about: 56, services: 60, process: 60, contact: 56 } as const;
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
export const HOUSE_END = 60;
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
export const landing = 1.05,
  hallZ = -24.6,
  doorX = -1.62;
export const gateX = 14.16,
  gateExit = -21.2;
export const entries = {
  about: { x: -5.9, z: -30.35, yaw: -Math.PI / 2, width: 3.6 },
  services: { x: -2.95, z: -35.2, yaw: 0, width: 3.6 },
  process: { x: 2.95, z: -35.2, yaw: 0, width: 3.6 },
  contact: { x: 5.9, z: -30.35, yaw: Math.PI / 2, width: 3.6 },
};
const eye = 1.79;
const house: Node[] = [
  [0, 0, 0, eye, 0, 0.14],
  [10, -2.1, -8.1, eye, 0.054, 0.159],
  [18, -3.14, -13.9, eye, 0.17, 0.154],
  [21, -3.08, -15.53, eye, 0.115, 0.146],
  [26, doorX, -18.06, eye, 0, 0.11],
  [32, doorX, -20.33, eye + landing, 0, 0.065],
  [36, doorX, -21.9, eye + landing, 0, 0.099],
  [42, -0.81, -23.35, eye + landing, 0.054, 0.175],
  [48, 0, hallZ, eye + landing, 0, 0.22],
  [60, 0, -31.82, eye + landing, 0, 0.094],
];
export type Excursion = { room: HouseRoom; progress: number };
export function houseCamera(
  s: number,
  w: number,
  h: number,
  destination: Destination = "house",
  visit?: Excursion,
  lateral = 0,
): HousePose {
  const side = destination === "city" ? 1 : -1;
  const nodes: Node[] =
    destination === "house"
      ? house
      : [
          house[0],
          [6, side * 4.65, -7.25, eye, side * 0.493, 0.133],
          [12, side * 12.12, -12.9, eye, side * 0.237, 0.151],
          [16, side * gateX, -16.48, eye, 0, 0.098],
          [20, side * gateX, gateExit, eye, 0, 0.095],
        ];
  const origin = sample(nodes, s);
  const t = visit?.progress ?? 0;
  // Keep the whole swept eye capsule on the paving, between stair rails
  // and inside the double leaf opening. In the hall it can move laterally.
  const offset = clamp(lateral, -1, 1);
  if (destination === "house") {
    const garden = 1 - smooth((s - 8) / 8),
      hall = smooth((s - 37) / 10);
    origin[1] += offset * (garden * 2.6 + hall * 3.12);
    origin[4] += offset * (garden * 0.24 + hall * 0.532);
  }
  let pose = origin;
  if (visit && t > 0) {
    const { x, z, yaw } = entries[visit.room];
    const through = (u: number, d: number, turn: number, pitch: number): Node => [
      u,
      x + Math.sin(yaw) * d,
      z - Math.cos(yaw) * d,
      eye + landing,
      turn,
      pitch,
    ];
    pose = sample(
      [
        [0, ...origin.slice(1)] as Node,
        through(0.48, -2.86, yaw * 0.84, 0.052),
        through(0.73, -0.29, yaw, 0.011),
        through(1, 1.09, yaw, -0.063),
      ],
      t,
    );
  }
  const [, x, z, y, yaw, pitch] = pose;
  const wide = Math.min(w * 0.513, h * 1.08),
    portrait = smooth((1.06 - w / h) * 2);
  const cityLens = (h * 0.5) / Math.tan(((w < h ? 74 : h < 505 ? 60 : 56) * Math.PI) / 360);
  const interior = Math.min(w * 0.62, h * 0.683);
  const walking = wide + (Math.max(h * 0.52, Math.min(w * 0.54, h * 0.84)) - wide) * smooth(s / 24);
  const houseLens = walking + (Math.max(interior, h * 0.49) - walking) * smooth((s - 23) / 17);
  const focal =
    destination === "house"
      ? houseLens + (Math.max(h * 0.52, Math.min(w * 0.76, h * 0.84)) - houseLens) * smooth(t)
      : wide + (cityLens - wide) * smooth(s / 17);
  return {
    s,
    x,
    z,
    eye: y,
    yaw,
    pitch: pitch + portrait * (destination === "house" ? 0.029 : 0.029 * (1 - smooth(s / 14))),
    focal,
  };
}
export function nearestRoom(s: number, lateral = 0): HouseRoom | undefined {
  if (s < 44) return;
  if (Math.abs(lateral) > 0.73) return lateral < 0 ? "about" : "contact";
  return s > 52 || Math.abs(lateral) > 0.12 ? (lateral < 0 ? "services" : "process") : undefined;
}
