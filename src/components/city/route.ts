import * as T from "three";
import { entrances } from "./collection";

const shore = [
  [-12, -26.65, 0.39],
  [-4.2, -39.65, 0.6],
  [5.8, -52.6, 0.63],
  [17, -65.6, 0.66],
  [28.4, -79.6, 0.71],
];
const streetEnd = 12;
const arcade = [
  [45, -99],
  [43, -115],
  [38, -123],
];
export const radius = Math.max(31, (entrances.length - streetEnd) * 3.95);
export const square = { x: -70 - radius, z: -123 };
const turn = Math.PI * 2;
export const stops = entrances.map((entry, i) => {
  const arc = 2.55 + (4.25 * (i - streetEnd)) / Math.max(1, entrances.length - streetEnd - 1);
  const [x, z, yaw] =
    shore[i] ??
    (i < streetEnd
      ? [25 - 15.5 * (i - shore.length), i % 2 ? -136 : -110, i % 2 ? 0 : Math.PI]
      : [square.x + Math.sin(arc) * radius, square.z + Math.cos(arc) * radius, arc + Math.PI]);
  function local(u: number, y: number, v: number) {
    return new T.Vector3(
      x + Math.cos(yaw) * u + Math.sin(yaw) * v,
      y,
      z - Math.sin(yaw) * u + Math.cos(yaw) * v,
    );
  }
  return {
    entry,
    x,
    z,
    yaw,
    local,
    segment: i < shore.length ? "sea" : i < streetEnd ? "passage" : "court",
  };
});
export type Stop = (typeof stops)[number];
export type Pose = { eye: T.Vector3; yaw: number; horizon: number; fov: number; zoom: number };
export const look = (p: Pose) =>
  p.eye.clone().sub(new T.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(12));
export function itinerary(aspect: number) {
  const portrait = aspect < 0.86,
    tablet = aspect >= 0.86 && aspect < 1.34;
  const fov = (span: number) => T.MathUtils.radToDeg(2 * Math.atan(span / aspect));
  const views: Pose[] = [
    {
      eye: portrait ? new T.Vector3(0.43, 8.7, 1.65) : new T.Vector3(0.4, 6.7, 0),
      yaw: portrait ? -0.026 : -0.045,
      horizon: portrait ? 0.541 : 0.567,
      fov: portrait ? fov(0.714) : tablet ? fov(0.76) : Math.max(42, fov(0.8)),
      zoom: 1,
    },
  ];
  stops.forEach((stop, i) => {
    if (i === shore.length)
      arcade.forEach(([x, z], j) =>
        views.push({
          eye: new T.Vector3(x, 3.4, z),
          yaw: 0.35 + 0.54 * j,
          horizon: 0.63,
          fov: portrait ? fov(0.59) : 58,
          zoom: 1,
        }),
      );
    const passage = stop.segment === "passage";
    const depth = passage ? 14.4 : portrait ? 13.6 : 17.3;
    const side = passage ? (i % 2 ? 3 : -3) : stop.segment === "sea" ? 1.34 : 3.4;
    const yaw = stop.yaw + Math.atan2(side, depth);
    views.push({
      eye: stop.local(side, 4.1, depth),
      yaw,
      horizon: portrait ? 0.56 : 0.65,
      fov: portrait ? fov(0.55) : tablet ? 59 : passage ? 54 : 49,
      zoom: 1,
    });
  });
  const curve = new T.CatmullRomCurve3(views.map((p) => p.eye));
  return (progress: number): Pose => {
    const t = progress + T.MathUtils.clamp(progress - shore.length, 0, 1) * arcade.length;
    const i = Math.min(Math.floor(t), views.length - 2),
      a = views[i],
      b = views[i + 1];
    const f = T.MathUtils.smoothstep(t - i, 0, 1);
    const yawDelta = T.MathUtils.euclideanModulo(b.yaw - a.yaw + Math.PI, turn) - Math.PI;
    return {
      eye: curve.getPoint(t / (views.length - 1)),
      yaw: a.yaw + f * yawDelta,
      horizon: T.MathUtils.lerp(a.horizon, b.horizon, f),
      fov: T.MathUtils.lerp(a.fov, b.fov, f),
      zoom: a.zoom,
    };
  };
}
export function through(door: Stop, pose: Pose, t: number, aspect: number): Pose {
  if (!t) return pose;
  const f = T.MathUtils.smootherstep(t, 0, 1);
  const inside = aspect < 0.9;
  const endFov = inside
    ? T.MathUtils.radToDeg(2 * Math.atan(0.62 / aspect))
    : aspect < 1.35
      ? 60
      : 50;
  const nodes = [
    pose.eye,
    door.local(0.5, 2.65, 6.25),
    door.local(0, 2.48, 0.15),
    door.local(0, 3, -3.2),
  ];
  const yawDelta = T.MathUtils.euclideanModulo(door.yaw - pose.yaw + Math.PI, turn) - Math.PI;
  return {
    eye: new T.CatmullRomCurve3(nodes).getPoint(f),
    yaw: pose.yaw + yawDelta * T.MathUtils.smootherstep(f, 0, 0.62),
    horizon: T.MathUtils.lerp(
      pose.horizon,
      inside ? 0.417 : 0.478,
      T.MathUtils.smoothstep(f, 0, 0.55),
    ),
    fov: T.MathUtils.lerp(pose.fov, endFov, f),
    zoom: 1 + 0.072 * Math.sin(Math.PI * f),
  };
}
