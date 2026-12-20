import * as T from "three";
import { textureLoader } from "./textureLoader";
import {streamHorizon} from "./startupAssets";
import spatial from "./spatial.json";
import { artwork } from "./exposures5";
import plans from "./streetMaps.json";

type Surface = T.MeshBasicMaterial | T.MeshStandardMaterial;
export type Tile = ReturnType<typeof tile>;

// A permanent, guttered mip chain covers *every* address, including both
// exposures of the corner windows. Detail maps can be evicted independently.
function tile(base: T.Texture, rect: number[]) {
  const box = { value: new T.Vector4().fromArray(rect) };
  const detail = { value: base };
  const mix = { value: 0 };
  function bind(mat: Surface) {
    const inject = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + "-resident-2";
    mat.onBeforeCompile = (s, gl) => {
      inject.call(mat, s, gl);
      Object.assign(s.uniforms, { uRegion: box, uDetail: detail, uBlend: mix });
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <map_pars_fragment>",
          `
      #include <map_pars_fragment>
      uniform vec4 uRegion;
      uniform sampler2D uDetail;
      uniform float uBlend;
      vec4 detailSample(vec2 uv, float bias) {
        vec2 fine=clamp(uv,0.,1.);
        if(uBlend>=1.)return texture2D(uDetail,fine,bias);
        vec4 coarse=texture2D(map,uRegion.xy+uv*uRegion.zw,bias);
        if(uBlend<=0.)return coarse;
        return mix(coarse,texture2D(uDetail,fine,bias),uBlend);
      }
    `,
        )
        .replace("#include <map_fragment>", "diffuseColor *= detailSample(vMapUv,0.);");
    };
  }
  return {
    base,
    bind,
    select(texture:T.Texture, mat:Surface) {
      mat.map=texture;
      base=texture;
      detail.value=texture;
      mix.value=0;
    },
    show(texture: T.Texture | undefined, amount: number) {
      detail.value = amount > 0 && texture ? texture : base;
      mix.value = amount;
    },
  };
}

export function residency(
  renderer: T.WebGLRenderer,
  manager: T.LoadingManager,
  limited: boolean,
  wake: () => void,
  forRegion: (slugs:string[])=>ReturnType<typeof textureLoader>,
  canUpload:()=>boolean,
) {
  const unit=[0,0,1,1];
  const filter = renderer.capabilities.getMaxAnisotropy();
  function settings(t: T.Texture, logo: boolean) {
    t.anisotropy = logo ? filter : Math.min(filter, 8);
    t.colorSpace = logo ? T.NoColorSpace : T.SRGBColorSpace;
    t.premultiplyAlpha = logo;
  }
  const signs = new Map<string,{texture:T.Texture;rect:number[]}>();
  for(const region of spatial.regions){
    const texture=forRegion(region.slugs).load(region.marks);
    settings(texture,true);
    for(const [slug,rect] of Object.entries(region.rects))signs.set(slug,{texture,rect});
  }


  type Page = {
    url: string;
    logo: boolean;
    weight?:number;
    slug:string;
    key:string;
    token:number;
    cancel?:AbortController;
    incoming?:T.Texture;
    texture?: T.Texture;
    loading?: boolean;
    retry?: number;
    priority: number;
    last: number;
    start?: number;
    bytes: number;
    pinned?: boolean;
  };
  const pages = new Map<string, Page>();
  let horizon = 0;

  let busy = 0,
    stopped = false,
    frame = 0,
    bytes = 0;
  const queue: Page[] = [];
  const detailManager=new T.LoadingManager();
  const loader = textureLoader(detailManager,undefined,false);
  const allowance = (limited ? 18 : 32) * 1024 * 1024;
  const capacity=limited?2:3;
  const urgent=(page:Page)=>page.priority<22;
  let generation=0, uploadTimer=0;
  function drop(page:Page){
    page.token=++generation;
    if(page.cancel){busy--;page.cancel.abort();page.cancel=undefined}
    page.incoming?.dispose();page.incoming=undefined;
    page.texture?.dispose();page.texture=undefined;
    const i=queue.indexOf(page);if(i>=0)queue.splice(i,1);
    page.loading=false;page.start=undefined;
    bytes-=page.bytes;page.bytes=0;
  }
  function fetchNext(){
    if(stopped)return;
    // Drop *all* obsolete decodes, including the tail after a reversal.
    for(const p of pages.values())if(p.loading && !Number.isFinite(p.priority))drop(p);
    while(true){
      let best:Page|undefined;
      for(const p of pages.values()){
        if(p.loading||p.texture||!Number.isFinite(p.priority)||(p.retry??0)>performance.now())continue;
        if(!best||p.priority<best.priority)best=p;
      }
      if(!best)return;
      // A completed CPU decode still occupies a slot until its GPU upload.
      if(busy+queue.length>=capacity-(urgent(best)?0:1)){
        if(!urgent(best))return;
        let victim:Page|undefined;
        for(const p of pages.values())if(p.loading&&p.priority>Math.max(21,best.priority+9)&&
          (!victim||p.priority>victim.priority))victim=p;
        if(!victim)return;
        drop(victim);
      }
      const page=best,{key,slug,url}=page,token=++generation;
      const valid=()=>!stopped&&pages.get(key)===page&&page.token===token&&page.slug===slug&&page.url===url;
      page.token=token;page.loading=true;busy++;
      const cancel=page.cancel=new AbortController();
      page.incoming=loader.load(url,t=>{
        if(!valid()){t.dispose();return}
        busy--;page.cancel=undefined;page.incoming=undefined;
        page.texture=t;queue.push(page);
        scheduleUpload();
      },undefined,()=>{
        if(!valid())return;
        busy--;page.cancel=undefined;page.loading=false;
        page.incoming?.dispose();page.incoming=undefined;
        page.retry=performance.now()+3000;
        fetchNext();
      },cancel.signal);
      settings(page.incoming,page.logo);
    }
  }
  function scheduleUpload(){
    if(!stopped&&!uploadTimer&&queue.length)uploadTimer=self.setTimeout(()=>{
      uploadTimer=0;
      if(stopped)return;
      if(!canUpload()){scheduleUpload();return}
      const page=queue.sort((a,b)=>a.priority-b.priority).shift();
      if(page?.texture && pages.get(page.key)===page){
        if(!Number.isFinite(page.priority)){drop(page)}
        else {
          renderer.initTexture(page.texture);
          page.start=performance.now();
          page.loading=false;
          const img=page.texture.image as ImageBitmap;
          page.bytes=Math.ceil(img.width*img.height*16/3);
          bytes+=page.bytes;
          if(page.logo ? page.pinned : page.weight)wake();
        }
      }
      fetchNext();scheduleUpload();
    },16);
  }
  function request(
    slug:string, target: Tile,
    url: string,
    priority: number,
    now: number,
    logo = false,
    weight = 1,

  ) {
    const key=slug+"|"+url;
    let page = pages.get(key);
    if(!page){
      page={key,slug,url,logo,priority:Infinity,last:0,bytes:0,token:0};
      pages.set(key,page);
    }
    page.weight=weight;
    page.priority = Math.min(page.priority, priority);
    if (priority !== Infinity) page.last = frame;
    if (page.start === undefined || !page.texture || weight<=0 || (logo&&!page.pinned&&priority===Infinity)) {
      target.show(undefined, 0);
      return;
    }
    const amount = T.MathUtils.smoothstep(now - page.start, 0, 200);
    target.show(page.texture, amount * weight);
    if (amount < 1 && priority !== Infinity) wake();
  }
  function address(slug:string, at:number, baseLoader:ReturnType<typeof textureLoader>,
    dayLoader:ReturnType<typeof textureLoader>,nightLoader:ReturnType<typeof textureLoader>) {
    const stock=plans.bays[slug as keyof typeof plans.bays],sheet=signs.get(slug)!;
    const art=artwork(slug);
    if(art.at!==at||!sheet||!stock)throw Error("Inconsistent bay "+slug);
    function read(url:string,master:string,source=baseLoader){
      const t=source.load(url,undefined,undefined,undefined,undefined,master);
      settings(t,false);
      return t;
    }
    const recess=tile(read(art.frontMip,art.front),unit);
    const light=read(art.dayMip,art.day,dayLoader),dark=read(art.nightMip,art.night,nightLoader);
    const side=tile(light,unit),front=tile(sheet.texture,sheet.rect);
    let previous=false;
    return {
      front,recess,side,stock,
      dispose(){recess.base.dispose();light.dispose();dark.dispose()},
      update(s:number,velocity:number,night:boolean,now:number,material:Surface){
        if(night!==previous){
          previous=night;side.select(night?dark:light,material);
        }
        // Prioritise the current camera after a jump. Short, continuous sweeps
        // can look further ahead without starving the closest address.
        const gap = at - s;
        // Do not oscillate the prefetch radius as a page crosses the soft
        // memory ceiling. A predicted address must also fit the reverse buffer.
        const predicted = Math.min(62, Math.max(-48, velocity * horizon));
        const cost = Math.min(Math.abs(gap - 6), Math.abs(gap - predicted - 6) + 13);
        const markUrl = limited ? stock.compact : stock.face;
        // The longest shop visibility range is 185 m ahead and 21 m back.
        // Release only non-visible, idle detail. The atlas always stays live.
        const remote = pages.get(slug+"|"+markUrl);
        if(remote)remote.pinned=gap>=(at>=505?-21:-12) && gap<=(at>=240?185:104);
        request(
          slug,front,
          markUrl,
          cost < 60 ? cost : Infinity,
          now,
          true,
        );
        request(
          slug,recess,
          art.front,
          cost < 36 ? cost + 5 : Infinity,
          now,
          false,
          1 - T.MathUtils.smoothstep(Math.abs(gap - 6), 23, 36),
        );
        if (slug !== "ex-events-exhibitions")
          request(
            slug,side,
            night?art.night:art.day,
            cost < 25 ? cost + 14 : Infinity,
            now,
            false,
            1 - T.MathUtils.smoothstep(Math.abs(gap - 6), 16, 25),
          );
      },
    };
  }
  return {
    address,
    begin() {
      frame++;
      horizon = streamHorizon();
      for (const p of pages.values()) {p.priority=Infinity;p.weight=0}
    },
    get pendingUpload(){return queue.length>0;},
    flush() {
      fetchNext();
      scheduleUpload();
      if (bytes > allowance) {
        // Usually the excess is pinned visible signage. Do not allocate
        // and sort the entire address book on every camera frame.
        while (bytes > allowance) {
          let p: Page | undefined;
          for (const candidate of pages.values()) {
            if (!candidate.bytes || candidate.last===frame || candidate.loading ||
                (candidate.logo && candidate.pinned)) continue;
            if (!p || candidate.last < p.last) p = candidate;
          }
          if (!p) break;
          p.texture?.dispose();
          p.texture = undefined;
          p.start = undefined;
          bytes -= p.bytes;
          p.bytes = 0;
        }
      }

    },
    dispose() {
      stopped = true;
      detailManager.abort();
      clearTimeout(uploadTimer);
      for(const p of pages.values())drop(p);
      for(const texture of new Set([...signs.values()].map(s=>s.texture)))texture.dispose();

      pages.clear();
      queue.length = 0;
    },
  };
}
