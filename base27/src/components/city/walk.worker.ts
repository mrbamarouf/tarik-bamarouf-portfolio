import { createWalk, type WalkFrame, type WalkReply, type WalkSite } from "./engine3";

import { warmStartupAssets } from "./startupAssets";
warmStartupAssets();
import type { DirectoryBrand } from "./brandDirectories";
type Start = { canvas: OffscreenCanvas; sites: WalkSite[]; touch: boolean; brands:DirectoryBrand[] };
let engine: ReturnType<typeof createWalk> | undefined;
function reply(data: WalkReply) {
  self.postMessage(data);
}

self.onmessage = ({ data }: MessageEvent<Start | WalkFrame>) => {
  try {
    if ("canvas" in data) {
      const { canvas, sites, touch, brands } = data;
      canvas.addEventListener("webglcontextlost", () => reply({ error: "Context lost" }));
      engine = createWalk(canvas, sites, touch, () => reply({ wake: true }), brands);
    } else {
      // Acknowledge every frame, even while the first shader program is
      // preparing, so the caller can release its in-flight frame.
      reply(engine?.render(data) ?? {});
    }
  } catch (cause) {
    reply({ error: String(cause) });
  }
};
