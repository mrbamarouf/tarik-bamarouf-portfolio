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
import plans from "./streetMaps.json";
import { residency } from "./streetDetail";
import { tenants, type camera } from "./route";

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
  lens.layers.enable(1);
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
  const cache = residency(renderer, finishes, limited || touch, () => wake());
  const controller = new AbortController();
  finishes.itemStart(plans.metal);
  async function metal() {
    try {
      const response = await fetch(plans.metal, { signal: controller.signal });
      if (!response.ok) throw Error("Missing relief");
      const packed =
        response.body && typeof DecompressionStream !== "undefined"
          ? new Uint8Array(
              await new Response(
                response.body.pipeThrough(new DecompressionStream("gzip")),
              ).arrayBuffer(),
            )
          : (await import("three/examples/jsm/libs/fflate.module.js")).gunzipSync(
              new Uint8Array(await response.arrayBuffer()),
            );
      const expected = Object.values(plans.bays).reduce((sum, bay) => sum + bay.count * 20, 0);
      if (packed.length !== expected) throw Error("Incomplete relief");
      const data = new ArrayBuffer(packed.length);
      const bytes = new Uint8Array(data);
      // Inverse of the offline lane packing, once before the first frame.
      for (const { offset, count } of Object.values(plans.bays)) {
        let at = offset;
        for (const [stride, size] of [
          [6, count * 6],
          [3, count * 3],
          [3, count * 3],
          [24, count * 8],
        ]) {
          const base = at;
          for (let i = 0; i < stride; i++) {
            let prev = 0;
            for (let j = i; j < size; j += stride) bytes[base + j] = prev += packed[at++];
          }
        }
      }
      if (stopped) return;
      for (const store of stores) {
        store.relief(data);
        store.shop.group.updateMatrixWorld(true);
      }
    } catch {
      if (!stopped) finishes.itemError(plans.metal);
    } finally {
      finishes.itemEnd(plans.metal);
    }
  }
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
  sun.shadow.mapSize.setScalar(limited ? 1024 : touch ? 1536 : 2048);
  sun.shadow.radius = 1.45;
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

  let stopped = false,
    shadowAt = Infinity,
    prevLight: boolean | undefined;
  const wake = () => {
    if (!stopped) dirty();
  };
  new HDRLoader(finishes).load(
    plans.sky,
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

  void metal();
  const stores = tenants.map((plot) => {
    const { entry, at, side } = plot;
    const pos = frontage(at, side);
    const maps = cache.address(entry.slug, entry.order, roomUrl(entry), at);
    const shop = buildShop(plot, m, maps.recess.base, env.night, maps.side.base, finishes);
    const room = shop.group.getObjectByName("recess:" + entry.slug) as T.Mesh<
      T.BufferGeometry,
      T.MeshBasicMaterial
    >;
    maps.recess.bind(room.material);
    maps.side.bind(shop.bayMat);
    shop.group.position.set(pos.x, 0, pos.z);
    shop.group.rotation.y = pos.rotation;
    scene.add(shop.group);
    const { sign, relief } = makeSign(shop, entry, env.night, maps.front, maps.stock);
    shop.group.updateMatrixWorld(true);
    const button = stage.querySelector<HTMLButtonElement>('[data-door="' + entry.slug + '"]')!;
    const plaque = button.querySelector<HTMLElement>(".plaque")!;
    const spill = new T.Vector3(0, 3.54, 2.19).applyMatrix4(shop.group.matrixWorld);
    return { at, shop, sign, button, plaque, maps, relief, spill };
  });
  let compiling = false,
    prepared = false;
  let lastFrame = 0,
    previousS = NaN,
    velocity = 0,
    pressure = 0,
    scaleFactor = 1;
  let settle = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pixels = limited ? 3.15e6 : touch ? 5.2e6 : 3840 * 2160;
  let width = 0,
    height = 0;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    d = new T.Vector3();
  function render(p: ReturnType<typeof camera>, w: number, h: number, night: boolean) {
    if (stopped || !w || !h) return;
    if (missingFinish) throw Error("City material unavailable");
    const now = performance.now(),
      elapsed = now - lastFrame;
    const delta = p.s - previousS;
    const moving = Number.isFinite(delta) && delta !== 0;
    velocity =
      moving && elapsed < 110 && Math.abs(delta) < 14
        ? 0.64 * velocity + (0.36 * delta * 1000) / Math.max(8, elapsed)
        : 0;
    if (moving && prepared && elapsed < 110) {
      // A missed vsync is not a reason to resize the swapchain. Only act
      // after sustained pressure, and recover full resolution when settled.
      pressure = T.MathUtils.clamp(pressure + (elapsed > 23 ? 1 : -0.48), 0, 18);
      if (pressure >= 9 && scaleFactor === 1) {
        scaleFactor = 0.85;
        width = 0;
      }
    }
    if (moving && scaleFactor < 1) {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        pressure = 0;
        scaleFactor = 1;
        width = 0;
        wake();
      }, 380);
    }
    lastFrame = now;
    previousS = p.s;
    if (width !== w || height !== h) {
      width = w;
      height = h;
      const dpr = Math.min(
        Math.max(devicePixelRatio, limited ? 1 : 1.18),
        3,
        Math.sqrt(pixels / (w * h)),
      );
      renderer.setDrawingBufferSize(w, h, dpr * scaleFactor);
      lens.aspect = w / h;
      lens.fov = (2 * Math.atan(h / (2 * p.focal)) * 180) / Math.PI;
      lens.updateProjectionMatrix();
    }
    lens.position.set(p.x, p.eye, p.z);
    lens.rotation.set(p.pitch, -p.yaw, 0, "YXZ");
    lens.updateMatrixWorld();
    sky.position.copy(lens.position);
    env.time.value = reduced.matches ? 0 : performance.now() / 1000;
    if (prevLight !== night) {
      prevLight = night;
      env.night.value = night ? 1 : 0;
      ambient.color.setHex(night ? 0x9db8e5 : 0xe0efff);
      ambient.intensity = night ? 0.83 : 1.38;
      sun.color.setHex(night ? 0xabbfea : 0xffe1b7);
      sun.intensity = night ? 0.59 : 2.73;
      m.blossom.color.setHex(night ? 0xccbaba : 0xfffcf6);
      fog.color.setHex(night ? 0x223454 : 0xbacada);
      fog.density = night ? 0.0059 : 0.0051;
      scene.environmentIntensity = night ? 0.32 : 0.7;
      m.aura.opacity = night ? 0.69 : 0.18;
      m.contact.opacity = night ? 0.92 : 0.75;
      shadowAt = Infinity;
    }
    cache.begin();
    for (const store of stores) store.maps.update(p.s, velocity, night, now);
    if (!lit || !prepared) {
      if (lit && !compiling) {
        compiling = true;
        // The geometry is rigid. Freeze its transforms once and warm every
        // material, including the districts outside the first frustum.
        street.updateMatrixWorld(true);
        for (const group of [street, ...stores.map((s) => s.shop.group)]) {
          group.traverse((o) => {
            o.matrixAutoUpdate = false;
            o.matrixWorldAutoUpdate = false;
          });
        }
        void renderer.compileAsync(scene, lens).then(
          () => {
            prepared = true;
            wake();
          },
          () => {
            missingFinish = true;
            wake();
          },
        );
      }
      return;
    }
    cache.flush();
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
    for (const { at, shop, sign, button, plaque } of stores) {
      const gap = at - p.s;
      shop.group.visible = gap > -12 && gap < (at >= 240 ? 185 : 104);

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
        "left:0;top:0;transform:translate3d(" +
        (x - bw * 0.5) +
        "px," +
        top +
        "px,0);width:" +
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
    if (!canvas.dataset.fitted) canvas.dataset.fitted = "true";
  }
  function destroy() {
    stopped = true;
    window.clearTimeout(settle);
    controller.abort();
    cache.dispose();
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
