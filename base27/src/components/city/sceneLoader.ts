// Use the normal Vite graph first. A rejected import is cached by URL;
// only its failed entry needs a fresh module identity.
declare const __APP_BUILD_VERSION__: string;
function bounded<T>(result: Promise<T>, ms: number) {
  let timer: number;
  return Promise.race([result,new Promise<never>((_,reject)=>{
    timer=window.setTimeout(()=>reject(Error("Scene import timed out")),ms);
  })]).finally(()=>clearTimeout(timer));
}
export class UpdatedGraph extends Error {}
let generation=0;
export async function loadScene<T extends object>(name:string, api:keyof T, load:()=>Promise<T>):Promise<T> {
  try {return await bounded(load(),8000)} catch (error) {
    if(import.meta.env.DEV) throw error;
  }
  const controller=new AbortController();
  try {
    const meta=await bounded(fetch("/scene-modules.json",{cache:"no-store",signal:controller.signal})
      .then(res=>res.json()),4000);
    const asset=(path:string)=>{
      if(!/^\/assets\/[\w-]+\.(css|js)$/.test(path)) throw Error("Invalid scene module");
      return path;
    };
    const src=asset(meta[name]);
    const changed=meta.version!==__APP_BUILD_VERSION__;
    // Never evaluate a second application's React entry in a mounted shell.
    // A retained deployment may still serve the old graph via its original URL.
    if(changed && name==="District" && meta.shell!==document.querySelector<HTMLScriptElement>('script[type=module][src*="/assets/index-"]')?.getAttribute("src"))
      throw new UpdatedGraph("A new city version is available");
    if(name==="District"){
      const href=asset(meta.style);
      if(!Array.from(document.styleSheets).some(sheet=>sheet.href===location.origin+href)){
        const link=document.createElement("link");
        link.rel="stylesheet";link.href=href+"?retry="+(++generation);
        try {await bounded(new Promise<void>((resolve,reject)=>{
          link.onload=()=>resolve();link.onerror=reject;document.head.appendChild(link);
        }),4500)}catch(error){link.remove();throw error}
      }
    }
    const mod=await bounded(import(/* @vite-ignore */ src+"?scene="+(++generation)),8500);
    const scene=[mod,...Object.values(mod)].find(item=>typeof item?.[api]==="function");
    if(!scene)throw Error("Missing scene entry");
    return scene;
  } finally {controller.abort()}
}
