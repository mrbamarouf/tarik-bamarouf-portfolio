import { point, plots, zoneAt, isVenue, END } from "./road3";
import { plazaStart, moreStage } from "./Blocks";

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
  const d = side * (zone === "al-balad" ? 6 : zone === "waterfront" ? 7.6 : zone === "industrial" ? 11 : zone === "aviation" ? 9.5 : 8.8);
  return {
    x: center.x + d * Math.cos(yaw),
    z: center.z + d * Math.sin(yaw),
    rotation: -yaw - side * (Math.PI / 2 - (zone === "towers" || zone === "venue" || zone === "industrial" || zone === "legal" || zone === "aviation" ? 0.38 : 0.32)),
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
  if(portrait) for (const plot of plots) {
    if (!plot.slug || plot.level) continue;
    const gap = plot.at - s;
    if (gap < 0 || gap > 19) continue;
    const front = frontage(plot.at, plot.side);
    const direction = Math.atan2(front.x - origin.x, origin.z - front.z);
    // Frame one shop at a time without changing walking speed or grabbing scroll.
    const attention = blend(gap / 8.8) * blend((19 - gap) / 10);
    yaw += (direction - forward) * attention * 0.91;
  }
  const reveal = blend((s - 105) / 9) * blend((129 - s) / 12);
  const skyline = blend((s - 211) / 18) * blend((243 - s) / 12);
  yaw -= reveal * (portrait ? 0.23 : 0.36);
  yaw += skyline * 0.145;
  // Reveal the actual aircraft before the camera turns back to Giraffe.
  const aircraft = blend((s - 583) / 12) * blend((612 - s) / 13);
  yaw -= aircraft * (portrait ? .48 : .38);
  let pitch = 0.095 + 0.046 * blend((s - 230) / 15) + skyline * 0.185;
  const final = blend((s - (END - 13))/8);
  if(final){
    const wall=point(END+8);
    const facing=Math.atan2(wall.x-origin.x,origin.z-wall.z);
    yaw+= (facing-yaw)*final;
    pitch+=(Math.atan2(4.2-1.79,Math.hypot(wall.x-origin.x,wall.z-origin.z))-pitch)*final;
  }
  return {
    s,
    zone,
    flight,
    x: origin.x,
    z: origin.z,
    eye: 1.79 + (portrait ? 1.45 * skyline : 0),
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

// Project the stadium ring from the exact rendered walking camera, including
// the pier and arena detours. This also covers the oblique waterfront view.
export function stadiumProjection(p: ReturnType<typeof camera>, w: number, h: number) {
  if (p.s < 220 || p.s > 375 + moreStage || (p as { inGallery?: boolean }).inGallery) return;
  const anchor = point(plazaStart), angle = 38 * Math.PI / 180;
  const center = { x: anchor.x + 54 * Math.cos(angle), z: anchor.z + 54 * Math.sin(angle) };
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw), cos = Math.cos(p.pitch), sin = Math.sin(p.pitch);
  let left = w, right = 0, top = h, bottom = 0;
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    const dx = center.x + Math.cos(a) * 31 - p.x;
    const dz = center.z + Math.sin(a) * 31 - p.z;
    const ahead = dx * s - dz * c;
    for (const height of [.45, 16.9]) {
      const up = height - p.eye, depth = ahead * cos + up * sin;
      if (depth < .25) continue;
      const x = w / 2 + (dx * c + dz * s) * p.focal / depth;
      const y = h / 2 - (up * cos - ahead * sin) * p.focal / depth;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  left = Math.max(0,left); right = Math.min(w,right);
  top = Math.max(0,top); bottom = Math.min(h,bottom);
  if (right - left < 24 || bottom - top < 24) return;
  return [left,top,right-left,bottom-top];
}
