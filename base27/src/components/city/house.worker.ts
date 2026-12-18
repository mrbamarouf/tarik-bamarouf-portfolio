import {createHouse,type HouseFrame,type HouseReply} from "./houseEngine";
import type {DirectoryBrand} from "./brandDirectories";
let engine:ReturnType<typeof createHouse>|undefined;
function reply(message:HouseReply){self.postMessage(message);}
self.onmessage=({data}:MessageEvent<{canvas:OffscreenCanvas;brands:DirectoryBrand[]}|HouseFrame>)=>{
  try {
    if("canvas" in data){data.canvas.addEventListener("webglcontextlost",event=>{event.preventDefault();reply({error:"House context lost"});});engine=createHouse(data.canvas,data.brands,()=>reply({wake:true}));reply({initialized:true});}
    else reply(engine?.render(data)??{});
  }catch(error){reply({error:String(error)});}
};
