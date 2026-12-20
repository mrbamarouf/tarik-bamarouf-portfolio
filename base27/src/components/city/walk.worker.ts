import { createWalk, type WalkFrame, type WalkReply, type WalkSite } from "./engine3";

import { warmStartupAssets } from "./startupAssets";
import { START } from "./road3";
import type { DirectoryBrand } from "./brandDirectories";
type Start = { canvas: OffscreenCanvas; sites: WalkSite[]; touch: boolean; brands:DirectoryBrand[]; initialDistance:number };
let engine: ReturnType<typeof createWalk> | undefined;
function reply(data: WalkReply) {
  self.postMessage({generation,...data});
}

let lost=false, generation=0;
let lastUpdate=-Infinity;
function progress(){
  const now=performance.now();
  if(now-lastUpdate<400)return;
  lastUpdate=now;reply({progress:true});
}
type Warm = { warm: true; index?:number; source?:MessagePort };
self.onmessage = ({ data }: MessageEvent<Start | WalkFrame | {resume:true} | Warm>) => {
  try {
    if ("resume" in data){engine?.resume();return}
    if ("warm" in data) {
      warmStartupAssets(progress,data.source,data.index);
    } else if ("canvas" in data) {
      const { canvas, sites, touch, brands, initialDistance } = data;
      if(initialDistance===START)warmStartupAssets(progress);
      engine = createWalk(canvas, sites, touch, () => reply({ wake: true }), brands, initialDistance, progress, phase => reply({phase,generation}));
      canvas.addEventListener("webglcontextlost", event=>{
        event.preventDefault();lost=true;
        reply({context:"lost",generation:++generation});
      });
      canvas.addEventListener("webglcontextrestored",()=>{
        lost=false;
        engine?.restore();
        reply({context:"restored",generation});
      });
      reply({initialized:true});
    } else {
      if(lost||data.generation!==generation)return;
      // Acknowledge every frame, even while the first shader program is
      // preparing, so the caller can release its in-flight frame.
      engine?.submit(data,result=>{
        if(!lost&&data.generation===generation)reply({serial:data.serial,generation,...result});
      },cause=>{if(!lost&&data.generation===generation)reply({error:String(cause)})});
    }
  } catch (cause) {
    if(!lost)reply({ error: String(cause) });
  }
};
