import { createHouse, type HouseFrame, type HouseReply } from "./houseEngine";
import { warmHouseAssets } from "./startupAssets";
let engine: ReturnType<typeof createHouse> | undefined;
let lost=false,generation=0;
function reply(message: HouseReply) {
  self.postMessage({generation,...message});
}
let lastByte = -Infinity;
function progress() {
  if(performance.now()-lastByte<350)return;
  lastByte=performance.now();
  reply({progress:true});
}
self.onmessage = ({
  data,
}: MessageEvent<{ canvas: OffscreenCanvas } | { warm: true;source?:MessagePort } | {resume:true} | HouseFrame>) => {
  try {
    if ("resume" in data){engine?.resume();return}
    if ("warm" in data) {
      warmHouseAssets(data.source,progress);
      return;
    }
    if ("canvas" in data) {
      data.canvas.addEventListener("webglcontextlost", (event) => {
        event.preventDefault();
        lost=true;
        reply({context:"lost",generation:++generation});
      });
      data.canvas.addEventListener("webglcontextrestored",()=>{
        try {
          engine?.restore();
          lost=false;
          reply({context:"restored"});
        }catch(error){reply({error:String(error)})}
      });
      warmHouseAssets(undefined,progress);
      engine = createHouse(
        data.canvas,
        () => reply({ wake: true }),
        () => reply({ courtyardLoaded: true }),
      );
      reply({ initialized: true });
    } else if(!lost && data.generation===generation) {
      reply({serial:data.serial,...engine?.render(data)});
    }
  } catch (error) {
    if(!lost)reply({ error: String(error) });
  }
};
