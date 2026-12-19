// Test the actual rendering path, including a readback from a worker-owned
// framebuffer. Never transfer the live canvas to an unverified worker.
declare global {
  interface Window {
    __tbGraphics?: Promise<boolean>;
  }
}
export function workerGraphics() {
  return (window.__tbGraphics ??= new Promise<boolean>((resolve) => {
    let worker: Worker | undefined,
      url = "",
      timer = 0;
    const finish = (ok: boolean) => {
      window.clearTimeout(timer);
      worker?.terminate();
      if (url) URL.revokeObjectURL(url);
      resolve(ok);
    };
    try {
      if (
        typeof OffscreenCanvas === "undefined" ||
        !HTMLCanvasElement.prototype.transferControlToOffscreen
      )
        return finish(false);
      url = URL.createObjectURL(
        new Blob(
          [
            `try {
        const g = new OffscreenCanvas(1,1).getContext("webgl2");
        const pixel = new Uint8Array(4);
        g.clearColor(0,1,0,1);
        g.clear(g.COLOR_BUFFER_BIT);
        g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);
        const ok = pixel[1]===255 && pixel[3]===255 && !g.isContextLost();
        g.getExtension("WEBGL_lose_context")?.loseContext();
        postMessage(ok);
      } catch {postMessage(false)}`,
          ],
          { type: "text/javascript" },
        ),
      );
      worker = new Worker(url);
      worker.onmessage = (event) => finish(event.data === true);
      worker.onerror = (event) => {
        event.preventDefault();
        finish(false);
      };
      timer = window.setTimeout(() => finish(false), 1500);
    } catch {
      finish(false);
    }
  }));
}

export function setData(el: HTMLElement, key: string, value: string) {
  if (el.dataset[key] !== value) el.dataset[key] = value;
}

type Pose = {
  x: number;
  z: number;
  eye: number;
  pitch: number;
  yaw: number;
  focal: number;
  s: number;
};
const frames = new WeakMap<HTMLElement, { pose: Pose; w: number; h: number }>();
export const cameraFrame = (el: HTMLElement) => frames.get(el);
export function publishPose(el: HTMLElement, pose: Pose, w: number, h: number) {
  const last = frames.get(el);
  if (
    last &&
    w === last.w &&
    h === last.h &&
    pose.s === last.pose.s &&
    pose.x === last.pose.x &&
    pose.z === last.pose.z &&
    pose.eye === last.pose.eye &&
    pose.yaw === last.pose.yaw &&
    pose.focal === last.pose.focal &&
    pose.pitch === last.pose.pitch
  )
    return;
  frames.set(el, { pose, w, h });
  el.dispatchEvent(new Event("camera-frame"));
}
