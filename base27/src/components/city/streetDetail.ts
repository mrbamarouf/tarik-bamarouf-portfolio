import * as T from "three";
import { textureLoader } from "./textureLoader";
import {streamHorizon} from "./startupAssets";
import spatial from "./spatial.json";
import { rooms } from "./exposures5";
import plans from "./streetMaps.json";

type Surface = T.MeshBasicMaterial | T.MeshStandardMaterial;
export type Tile = ReturnType<typeof tile>;

// A permanent, guttered mip chain covers *every* address, including both
// exposures of the corner windows. Detail maps can be evicted independently.
function tile(base: T.Texture, rect: number[]) {
  const box = { value: new T.Vector4().fromArray(rect) };
  const detail = { value: base };
  const bandUV = {value: new T.Vector2(1,0)};
  const mix = { value: 0 };
  function bind(mat: Surface) {
    const inject = mat.onBeforeCompile;
    const key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + "-resident-2";
    mat.onBeforeCompile = (s, gl) => {
      inject.call(mat, s, gl);
      Object.assign(s.uniforms, { uRegion: box, uDetail: detail, uBlend: mix, uBand: bandUV });
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <map_pars_fragment>",
          `
      #include <map_pars_fragment>
      uniform vec4 uRegion;
      uniform sampler2D uDetail;
      uniform float uBlend;
      uniform vec2 uBand;
      vec4 detailSample(vec2 uv, float bias) {
        vec2 fine=vec2(uv.x,uv.y*uBand.x+uBand.y);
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
    select(rect: number[]) {
      box.value.fromArray(rect);
      detail.value = base;
      mix.value = 0;
    },
    crop(top:number,height:number) {
      bandUV.value.set(1254/height,1-(1254-top)/height);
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
) {
  const load = textureLoader(manager);
  const windows=load.load(plans.windows);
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
  settings(windows, false);

  type Page = {
    url: string;
    logo: boolean;
    band?: {top:number;height:number};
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
  let lastUpload = 0;
  let busy = 0,
    stopped = false,
    frame = 0,
    bytes = 0;
  const queue: Page[] = [];
  const detailManager=new T.LoadingManager();
  const loader = textureLoader(detailManager,undefined,false);
  const allowance = (limited ? 18 : 32) * 1024 * 1024;
  function fetchNext() {
    if (stopped) return;
    while (busy + queue.length < (limited ? 2 : 3)) {
      let best: Page | undefined;
      for (const p of pages.values()) {
        if (p.loading || p.texture || p.priority === Infinity || (p.retry ?? 0) > performance.now())
          continue;
        if (!best || p.priority < best.priority) best = p;
      }
      if (!best) return;
      const page = best;
      busy++;
      page.loading = true;
      const incoming = loader.load(
        page.url,
        (t) => {
          busy--;
          if (stopped) {
            t.dispose();
            return;
          }
          page.texture = t;
          queue.push(page);
          wake();
        },
        undefined,
        () => {
          busy--;
          page.loading = false;
          page.retry = performance.now() + 5000;
          fetchNext();
        },
        page.band,
      );
      settings(incoming, page.logo);
    }
  }
  function request(
    target: Tile,
    url: string,
    priority: number,
    now: number,
    logo = false,
    weight = 1,
    band?: {top:number;height:number},
  ) {
    const key=band ? url+"@"+band.top : url;
    let page = pages.get(key);
    if (!page) {
      page = { url, logo, band, priority: Infinity, last: 0, bytes: 0 };
      pages.set(key, page);
    }
    page.priority = Math.min(page.priority, priority);
    if (priority !== Infinity) page.last = frame;
    if (page.start === undefined || !page.texture || weight<=0 || (logo&&!page.pinned&&priority===Infinity)) {
      target.show(undefined, 0);
      return;
    }
    const amount = T.MathUtils.smoothstep(now - page.start, 0, 200);
    if(band){
      if((page.texture.image as ImageBitmap).height===band.height)target.crop(band.top,band.height);
      else target.crop(0,1254);
    }
    target.show(page.texture, amount * weight);
    if (amount < 1 && priority !== Infinity) wake();
  }
  function address(slug: string, order: number, room: string, at: number) {
    const stock = plans.bays[slug as keyof typeof plans.bays];
    const sheet = signs.get(slug)!;

    const front = tile(sheet.texture,sheet.rect),
      recess = tile(windows, stock.room),
      side = tile(windows, stock.day);
    const exposure=rooms[slug];
    // Match the homogeneous projection in rooms5. Align crop edges with
    // mip levels and include neighboring rows for anisotropic filtering.
    const top=exposure?Math.max(0,Math.floor((exposure[1]-24)/16)*16):0;
    const band=exposure && exposure[0]!=="auditorium" && room.startsWith("/walk/v5/")
      ? {top,height:Math.min(1254,Math.ceil((exposure[2]+24)/16)*16)-top}
      : undefined;
    let dark = false;
    return {
      front,
      recess,
      side,
      stock,
      update(s: number, velocity: number, night: boolean, now: number) {
        if (night !== dark) {
          dark = night;
          side.select(night ? stock.night : stock.day);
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
        const remote = pages.get(markUrl);
        if(remote)remote.pinned=gap>=(at>=505?-21:-12) && gap<=(at>=240?185:104);
        if (remote?.texture && !remote.loading && (gap < -109 || gap > (at>=240 ? 196 : 137))) {
          front.show(undefined, 0);
          bytes-=remote.bytes;
          remote.texture.dispose();
          pages.delete(markUrl);
        }
        request(
          front,
          markUrl,
          cost < 60 ? cost : Infinity,
          now,
          true,
        );
        request(
          recess,
          room,
          cost < 36 ? cost + 5 : Infinity,
          now,
          false,
          1 - T.MathUtils.smoothstep(Math.abs(gap - 6), 23, 36),
          band,
        );
        if (slug !== "ex-events-exhibitions")
          request(
            side,
            "/district/i" + order + (night ? "-night" : "") + ".webp",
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
      for (const p of pages.values()) p.priority = Infinity;
    },
    get pendingUpload(){return queue.length>0;},
    flush(busyMotion = false) {
      // Count full sign masters as well as interiors. Keep the regional
      // base resident, and never upload a speculative image after a reversal.
      // A fast reversal can invalidate a queued upload before it reaches GL.
      queue.sort((a,b)=>a.priority-b.priority);
      while(queue.length && queue[0].priority===Infinity && frame-queue[0].last>16){
        const stale=queue.shift()!;
        stale.texture?.dispose();
        stale.loading=false;
        stale.texture=undefined;
      }
      if (queue.length && Number.isFinite(queue[0].priority) && (!busyMotion || (queue[0].priority<18 && performance.now()-lastUpload>=125))) {
        lastUpload = performance.now();
        const page = queue.shift()!,
          t = page.texture!;
        const img = t.image as HTMLImageElement | ImageBitmap;
        renderer.initTexture(t);
        page.start = performance.now();
        page.loading = false;
        page.bytes = Math.ceil(img.width * img.height * 16 / 3);
        bytes += page.bytes;
        wake();
      }
      if (bytes > allowance) {
        // Usually the excess is pinned visible signage. Do not allocate
        // and sort the entire address book on every camera frame.
        while (bytes > allowance) {
          let p: Page | undefined;
          for (const candidate of pages.values()) {
            if (!candidate.bytes || frame - candidate.last < 16 || candidate.loading ||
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
      fetchNext();
      if (queue.length) wake();
    },
    dispose() {
      stopped = true;
      detailManager.abort();
      for (const p of pages.values()) p.texture?.dispose();
      for(const texture of new Set([...signs.values()].map(s=>s.texture)))texture.dispose();
      windows.dispose();
      pages.clear();
      queue.length = 0;
    },
  };
}
