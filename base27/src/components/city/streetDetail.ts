import * as T from "three";
import { textureLoader } from "./textureLoader";
import {streamHorizon} from "./startupAssets";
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
        if(uBlend>=1.)return texture2D(uDetail,uv,bias);
        vec4 coarse=texture2D(map,uRegion.xy+uv*uRegion.zw,bias);
        if(uBlend<=0.)return coarse;
        return mix(coarse,texture2D(uDetail,uv,bias),uBlend);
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
) {
  const load = textureLoader(manager);
  const marks = load.load(plans.marks),
    windows = load.load(plans.windows);
  const filter = renderer.capabilities.getMaxAnisotropy();
  function settings(t: T.Texture, logo: boolean) {
    t.anisotropy = logo ? filter : Math.min(filter, 8);
    t.colorSpace = logo ? T.NoColorSpace : T.SRGBColorSpace;
    t.premultiplyAlpha = logo;
  }
  settings(marks, true);
  settings(windows, false);
  type Page = {
    url: string;
    logo: boolean;
    texture?: T.Texture;
    loading?: boolean;
    retry?: number;
    priority: number;
    last: number;
    start?: number;
    bytes: number;
  };
  const pages = new Map<string, Page>();
  let lastUpload = 0;
  let busy = 0,
    stopped = false,
    frame = 0,
    bytes = 0;
  const queue: Page[] = [];
  const detailManager=new T.LoadingManager();
  const loader = textureLoader(detailManager,undefined,false);
  const allowance = (limited ? 56 : 108) * 1024 * 1024;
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
  ) {
    let page = pages.get(url);
    if (!page) {
      page = { url, logo, priority: Infinity, last: 0, bytes: 0 };
      pages.set(url, page);
    }
    page.priority = Math.min(page.priority, priority);
    if (priority !== Infinity) page.last = frame;
    if (page.start === undefined || !page.texture) {
      target.show(undefined, 0);
      return;
    }
    const amount = T.MathUtils.smoothstep(now - page.start, 0, 200);
    target.show(page.texture, amount * weight);
    if (amount < 1 && priority !== Infinity) wake();
  }
  function address(slug: string, order: number, room: string, at: number) {
    const stock = plans.bays[slug as keyof typeof plans.bays];
    const front = tile(marks, stock.rect),
      recess = tile(windows, stock.room),
      side = tile(windows, stock.day);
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
        const spare = bytes < allowance*.78;
        const predicted = Math.min(spare?72:48, Math.max(spare?-58:-34, velocity * streamHorizon()));
        const cost = Math.min(Math.abs(gap - 6), Math.abs(gap - predicted - 6) + 13);
        const markUrl = limited ? stock.compact : stock.face;
        // The longest shop visibility range is 185 m ahead and 21 m back.
        // Keep full masters well beyond both boundaries for reverse travel.
        // Release only non-visible, idle detail. The atlas always stays live.
        const remote = pages.get(markUrl);
        if (remote?.texture && !remote.loading && (gap < -96 || gap > 222)) {
          front.show(undefined, 0);
          remote.texture.dispose();
          pages.delete(markUrl);
        }
        request(
          front,
          markUrl,
          cost < (spare ? 60 : 48) ? cost : Infinity,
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
    marks,
    address,
    begin() {
      frame++;
      for (const p of pages.values()) p.priority = Infinity;
    },
    flush(busyMotion = false, arriving = false) {
      // One detail mip chain per frame. Evict interior textures independently
      // of the full sign masters and the permanent common atlas.
      // A fast reversal can invalidate a queued upload before it reaches GL.
      queue.sort((a,b)=>a.priority-b.priority);
      while(queue.length && queue[0].priority===Infinity && frame-queue[0].last>3){
        const stale=queue.shift()!;
        stale.texture?.dispose();
        stale.loading=false;
        stale.texture=undefined;
      }
      if (queue.length && (!busyMotion || performance.now() - lastUpload >= 125)) {
        lastUpload = performance.now();
        const page = queue.shift()!,
          t = page.texture!;
        const img = t.image as HTMLImageElement | ImageBitmap;
        renderer.initTexture(t);
        page.start = performance.now() - (arriving ? 200 : 0);
        page.loading = false;
        if (!page.logo) {
          page.bytes = (img.width * img.height * 16) / 3;
          bytes += page.bytes;
        }
        wake();
      }
      if (bytes > allowance) {
        for (const p of [...pages.values()].sort((a, b) => a.last - b.last)) {
          if (bytes <= allowance) break;
          if (!p.bytes || frame - p.last < 3) continue;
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
      pages.clear();
      queue.length = 0;
    },
  };
}
