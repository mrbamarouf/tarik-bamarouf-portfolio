import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { cityModel, palette } from "./architecture";
import { seafront } from "./atmosphere";
import { buildWorld } from "./worlds";
import { exhibition } from "./exhibition";
import { stops, itinerary, look, through, type Pose } from "./route";
import { neighborRadius, type SceneState } from "./collection";

const { lerp, clamp, smoothstep } = T.MathUtils;
export function startScene(canvas: HTMLCanvasElement, state: SceneState, onReady: () => void) {
  const root = canvas.closest<HTMLElement>(".jc")!;
  const links = [...root.querySelectorAll<HTMLElement>("[data-sign]")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.065, 650);
  const env = seafront(scene);
  const m = palette(),
    exterior = new T.Group();
  scene.add(exterior);
  cityModel(exterior, m);
  let dead = false;
  new HDRLoader().load("/materials/venice_sunset-hdri.hdr", (hdr) => {
    if (dead) {
      hdr.dispose();
      return;
    }
    hdr.mapping = T.EquirectangularReflectionMapping;
    scene.environment = hdr;
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const sun = new T.DirectionalLight(0xffe6c8, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 750 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -27,
    right: 27,
    top: 27,
    bottom: -27,
    near: 0.5,
    far: 112,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.038;
  sun.shadow.bias = -0.00023;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const ambient = new T.HemisphereLight(0xe0efff, 0xcea985, 1.2);
  const hall = new T.PointLight(0xffdc98, 86, 15);
  const sill = new T.PointLight(0xffbe68, 36, 11);
  const rim = new T.PointLight(0xffbf70, 30, 9);
  scene.add(hall, sill, ambient, sun, sun.target, rim);
  const fog = new T.FogExp2(0xe0efff, 0.006);
  scene.fog = fog;
  const colors = [0xffe7c6, 0x789bea, 0xe4f1ff, 0x758ccd, 0xdceafb, 0x1f3262].map(
    (v) => new T.Color(v),
  );
  const water = new Reflector(new T.PlaneGeometry(180, 180), {
    textureWidth: 512,
    textureHeight: 256,
    clipBias: 0.003,
    multisample: 0,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(51, -0.678, -61);
  const foil = water.material as T.ShaderMaterial;
  foil.transparent = true;
  foil.depthWrite = false;
  foil.uniforms.clock = env.time;
  foil.fragmentShader =
    "uniform float clock;\n" +
    foil.fragmentShader
      .replace(
        "texture2DProj( tDiffuse, vUv )",
        "texture2D(tDiffuse,vUv.xy/vUv.w + vec2(.002,.006)*sin(vec2(55.,130.)*vUv.y + clock*1.91 + 6.*sin(vUv.x*25.)))",
      )
      .replace("blendOverlay( base.rgb, color ), 1.0", "base.rgb, .28");
  scene.add(water);
  // Reuse one planar capture for the polished floors. Only one reflector
  // can be visible at a time, and a stationary view reuses the last capture.
  const floor = new Reflector(new T.PlaneGeometry(11.4, 10), {
    textureWidth: 512,
    textureHeight: 320,
    multisample: 0,
    clipBias: 0.001,
  });
  const polish = floor.material as T.ShaderMaterial;
  polish.transparent = true;
  polish.depthWrite = false;
  polish.fragmentShader = polish.fragmentShader.replace(
    "blendOverlay( base.rgb, color ), 1.0",
    "base.rgb, .36",
  );
  const capture = floor.onBeforeRender.bind(floor);
  let nextCapture = 0;
  floor.onBeforeRender = (...args) => {
    if (nextCapture > 0) {
      nextCapture--;
      capture(...args);
    }
  };
  floor.visible = false;
  floor.rotation.x = -Math.PI / 2;
  const renderReflection = water.onBeforeRender.bind(water);
  let refresh = false;
  water.onBeforeRender = (...args) => {
    if (refresh) renderReflection(...args);
  };
  const loader = new T.TextureLoader();
  const blocks = stops.map((stop) => {
    const model = buildWorld(stop, m);
    scene.add(model.group);
    return { ...model, stop, pending: false };
  });
  function mark(block: (typeof blocks)[number]) {
    if (block.pending) return;
    block.pending = true;
    const { stop, logo, brand, width } = block;
    loader.load(stop.entry.logo, (t) => {
      if (dead) {
        t.dispose();
        return;
      }
      const { width: w, height: h } = t.image;
      if (w > 2048 || h > 2048) {
        const down = document.createElement("canvas");
        const scale = 2048 / Math.max(w, h);
        down.width = Math.round(w * scale);
        down.height = Math.round(h * scale);
        down.getContext("2d")?.drawImage(t.image, 0, 0, down.width, down.height);
        (t as T.Texture).image = down;
        t.needsUpdate = true;
      }
      if (stop.entry.logo.includes(".svg") || stop.entry.logo.startsWith("data:image/svg")) {
        const enlarged = document.createElement("canvas");
        enlarged.width = w * 10;
        enlarged.height = h * 10;
        enlarged.getContext("2d")?.drawImage(t.image, 0, 0, w * 10, h * 10);
        (t as T.Texture).image = enlarged;
        t.needsUpdate = true;
      }
      const [x, y, u, v] = stop.entry.crop;
      const relative = u <= 1;
      t.offset.set(relative ? x : x / w, 1 - (relative ? y + v : (y + v) / h));
      t.repeat.set(relative ? u : u / w, relative ? v : v / h);
      t.colorSpace = T.SRGBColorSpace;
      const r = relative ? (u * w) / (v * h) : u / v;
      const size = Math.min(width, r * 3.11);
      logo.scale.set(size, size / r, 1);
      brand.scale.copy(logo.scale).multiplyScalar(Math.min(1.84 / size, (0.87 * r) / size));
      logo.material.map = t;
      logo.material.needsUpdate = true;
      logo.visible = true;
      brand.visible = true;
    });
  }
  let width = 0,
    height = 0,
    aspect = 1,
    route = itinerary(1),
    progress = state.progress,
    travel = 0,
    night = +state.night;
  let saved: Pose | undefined,
    active = -1,
    show: ReturnType<typeof exhibition> | undefined;
  function resize() {
    width = Math.max(canvas.clientWidth, 1);
    height = Math.max(canvas.clientHeight, 1);
    aspect = width / height;
    route = itinerary(aspect);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.85, Math.sqrt(2300000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    nextCapture = 2;
    if (saved) saved = route(Number(root.dataset.savedAt));
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const vector = new T.Vector3(),
    corner = new T.Vector3();
  function buttons() {
    blocks.forEach(({ stop, group, logo }, i) => {
      const el = links[i];
      if (!el) return;
      let visible = group.visible && logo.visible && !state.target && !travel;
      if (visible) {
        logo.getWorldPosition(vector);
        const length = camera.position.distanceTo(vector);
        const front =
          (camera.position.x - stop.x) * Math.sin(stop.yaw) +
          (camera.position.z - stop.z) * Math.cos(stop.yaw);
        corner.copy(vector);
        corner.y += 1;
        corner.project(camera);
        vector.project(camera);
        visible =
          front > length * 0.25 &&
          length < 88 &&
          vector.z < 1 &&
          vector.z > 0 &&
          Math.abs(vector.x) < 0.966 &&
          Math.abs(vector.y) < 0.84;
        if (visible) {
          const px = ((corner.y - vector.y) * height) / 2;
          const w = Math.max(44, px * (logo.scale.x + 0.86)),
            h = Math.max(44, px * (logo.scale.y + 1.12));
          el.style.width = w + "px";
          el.style.height = h + "px";
          el.style.transform =
            "translate3d(" +
            (((1 + vector.x) * width) / 2 - w / 2) +
            "px," +
            (((1 - vector.y) * height) / 2 - h / 2) +
            "px,0)";
          el.style.zIndex = String(Math.round(80 - length));
        }
      }
      el.style.visibility = visible ? "visible" : "hidden";
    });
  }
  let then = 0,
    tick = 0,
    next = 0,
    ready = false,
    previousProgress = -1,
    lastNight = -1,
    refreshed = 0;
  const shadowPos = new T.Vector3(99, 0, 99);
  function draw(now: number) {
    if (dead) return;
    next = requestAnimationFrame(draw);
    if (document.hidden || (ready && state.paused)) return;
    const dt = Math.min(0.11, (now - then) / 1000);
    const reduced = motion.matches;
    const target = stops.findIndex((b) => b.entry.slug === state.target);
    const still =
      progress === state.progress &&
      Math.abs(night - Number(state.night)) < 0.002 &&
      ((active === target && travel === 1 && root.dataset.frame === String(state.slide)) ||
        (target < 0 && !travel));
    if (still && now - then < (travel || reduced ? 100 : 33)) return;
    then = now;
    if (!reduced) tick += dt;
    if (active >= 0 && target !== active) {
      travel = reduced ? 0 : Math.max(0, travel - dt / 1.54);
      if (!travel) {
        blocks[active].plaqueMount.visible = false;
        show?.dispose();
        show = undefined;
        active = -1;
        delete root.dataset.frame;
      }
    }
    if (active < 0) {
      const to = target >= 0 ? target + 1 : state.progress;
      const delta = to - progress;
      const bend = progress >= 5 && progress <= 6 && Math.abs(delta) < 1.3;
      const speed = bend ? 3.4 : Math.abs(delta) > 1.2 ? 1.9 : 5.45;
      const distance = delta * (1 - Math.exp(-dt * speed));
      progress += reduced ? delta : clamp(distance, -dt * 5.6, dt * 5.6);
      if (Math.abs(to - progress) < 0.006) progress = to;
      if (target >= 0 && progress === to) {
        active = target;
        saved = route(progress);
        const b = blocks[active];
        const snapshot = {
          slug: b.stop.entry.slug,
          segment: b.stop.segment,
          progress,
          position: saved.eye.toArray(),
          look: look(saved).toArray(),
          yaw: saved.yaw,
          zoom: saved.zoom,
          fov: saved.fov,
          horizon: saved.horizon,
        };
        root.dataset.door = JSON.stringify(snapshot);
        root.dataset.savedAt = String(progress);
        try {
          sessionStorage.setItem("jeddah-door", root.dataset.door);
        } catch {
          /* The in-memory pose survives storage restrictions. */
        }
        b.group.add(floor);
        floor.position.set(0, b.floorHeight + 0.012, -8.07);
        show = exhibition(b.stop.entry, b.group, m);
      }
    }
    if (active >= 0 && active === target) travel = reduced ? 1 : Math.min(1, travel + dt / 2.24);
    const pose =
      active >= 0 && saved
        ? through(stops[active], saved, travel, aspect)
        : saved &&
            !travel &&
            progress === state.progress &&
            progress === Number(root.dataset.savedAt)
          ? saved
          : route(progress);
    camera.position.copy(pose.eye);
    camera.rotation.y = pose.yaw;
    camera.fov = pose.fov;
    camera.zoom = pose.zoom;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = pose.horizon * 2 - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    if (active >= 0) {
      const block = blocks[active];
      const { plaqueMount } = block;
      const portrait = aspect < 0.9;
      plaqueMount.visible = portrait || (aspect >= 1.36 && block.stop.entry.layout === "suite");
      if (portrait) {
        plaqueMount.scale.setScalar(0.63);
        plaqueMount.position.set(0, 4.94, -7.57);
      } else {
        plaqueMount.scale.setScalar(1);
        plaqueMount.position.set(3.57, 4.94, -10.43);
      }
    }
    floor.visible = travel > 0.52;
    if (floor.visible && (travel !== 1 || Math.abs(night - Number(state.night)) > 0.002))
      nextCapture = 2;
    if (show && show.update(state.slide, aspect, pose.fov, dt, reduced)) {
      if (root.dataset.frame !== String(state.slide)) nextCapture = 6;
      root.dataset.frame = String(state.slide);
    }
    root.dataset.travel =
      travel === 1
        ? "inside"
        : travel || target >= 0 || progress !== state.progress
          ? "moving"
          : "city";
    root.dataset.position = progress.toFixed(3);
    if (!travel && progress === state.progress)
      root.dataset.pose = JSON.stringify({
        position: pose.eye.toArray(),
        yaw: pose.yaw,
        horizon: pose.horizon,
        fov: pose.fov,
        zoom: pose.zoom,
      });
    const nearest = active >= 0 ? active : clamp(Math.round(progress) - 1, 0, blocks.length - 1);
    blocks.forEach((b, i) => {
      const inRange =
        travel > 0.71
          ? i === active
          : Math.abs(i - nearest) <= neighborRadius ||
            (progress > 10 && i >= 11) ||
            (progress > 4 && progress < 7 && i < 11);
      b.group.visible = inRange;
      if (inRange) mark(b);
      b.doors.forEach((leaf, j) => {
        leaf.position.x =
          (j ? 1 : -1) * (1.33 + (active === i ? 2.58 * smoothstep(travel, 0.18, 0.54) : 0));
      });
    });
    exterior.visible = travel < 0.71;
    night = lerp(night, +state.night, reduced ? 1 : 1 - Math.exp(-dt * 3));
    env.time.value = tick;
    env.night.value = night;
    water.visible = progress < 6 && travel < 0.48;
    refresh =
      now - refreshed > 165 ||
      Math.abs(previousProgress - progress) > 0.015 ||
      (lastNight !== night && Math.abs(lastNight - night) > 0.02);
    if (refresh) {
      refreshed = now;
      lastNight = night;
      previousProgress = progress;
    }
    const b = blocks[nearest].stop;
    if (shadowPos.distanceToSquared(pose.eye) > 7) {
      shadowPos.copy(pose.eye);
      sun.target.position.copy(look(pose));
      sun.position.copy(sun.target.position).add(new T.Vector3(35, 24, 33));
      renderer.shadowMap.needsUpdate = true;
    }
    sun.intensity = lerp(2.56, 0.34, night);
    sun.color.copy(colors[0]).lerp(colors[1], night);
    ambient.color.copy(colors[2]).lerp(colors[3], night);
    ambient.intensity = lerp(1.36, 0.46, night);
    scene.environmentIntensity = lerp(0.78, 0.205, night);
    fog.color.copy(colors[4]).lerp(colors[5], night);
    fog.density = 0.0073 * (1 - travel);
    m.lamp.color.setRGB(1, 0.7, 0.32).multiplyScalar(0.64 + night * 0.72);
    m.warm.color.setRGB(1, 0.73, 0.33).multiplyScalar(1 + night * 0.44);
    m.glass.opacity = 0.15 + night * 0.046;
    hall.position.copy(b.local(-2, 5.21, -7.34));
    hall.color.setHex(b.entry.accent).lerp(colors[0], 0.54);
    hall.intensity = 76 + night * 29;
    rim.position.copy(b.local(3.95, 1.67, -9.52));
    rim.intensity = 6 + night * 3;
    sill.position.copy(b.local(1.6, 3.3, -0.91));
    sill.intensity = 37 + night * 21;
    buttons();
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      onReady();
    }
  }
  next = requestAnimationFrame(draw);
  return () => {
    dead = true;
    cancelAnimationFrame(next);
    observer.disconnect();
    show?.dispose();
    water.dispose();
    floor.dispose();
    sun.shadow.dispose();
    scene.environment?.dispose();
    scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose();
        const mat = o.material;
        for (const item of Object.values(mat)) if (item instanceof T.Texture) item.dispose();
        mat.dispose();
      }
    });
    renderer.dispose();
  };
}
