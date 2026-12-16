import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { createCoast } from "./coast4";
import { detailing } from "./finishes4";
import { polish } from "./reflection4";
import { palette } from "./architecture";
import { addStreet } from "./streets3";
import { buildShop } from "./facades3";
import { makeSign } from "./signage5";
import { roomUrl } from "./exposures5";
import { frontage } from "./lens3";
import { tenants, mark, type camera } from "./route";

export function createWalk(canvas: HTMLCanvasElement, stage: HTMLElement, dirty: () => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const limited = renderer.capabilities.maxTextureSize < 8192 || navigator.hardwareConcurrency <= 4;
  const touch = matchMedia("(pointer: coarse)").matches;
  const scene = new T.Scene(),
    lens = new T.PerspectiveCamera(56, 1, 0.075, 520);
  const { sky, env } = createCoast(scene);
  // A fresh street needs its shared finishes and HDR lighting before reveal.
  // Streaming other blocks later must never put the curtain back.
  let lit = false,
    missingFinish = false;
  const finishes = new T.LoadingManager(
    () => {
      lit = true;
      wake();
    },
    undefined,
    () => {
      missingFinish = true;
    },
  );
  const m = detailing(
    palette(() => wake(), true, finishes),
    env.night,
    () => wake(),
    finishes,
  );
  const street = new T.Group();
  scene.add(street);
  addStreet(street, m);
  const stone = polish(renderer, scene, m.pavement, limited || touch);
  const fog = new T.FogExp2(0xc5d7eb, 0.0066);
  scene.fog = fog;
  const sun = new T.DirectionalLight(0xffedce, 2.3);
  const ambient = new T.HemisphereLight(0xe0f3ff, 0xf5c399, 1.14);
  const lamps = Array.from({ length: 3 }, () => new T.PointLight(0xffdfb8, 0, 11, 2));
  scene.add(ambient, sun, sun.target, ...lamps);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  sun.castShadow = renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.shadow.mapSize.setScalar(touch || limited ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -24,
    right: 24,
    top: 24,
    bottom: -24,
    near: 0.5,
    far: 126,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.033;
  sun.shadow.bias = -0.00015;
  const loader = new T.TextureLoader();
  let stopped = false,
    shadowAt = Infinity,
    prevLight: boolean | undefined;
  const wake = () => {
    if (!stopped) dirty();
  };
  new HDRLoader(finishes).load(
    "/materials/venice_sunset-hdri.hdr",
    (tex) => {
      if (stopped) {
        tex.dispose();
        return;
      }
      tex.mapping = T.EquirectangularReflectionMapping;
      scene.environment = tex;
      wake();
    },
    undefined,
    wake,
  );
  // A single canvas projection drives both the lit signs and their hit regions.
  const anisotropy = Math.min(12, renderer.capabilities.getMaxAnisotropy());
  // Neighbouring tenants share GPU storage. Release each atlas after the
  // final dependent entrance leaves the preload range, even on fast jumps.
  const rooms = new Map<
    string,
    { map: T.Texture; refs: number; ready: boolean; failed: boolean }
  >();
  function rent(url: string) {
    let source = rooms.get(url);
    if (!source) {
      const map = new T.Texture();
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = anisotropy;
      source = { map, refs: 0, ready: false, failed: false };
      rooms.set(url, source);
    }
    return source;
  }
  const stores = tenants.map((plot) => {
    const { entry, at, side } = plot;
    const pos = frontage(at, side);
    const url = roomUrl(entry);
    const atlas = rent(url);
    const secondary = new T.Texture();
    secondary.colorSpace = T.SRGBColorSpace;
    secondary.anisotropy = anisotropy;
    const shop = buildShop(plot, m, atlas.map, env.night, secondary);
    const sideBay = shop.group.getObjectByName("window:" + entry.slug);
    let detail = "";
    const recess = shop.group.getObjectByName("recess:" + entry.slug)!;
    shop.group.position.set(pos.x, 0, pos.z);
    shop.group.rotation.y = pos.rotation;
    scene.add(shop.group);
    const { sign, install, loadArtwork } = makeSign(shop, entry, env.night);
    shop.group.updateMatrixWorld(true);
    const button = stage.querySelector<HTMLButtonElement>('[data-door="' + entry.slug + '"]')!;
    const plaque = button.querySelector<HTMLElement>(".plaque")!;
    let fitted = false,
      occupied = false;
    function load(night: boolean) {
      const angle = "/district/i" + entry.order + (night ? "-night" : "") + ".webp";
      if (sideBay && detail !== angle) {
        detail = angle;
        loader.load(angle, (texture) => {
          if (!stopped && detail === angle) {
            secondary.dispose();
            secondary.image = texture.image;
            secondary.needsUpdate = true;
            sideBay.visible = true;
            wake();
          }
          texture.dispose();
        });
      }
      if (!fitted) {
        fitted = true;
        const use = (tex: T.Texture, original: boolean) => {
          if (stopped) {
            tex.dispose();
            return;
          }
          install(tex, original, touch ? 1152 : 1536, anisotropy);
          wake();
        };
        loadArtwork(loader, touch ? 1152 : 1536, use, () => {
          if (!stopped) loader.load(mark(entry.slug), (t) => use(t, false));
        });
      }
      if (!occupied) {
        occupied = true;
        if (++atlas.refs === 1) {
          // Load only once per shared GPU map. A late response may be used
          // again after a reverse jump, provided at least one door needs it.
          loader.load(
            url,
            (texture) => {
              if (atlas.refs && !stopped && !atlas.ready) {
                atlas.map.image = texture.image;
                atlas.map.needsUpdate = true;
                atlas.ready = true;
                wake();
              }
              texture.dispose();
            },
            undefined,
            () => {
              atlas.failed = true;
              wake();
            },
          );
        }
      }
      recess.visible = atlas.ready;
    }
    function release() {
      if (!occupied) return;
      occupied = false;
      recess.visible = false;
      if (sideBay) {
        detail = "";
        sideBay.visible = false;
        secondary.dispose();
        secondary.image = null;
      }
      if (--atlas.refs === 0) {
        atlas.map.dispose();
        atlas.map.image = null;
        atlas.ready = false;
      }
    }
    const spill = new T.Vector3(0, 3.54, 2.19).applyMatrix4(shop.group.matrixWorld);
    return { at, shop, sign, button, plaque, load, release, spill, recess, sideBay };
  });
  let width = 0,
    height = 0;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3();
  function render(p: ReturnType<typeof camera>, w: number, h: number, night: boolean) {
    if (stopped || !w || !h) return;
    if (missingFinish) throw Error("City material unavailable");
    if (width !== w || height !== h) {
      width = w;
      height = h;
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, touch ? 2.5 : 2, Math.sqrt((limited ? 2.1e6 : 4.6e6) / (w * h))),
      );
      renderer.setSize(w, h, false);
      lens.aspect = w / h;
      lens.fov = (2 * Math.atan(h / (2 * p.focal)) * 180) / Math.PI;
      lens.updateProjectionMatrix();
    }
    lens.position.set(p.x, p.eye, p.z);
    lens.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
    lens.updateMatrixWorld();
    sky.position.copy(lens.position);
    env.time.value = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : performance.now() / 1000;
    if (prevLight !== night) {
      prevLight = night;
      env.night.value = night ? 1 : 0;
      ambient.color.setHex(night ? 0x9db8e5 : 0xe0efff);
      ambient.intensity = night ? 0.83 : 1.38;
      sun.color.setHex(night ? 0xabbfea : 0xffe1b7);
      sun.intensity = night ? 0.59 : 2.73;
      m.blossom.color.setHex(night ? 0xccbaba : 0xfffcf6);
      fog.color.setHex(night ? 0x223454 : 0xbacada);
      fog.density = night ? 0.0066 : 0.0058;
      scene.environmentIntensity = night ? 0.32 : 0.7;
      m.aura.opacity = night ? 0.69 : 0.18;
      m.contact.opacity = night ? 0.92 : 0.75;
      shadowAt = Infinity;
    }
    const fx = Math.sin(p.yaw),
      fz = -Math.cos(p.yaw);
    // The light stays at each entrance as the viewer passes. Fade only
    // outside its useful range and reuse a fixed set of scene lights.
    let lampIndex = 0;
    for (const { at, spill } of stores) {
      const gap = Math.abs(at - p.s);
      if (gap >= 15 || lampIndex === lamps.length) continue;
      const lamp = lamps[lampIndex++];
      lamp.position.copy(spill);
      lamp.intensity = (night ? 22 : 4.2) * (1 - T.MathUtils.smoothstep(gap, 10, 15));
    }
    for (; lampIndex < lamps.length; lampIndex++) lamps[lampIndex].intensity = 0;
    if (Math.abs(shadowAt - p.s) > 7) {
      shadowAt = p.s;
      sun.target.position.set(p.x + fx * 8, 2, p.z + fz * 8);
      sun.position.copy(sun.target.position).add(new T.Vector3(-47, 30, -23));
      renderer.shadowMap.needsUpdate = true;
    }
    for (const { at, shop, sign, button, plaque, load, release } of stores) {
      const gap = at - p.s;
      shop.group.visible = gap > -12 && gap < (at >= 240 ? 185 : 104);
      if (gap > -13 && gap < 58) load(night);
      else if (gap < -36 || gap > 85) release();
      if (gap < 1 || gap > 26 || p.s < -0.5) {
        button.hidden = true;
        continue;
      }
      const pos = shop.anchor;
      a.copy(pos).applyMatrix4(shop.group.matrixWorld).project(lens);
      if (a.z < 0 || a.z > 1 || Math.abs(a.x) > 1.05 || Math.abs(a.y) > 1) {
        button.hidden = true;
        continue;
      }
      b.set(-3.7, 2.3, pos.z).applyMatrix4(shop.group.matrixWorld).project(lens);
      c.set(3.7, 2.3, pos.z).applyMatrix4(shop.group.matrixWorld).project(lens);
      d.set(0, 0.07, pos.z).applyMatrix4(shop.group.matrixWorld).project(lens);
      const x = (a.x + 1) * w * 0.5,
        y = (1 - a.y) * h * 0.5;
      const scale = ((d.y - a.y) * h * -0.5) / pos.y;
      if (scale <= 0) {
        button.hidden = true;
        continue;
      }
      const bw = Math.max(46, Math.min(w, Math.abs(b.x - c.x) * w * 0.5));
      const rise = shop.logoHeight * 0.5 + 0.15;
      const bh = Math.max(46, scale * (pos.y + rise));
      const top = y - rise * scale;
      button.style.cssText =
        "left:" +
        (x - bw * 0.5) +
        "px;top:" +
        top +
        "px;width:" +
        bw +
        "px;height:" +
        bh +
        "px;z-index:" +
        Math.round(34 - gap);
      const pw = Math.min(bw, Math.max(15, (sign.scale.x * bw) / 7.4));
      const ph = scale * sign.scale.y;
      plaque.style.cssText =
        "left:" +
        (bw - pw) / 2 +
        "px;top:" +
        (y - top - ph / 2) +
        "px;width:" +
        pw +
        "px;height:" +
        ph +
        "px";
      if (shop.can) {
        const tin = button.querySelector<HTMLElement>(".tin")!;
        a.copy(shop.can.position).applyMatrix4(shop.group.matrixWorld).project(lens);
        tin.style.cssText =
          "left:" +
          (((a.x + 1) * w) / 2 - x + bw / 2 - scale * 0.76) +
          "px;top:" +
          (((1 - a.y) * h) / 2 - top - scale * 1.14) +
          "px;width:" +
          scale * 1.52 +
          "px;height:" +
          scale * 2.28 +
          "px";
      }
      button.hidden = false;
    }
    stone.update(lens, night);
    renderer.render(scene, lens);
    if (
      !canvas.dataset.fitted &&
      lit &&
      stores.every(
        ({ at, sign, recess, sideBay }) =>
          at < p.s - 3 ||
          at > p.s + 26 ||
          (sign.visible && recess.visible && (!sideBay || sideBay.visible)),
      )
    ) {
      canvas.dataset.fitted = "true";
    }
  }
  function destroy() {
    stopped = true;
    delete canvas.dataset.fitted;
    stone.dispose();
    const resources = new Set<{ dispose(): void }>();
    if (scene.environment) resources.add(scene.environment);
    scene.traverse((o) => {
      const mesh = o as T.Mesh;
      if ((mesh as T.InstancedMesh).isInstancedMesh) resources.add(mesh as T.InstancedMesh);
      if (mesh.geometry) resources.add(mesh.geometry);
      if (!mesh.material) return;
      for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (resources.has(mat)) continue;
        resources.add(mat);
        for (const value of Object.values(mat))
          if (value instanceof T.Texture) resources.add(value);
      }
    });
    resources.forEach((o) => o.dispose());
    sun.shadow.dispose();
    renderer.dispose();
  }
  return { render, destroy };
}
