import * as T from "three";
import { cityModel } from "./architecture";
import { seafront } from "./atmosphere";
import { entrances, first, screens, type SceneState } from "./collection";

const clamp = T.MathUtils.clamp;
const mix = T.MathUtils.lerp;
const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1);
const v3 = (...p: [number, number, number]) => new T.Vector3(...p);

export function startScene(canvas: HTMLCanvasElement, state: SceneState, onReady: () => void) {
  const root = canvas.closest<HTMLElement>(".jc")!;
  const links = Array.from(root.querySelectorAll<HTMLElement>("[data-sign]"));
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(48, 1, 0.06, 490);
  const env = seafront(scene);
  const { doors, warm, lamp, glass } = cityModel(scene);
  // Soft pools of light inside the shop windows stay on through twilight.
  for (const [i, power] of [
    [0, 43],
    [1, 54],
    [3, 35],
  ]) {
    const { x, z } = entrances[i];
    const light = new T.PointLight(0xffa351, power, 7);
    light.position.set(x, 3.3, z - 1.38);
    scene.add(light);
  }
  const sun = new T.DirectionalLight(0xffe1ba, 2);
  sun.position.set(38, 41, 16);
  const ambient = new T.HemisphereLight(0xe0efff, 0xecc6a4, 1.6);
  const hall = new T.PointLight(0xffdfab, 78, 21, 1.7);
  hall.position.set(first.x + 2, 6.8, -57.8);
  const sill = new T.PointLight(0xffb362, 15, 9);
  sill.position.set(first.x, 2.4, -51.9);
  const fog = new T.FogExp2(0xe0efff, 0.005);
  scene.fog = fog;
  scene.add(sun, ambient, hall, sill);
  const loader = new T.TextureLoader();
  const textures = new Set<T.Texture>();
  let dead = false;
  function load(src: string, ready: (img: HTMLImageElement) => void) {
    const tex = loader.load(src, (t) => {
      if (!dead) ready(t.image as HTMLImageElement);
    });
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    textures.add(tex);
    return tex;
  }
  // Keep the pixels of each logo intact. Only transparent padding falls outside the decal.
  function logo(index: number, x: number, y: number, z: number, width: number) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    );
    mesh.position.set(x, y, z);
    mesh.visible = false;
    const bounds = [
      [389, 309, 795, 310],
      [36, 36, 1382, 526],
      [299, 154, 909, 557],
      [336, 149, 991, 642],
      [90, 127, 888, 737],
    ][index];
    mesh.material.map = load(entrances[index].src, (img) => {
      const [left, top, w, h] = bounds;
      const tex = mesh.material.map!;
      tex.repeat.set(w / img.width, h / img.height);
      tex.offset.set(left / img.width, 1 - (top + h) / img.height);
      mesh.scale.set(width, (width * h) / w, 1);
      mesh.visible = true;
    });
    scene.add(mesh);
    return mesh;
  }
  entrances.forEach(({ x, y, z, w }, i) => logo(i, x, y, z, w));
  const brand = logo(2, first.x + 4.95, 5.72, -64.6, 3.1);

  const gallery = new T.Group();
  scene.add(gallery);
  const frame = new T.BoxGeometry(1, 1, 1);
  const brass = new T.MeshStandardMaterial({ color: 0xe2a24f, metalness: 0.44, roughness: 0.33 });
  const reflection = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const panels = screens.map((src) => {
    const node = new T.Group();
    const face = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ toneMapped: false, fog: false }),
    );
    const reflected = new T.Mesh(face.geometry, reflection.clone());
    const casing = new T.Mesh(frame, brass);
    const edge = new T.Mesh(frame, warm);
    const foot = new T.Mesh(frame, warm);
    face.position.z = 0.092;
    edge.position.z = 0.052;
    foot.position.y = -0.13;
    reflected.rotation.x = Math.PI;
    node.add(casing, edge, face, foot, reflected);
    gallery.add(node);
    return { node, face, reflected, casing, edge, foot, src, ratio: 2, ready: false };
  });
  function prepare(i: number) {
    const p = panels[i];
    if (p.face.material.map) return;
    const tex = load(p.src, (img) => {
      p.ratio = img.width / img.height;
      p.ready = true;
      p.face.material.needsUpdate = true;
      p.reflected.material.needsUpdate = true;
    });
    p.face.material.map = tex;
    p.reflected.material.map = tex;
  }
  let w = 0,
    h = 0,
    aspect = 1,
    pan = state.pan,
    slide = state.slide,
    travel = 0,
    night = +state.night,
    prev = 0,
    elapsed = 0;
  let stillFrames = 0;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const resize = () => {
    stillFrames = 0;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, Math.sqrt(2400000 / w / h), aspect < 1 ? 1.65 : 1.45),
    );
    renderer.setSize(w, h, false);
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();
  const dayFog = new T.Color(0xd0e7fc),
    nightFog = new T.Color(0x192c64);
  const diffuse = new T.Color(0xffefcd),
    moonlight = new T.Color(0x7896ff);
  const skyLight = new T.Color(0xe0efff),
    skyNight = new T.Color(0x627dd0);
  const point = new T.Vector3();
  function controls() {
    const near = travel > 0.01 || state.inside;
    links.forEach((button, i) => {
      const { x, y, z, w: width } = entrances[i];
      point.set(x, y, z).project(camera);
      const dx = ((point.x + 1) * w) / 2,
        dy = ((1 - point.y) * h) / 2;
      const size = Math.max(
        46,
        Math.abs(((point.set(x + width * 0.55, y, z).project(camera).x + 1) * w) / 2 - dx) * 2,
      );
      const show = !near && point.z < 1 && dx > 0 && dx < w && dy > 0 && dy < h;
      // Adjacent sign targets must not overlap on compact screens.
      button.style.zIndex = i === 2 ? "1" : "";
      button.style.visibility = show ? "visible" : "hidden";
      if (!show) return;
      button.style.width = size + "px";
      button.style.height = Math.max(46, size * (i === 0 || i === 2 ? 0.97 : 0.62)) + "px";
      button.style.transform =
        "translate3d(" + (dx - size / 2) + "px," + dy + "px,0) translateY(-50%)";
    });
  }
  // Four physical waypoints keep the lens on the centreline until it is inside.
  function view() {
    const mobile = aspect < 0.8,
      tablet = aspect < 1.44;
    const p = smooth(pan),
      x = first.x;
    const fovScale = clamp(aspect, 0.4, 2.25);
    const baseHalfWidth = mobile ? 0.51 : tablet ? 0.685 : 0.8;
    const endHalfWidth = mobile ? 0.54 : tablet ? 0.63 : 0.76;
    const x0 = mobile ? -5.84 : tablet ? -2.15 : 0;
    const z0 = mobile ? -3.2 : 0;
    const from = v3(
      mix(x0, mobile ? 7.35 : 10.18, p),
      mix(mobile ? 6.35 : 6.7, 4.05, p),
      mix(z0, mobile ? -35.5 : -29, p),
    );
    const destination = v3(x, 3.03, -55.5);
    const dist = smooth(travel);
    // Keep the approach to the right of the curved orange storefront.
    const path = new T.CatmullRomCurve3(
      [
        from,
        v3(Math.max(x, mix(from.x, x, 0.84)), mix(from.y, 2.81, 0.88), -43.3),
        v3(x, 2.57, -51.9),
        destination,
      ],
      false,
      "catmullrom",
      0.25,
    );
    camera.position.copy(path.getPoint(dist));
    const wide = mix(baseHalfWidth, endHalfWidth, p);
    const towardDoor = smooth(dist * 2.95);
    const inside = smooth((dist - 0.69) / 0.31);
    const half = mix(
      mix(wide, clamp(aspect * 0.49, 0.55, 0.85), towardDoor),
      clamp(aspect * 0.46, 0.6, 1.02),
      inside,
    );
    camera.aspect = aspect;
    camera.fov = (2 * Math.atan(half / fovScale) * 180) / Math.PI;
    camera.rotation.order = "YXZ";
    camera.rotation.y = mix(
      mix(0, mobile ? -0.056 : -0.034, p),
      Math.atan2(camera.position.x - x, Math.max(2, camera.position.z + 52)),
      towardDoor * (1 - smooth((dist - 0.36) * 3.4)),
    );
    camera.rotation.x = 0;
    const horizon = mix(mix(mobile ? 0.594 : 0.584, mobile ? 0.634 : 0.646, p), 0.512, towardDoor);
    const vOffset = mix(horizon, mobile ? 0.446 : 0.484, inside);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = 2 * vOffset - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    doors.forEach(
      (d, i) => (d.position.x = x + (i ? 1 : -1) * (1.59 + 3.09 * smooth((travel - 0.17) / 0.37))),
    );
    gallery.visible = travel > 0.07;
    if (gallery.visible) {
      const width = mobile ? 7.12 : Math.min(7.18, 14 * half * 0.54);
      const brandWidth = mobile ? 2.42 : half * 2.67;
      brand.position.set(x + (mobile ? 1.82 : half * 4.32), mobile ? 6.1 : 4.55, -62.18);
      brand.scale.set(brandWidth, (brandWidth * 557) / 909, 1);
      const center = mobile ? 0 : -half * 2.03;
      const vertical = half / fovScale;
      panels.forEach((panel, i) => {
        const offset = T.MathUtils.euclideanModulo(i - slide + 4.5, 9) - 4.5;
        const d = Math.abs(offset);
        if (d < 2.6) prepare(i);
        panel.node.visible = d < 2.48 && offset > -1 && panel.ready;
        if (!panel.node.visible) return;
        const s = (1 - 0.53 * smooth(d) - 0.2 * smooth(d - 1)) * (offset < 0 ? 1 - smooth(d) : 1);
        const dw = width * s,
          dh = dw / panel.ratio;
        panel.node.position.set(
          x +
            center +
            Math.sign(offset) * width * (0.82 * Math.min(1, d) + 0.445 * Math.max(0, d - 1)),
          mobile ? 3.12 : 3.05,
          -62.45 - 0.83 * Math.min(2, d),
        );
        panel.node.rotation.y = mobile ? -0.034 : -0.155 + 0.065 * offset;
        panel.face.scale.set(dw, dh, 1);
        panel.reflected.scale.set(dw, dh, 1);
        panel.reflected.position.set(0, -2 * (panel.node.position.y - 0.55), 0.08);
        panel.casing.scale.set(dw + 0.1, dh + 0.12, 0.115);
        panel.edge.scale.set(dw + 0.044, dh + 0.05, 0.049);
        panel.foot.scale.set(dw, 0.055, 0.16);
        panel.foot.position.y = -dh / 2 - 0.12;
        if (!mobile && vertical < 0.42) panel.node.scale.setScalar(0.86);
        else panel.node.scale.setScalar(1);
      });
    }
    controls();
    root.dataset.travel = travel === 1 ? "inside" : travel === 0 ? "city" : "moving";
    root.style.setProperty("--intro-alpha", String((1 - smooth(pan * 2.7)) * (1 - towardDoor)));
  }
  let active = true,
    raf = 0,
    firstFrame = true;
  function draw(now: number) {
    if (dead) return;
    raf = requestAnimationFrame(draw);
    if (!active || document.hidden || state.paused || !w || !h) {
      prev = 0;
      return;
    }
    // Static gallery and reduced-motion scenes do not need a permanent GPU loop.
    const idle =
      (travel === 1 || motion.matches) &&
      travel === +state.inside &&
      slide === state.slide &&
      pan === state.pan &&
      Math.abs(night - +state.night) < 0.001 &&
      panels.every((p) => !p.face.material.map || p.ready);
    if (idle && ++stillFrames > 8 && now - prev < 400) return;
    if (!idle) stillFrames = 0;
    const dt = prev ? Math.min(0.18, (now - prev) / 1000) : 1 / 60;
    if (prev && dt < 1 / 65) return;
    prev = now;
    const ease = motion.matches ? 1 : 1 - Math.exp(-dt * 10);
    pan = mix(pan, state.pan, ease);
    if (Math.abs(pan - state.pan) < 0.0002) pan = state.pan;
    const delta = T.MathUtils.euclideanModulo(state.slide - slide + 4.5, 9) - 4.5;
    slide += delta * ease;
    if (Math.abs(delta) < 0.0007) slide = state.slide;
    if (state.inside) prepare(state.slide);
    travel = motion.matches
      ? +state.inside
      : clamp(travel + ((state.inside ? 1 : -1) * dt) / 2.4, 0, 1);
    if (!motion.matches) elapsed += dt;
    night = mix(night, +state.night, motion.matches ? 1 : 1 - Math.exp(-dt * 3));
    env.time.value = elapsed;
    env.night.value = night;
    sun.intensity = mix(2.28, 0.47, night);
    sun.color.copy(diffuse).lerp(moonlight, night);
    ambient.color.copy(skyLight).lerp(skyNight, night);
    ambient.intensity = mix(1.68, 0.85, night);
    fog.color.copy(dayFog).lerp(nightFog, night);
    lamp.color.setRGB(1, 0.74, 0.36).multiplyScalar(0.61 + night * 0.73);
    warm.color.setRGB(1, 0.75, 0.4).multiplyScalar(1 + night * 0.34);
    glass.opacity = 0.23 + night * 0.13;
    view();
    renderer.render(scene, camera);
    if (firstFrame) {
      firstFrame = false;
      onReady();
    }
  }
  const visibility = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
  });
  visibility.observe(canvas);
  raf = requestAnimationFrame(draw);
  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    visibility.disconnect();
    resizeObserver.disconnect();
    const materials = new Set<T.Material>([reflection]);
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.Points) {
        obj.geometry.dispose();
        materials.add(obj.material);
        if (obj instanceof T.InstancedMesh) obj.dispose();
      }
    });
    materials.forEach((m) => {
      if ("map" in m && m.map instanceof T.Texture) textures.add(m.map);
      m.dispose();
    });
    textures.forEach((t) => t.dispose());
    renderer.dispose();
  };
}
