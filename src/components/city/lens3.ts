import { point, plots, zoneAt, isVenue } from "./road3";

const blend = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};
export function bearing(s: number) {
  const a = point(s - 0.1),
    b = point(s + 0.1);
  return Math.atan2(b.x - a.x, a.z - b.z);
}
export function frontage(at: number, side: number) {
  const yaw = bearing(at),
    center = point(at),
    zone = isVenue(at) ? "venue" : zoneAt(at);
  const d = side * (zone === "al-balad" ? 6 : zone === "waterfront" ? 6.8 : 8.8);
  return {
    x: center.x + d * Math.cos(yaw),
    z: center.z + d * Math.sin(yaw),
    rotation: -yaw - side * (Math.PI / 2 - (zone === "towers" || zone === "venue" ? 0.38 : 0.32)),
  };
}
// Native scroll is the only clock. Sight lines, including turns, are reversible.
export function camera(s: number, w: number, h: number) {
  const zone = zoneAt(s),
    flight = 0,
    portrait = w < h;
  const vertical = portrait ? 74 : h < 505 ? 60 : 56;
  const focal = (h * 0.5) / Math.tan((vertical * Math.PI) / 360);
  const origin = point(s),
    forward = bearing(s + 3);
  let yaw = forward;
  for (const plot of plots) {
    if (!plot.slug || plot.level) continue;
    const gap = plot.at - s;
    if (gap < 0 || gap > 19) continue;
    const front = frontage(plot.at, plot.side);
    const direction = Math.atan2(front.x - origin.x, origin.z - front.z);
    // Frame one shop at a time without changing walking speed or grabbing scroll.
    const attention = blend(gap / 8.8) * blend((19 - gap) / 10);
    yaw += (direction - forward) * attention * (portrait ? 0.91 : 0.56);
  }
  const reveal = blend((s - 105) / 9) * blend((129 - s) / 12);
  const skyline = blend((s - 211) / 18) * blend((243 - s) / 12);
  yaw -= reveal * (portrait ? 0.23 : 0.36);
  yaw += skyline * 0.145;
  const pitch = 0.095 + 0.046 * blend((s - 230) / 15) + skyline * 0.185;
  return {
    s,
    zone,
    flight,
    x: origin.x,
    z: origin.z,
    eye: 1.79 + 1.45 * skyline,
    yaw,
    pitch,
    focal,
  };
}
export function project(p: ReturnType<typeof camera>, at: number, side: number) {
  const q = frontage(at, side),
    dx = q.x - p.x,
    dz = q.z - p.z;
  return {
    x: dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw),
    depth: dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw),
  };
}
