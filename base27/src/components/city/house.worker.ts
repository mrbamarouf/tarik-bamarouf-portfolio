import { createHouse, type HouseFrame, type HouseReply } from "./houseEngine";
import { warmHouseAssets } from "./startupAssets";
let engine: ReturnType<typeof createHouse> | undefined;
function reply(message: HouseReply) {
  self.postMessage(message);
}
self.onmessage = ({
  data,
}: MessageEvent<{ canvas: OffscreenCanvas } | { warm: true;source?:MessagePort } | HouseFrame>) => {
  try {
    if ("warm" in data) {
      warmHouseAssets(data.source);
      return;
    }
    if ("canvas" in data) {
      data.canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        reply({ error: "House context lost" });
      });
      engine = createHouse(
        data.canvas,
        () => reply({ wake: true }),
        () => reply({ courtyardLoaded: true }),
      );
      reply({ initialized: true });
    } else reply(engine?.render(data) ?? {});
  } catch (error) {
    reply({ error: String(error) });
  }
};
