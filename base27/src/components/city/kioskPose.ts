import type { CameraPose } from "./framing";

// Metres in the same coordinate frame as the historic gate. Keep the lane
// clear, with a longer sightline in narrow portrait viewports.
export const panel = { width: 0.954, height: 1.604, y: 1.895, front: 0.147, pixels: 460 };
export function kioskPose(w: number, h: number) {
  const portrait = Math.min(1, Math.max(0, (1.12 - w / h) / 0.65));
  return {
    x: -2.21 + 0.82 * portrait,
    z: 25.56 - 1.08 * portrait - Math.max(0, 0.47 - w / h) * 16,
    yaw: 0.78 - 0.25 * portrait,
  };
}

// The stop has a street address, not a project record. The visitor walks
// along the normal to the actual glass, keeping the street lens and eye height.
export const directoryStop = -27;
export const resumeStreet = -20;
export function frameDirectory(p: CameraPose, w: number, h: number, start: number) {
  if (p.s <= start || p.s >= resumeStreet) return;
  const sign = kioskPose(w, h);
  // Leave the glass and signature above the controls, including short landscape screens.
  const height = Math.min(0.57, Math.max(0.36, 0.74 - 154 / h));
  const gap = p.focal * Math.max(panel.width / (w * 0.76), panel.height / (h * height));
  const distance = panel.front + gap;
  const x = sign.x + distance * Math.sin(sign.yaw);
  const z = sign.z + distance * Math.cos(sign.yaw);
  const entering = p.s <= directoryStop;
  const u = entering
    ? (p.s - start) / (directoryStop - start)
    : (resumeStreet - p.s) / (resumeStreet - directoryStop);
  const turn = u * u * (3 - 2 * u);
  // Leave towards the centre of the clear lane. Match the original street
  // tangent at both ends, including when the visitor walks backwards.
  p.x += (x - p.x) * turn;
  p.z += (z + directoryStop) * turn;
  p.yaw += (-sign.yaw - p.yaw) * turn;
  const pitch = -Math.atan2(Math.max(20, 66 - h * 0.045), p.focal);
  p.pitch += (pitch - p.pitch) * turn;
}

// Project a live DOM interface onto the bezel using the camera that the
// worker actually presented, including portrait FOV and pitch. Dividing by
// depth after interpolation preserves perspective along both screen edges.
export function placeScreen(el: HTMLElement, p: CameraPose, w: number, h: number) {
  if (p.s > -19) {
    el.hidden = true;
    return;
  }
  const { x, z, yaw } = kioskPose(w, h);
  const co = Math.cos(yaw),
    si = Math.sin(yaw),
    k = panel.width / panel.pixels;
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw),
    cp = Math.cos(p.pitch),
    sp = Math.sin(p.pitch);
  function project(dx: number, dy: number, dz: number) {
    const ahead = dx * s - dz * c,
      d = ahead * cp + dy * sp;
    return [
      w * 0.5 * d + p.focal * (dx * c + dz * s),
      h * 0.5 * d - p.focal * (dy * cp - ahead * sp),
      0,
      d,
    ];
  }
  const a = project(
    x - p.x - (co * panel.width) / 2 + si * panel.front,
    panel.y - p.eye + panel.height / 2,
    z - p.z + (si * panel.width) / 2 + co * panel.front,
  );
  const u = project(k * co, 0, -k * si),
    v = project(0, -k, 0),
    depth = a[3];
  el.hidden = depth < 0.1 || a[0] + panel.pixels * u[0] < -30;
  if (!el.hidden)
    el.style.transform =
      "matrix3d(" + [...u, ...v, 0, 0, depth, 0, ...a].map((n) => n / depth).join(",") + ")";
}
