import { createWalk, type WalkFrame, type WalkReply, type WalkSite } from "./engine3";

import { warmStartupAssets } from "./startupAssets";
import { START } from "./road3";
import type { DirectoryBrand } from "./brandDirectories";
type Start = { canvas: OffscreenCanvas; sites: WalkSite[]; touch: boolean; brands:DirectoryBrand[]; initialDistance:number };
let engine: ReturnType<typeof createWalk> | undefined;
function reply(data: WalkReply) {
  self.postMessage(data);
}

let lost=false, expiry=0, generation=0;
let lastUpdate=-Infinity;
function progress(){
  const now=performance.now();
  if(now-lastUpdate<400)return;
  lastUpdate=now;reply({progress:true});
}
type Warm = { warm: true; index?:number; source?:MessagePort };
self.onmessage = ({ data }: MessageEvent<Start | WalkFrame | Warm>) => {
  try {
    if ("warm" in data) {
      warmStartupAssets(progress,data.source,data.index);
    } else if ("canvas" in data) {
      const { canvas, sites, touch, brands, initialDistance } = data;
      if(initialDistance===START)warmStartupAssets(progress);
      engine = createWalk(canvas, sites, touch, () => reply({ wake: true }), brands, initialDistance, progress, phase => reply({phase,generation}));
      canvas.addEventListener("webglcontextlost", event=>{
        event.preventDefault();lost=true;
        reply({context:"lost",generation:++generation});
        clearTimeout(expiry);
        expiry=self.setTimeout(()=>{if(lost)reply({error:"Context lost"})},1300);
      });
      canvas.addEventListener("webglcontextrestored",()=>{
        clearTimeout(expiry);
        lost=false;
        reply({context:"restored",generation});
        engine?.restore();
      });
      reply({initialized:true});
    } else {
      // Acknowledge every frame, even while the first shader program is
      // preparing, so the caller can release its in-flight frame.
      reply({serial:data.serial,generation,...(!lost && engine?.render(data) || {})});
    }
  } catch (cause) {
    if(!lost)reply({ error: String(cause) });
  }
};
