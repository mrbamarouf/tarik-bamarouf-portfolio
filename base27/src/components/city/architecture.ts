import plans from "./streetMaps.json";
import * as T from "three";
import { textureLoader } from "./textureLoader";
import { boulder, edge, yachts } from "./waterfront";
import { metric, brushed, enamelPlate } from "./surfaces";
import { heritageDoor } from "./heritage";
import { radius, square, stops } from "./legacy-route";

export function palette(onTexture?: () => void, compactMaps = false, manager?: T.LoadingManager, houseMaps = false) {
  const loader = textureLoader(manager);
  function finish(base: string, strength: number, span = 2.4) {
    function layer(suffix: string) {
      const id = base + "-" + suffix;
      const packed = (plans.materials as Record<string, string>)[id];
      const t = loader.load(
        houseMaps ? "/walk/house/" + id + ".webp" : compactMaps ? (packed ?? "/walk/v3/finish/" + id + ".webp") : "/materials/" + id + ".jpg",
        onTexture,
      );
      // City metric() reads only occlusion and roughness from this map.
      // Both channels stay at 8 bits with the full original mip chain.
      if (compactMaps && !houseMaps && suffix==="arm") t.format = T.RGFormat;
      t.wrapS = t.wrapT = T.RepeatWrapping;
      // Keep the grazing-angle colour samples for fine grain and grout.
      // Normal and packed roughness/occlusion maps integrate over the pixel
      // footprint. Sampling all three at 12x saturates HiDPI fill bandwidth.
      t.anisotropy = suffix === "Diffuse" ? (base === "pavement_02" ? 12 : 8) : 2;
      if (suffix === "Diffuse") t.colorSpace = T.SRGBColorSpace;
      return t;
    }
    return metric(
      new T.MeshStandardMaterial({
        map: layer("Diffuse"),
        normalMap: layer("nor_gl"),
        roughnessMap: layer("arm"),
        normalScale: new T.Vector2(strength, strength),
      }),
      span,
      base === "pavement_02",
    );
  }
  const limestone = finish("stone_wall_03", 0.51, 3.3),
    wood = finish("wood_table_001", 0.72),
    marble = finish("marble_01", 0.27, 3.7),
    stucco = finish("plastered_wall_02", 0.39, 3.8),
    pavement = finish("pavement_02", 0.56, 3.8);
  marble.roughness = 0.48;
  const mirror = new T.MeshStandardMaterial({ metalness: 0.71, roughness: 0.11 });
  const warm = new T.MeshBasicMaterial({ color: 0xffd99c });
  const lamp = new T.MeshBasicMaterial({ color: 0xffba68 });
  const enamel = new T.MeshBasicMaterial({ color: 0xfff1d5 });
  const plaster = new T.MeshStandardMaterial({ roughness: 0.78 });
  const metal = brushed(new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.52 }));

  const glass = new T.MeshStandardMaterial({
    transparent: true,
    opacity: 0.34,
    roughness: 0.087,
    metalness: 0.56,
    depthWrite: false,
  });
  const canvas =
    typeof document === "undefined"
      ? new OffscreenCanvas(512, 512)
      : document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx || !("createRadialGradient" in ctx)) throw Error("Missing 2D canvas");
  const n = 512;
  const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, "#ffce76");
  g.addColorStop(0.23, "#ffad4e70");
  g.addColorStop(1, "#ffb94700");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);

  const aura = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });

  const contact = new T.MeshBasicMaterial({
    map: aura.map,
    transparent: true,
    depthWrite: false,
    color: 0x0b0703,
    opacity: 0.93,
  });
  const signage = enamelPlate();
  const splash = new T.MeshBasicMaterial({
    map: aura.map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
    opacity: 0,
  });
  const panes = new T.MeshBasicMaterial({ toneMapped: false, fog: false });
  return {
    signage,
    splash,
    panes,
    limestone,
    wood,
    marble,
    stucco,
    pavement,
    mirror,
    warm,
    lamp,
    enamel,
    plaster,
    metal,
    glass,
    aura,
    contact,
  };
}
export type Palette = ReturnType<typeof palette>;
export function kit(scene: T.Group, m: Palette) {
  const { lamp, warm, plaster, metal, limestone, wood, aura, contact } = m;
  let seed = 73626;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const steel = 0x364249,
    stone = 0xf2dec3,
    gilt = 0xcb873e;
  const boxGeo = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 9, 7),
    cylinder = new T.CylinderGeometry(1, 1, 1, 22);
  const o = new T.Object3D();
  type Batch = { mat: T.Material; geo: T.BufferGeometry; items: [T.Matrix4, T.Color][] };
  const batches = new Map<string, Batch>();
  function put(
    geo: T.BufferGeometry,
    mat: T.Material,
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const key = geo.id + ":" + mat.uuid;
    if (!batches.has(key)) batches.set(key, { geo, mat, items: [] });
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    o.scale.set(w, h, d);
    o.updateMatrix();
    batches.get(key)!.items.push([o.matrix.clone(), new T.Color(col)]);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col = stone,
    mat: T.Material = plaster,
    ry = 0,
    rz = 0,
  ) {
    put(boxGeo, mat, col, x, y, z, w, h, d, 0, ry, rz);
  }
  function beam(a: number[], b: number[], r = 0.03, c = 0xffffff, m: T.Material = warm) {
    const v = new T.Vector3().fromArray(a),
      delta = new T.Vector3().fromArray(b).sub(v);
    const rot = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize()),
    );
    v.addScaledVector(delta, 0.5);
    put(boxGeo, m, c, v.x, v.y, v.z, r, delta.length(), r, rot.x, rot.y, rot.z);
  }

  const plane = new T.PlaneGeometry();
  function glow(x: number, y: number, z: number, w: number, h: number) {
    put(plane, aura, 0xffffff, x, y, z, w, h, 1);
  }
  function ring(x: number, y: number, z: number, r: number, flat = false) {
    const mesh: T.Mesh<T.TorusGeometry, T.Material> = new T.Mesh(
      new T.TorusGeometry(r, 0.037, 6, 80),
      warm,
    );
    mesh.position.set(x, y, z);
    if (flat) mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    return mesh;
  }

  // Each arching frond has a midrib and a tapered comb of individually cut leaflets.
  // Spatial batches let the shadow and reflection cameras reject whole
  // groves without dropping individual fronds from a visible tree.
  type Patch = { blades: Float32Array; hues: Uint8Array; used: number };
  const patches = new Map<number, Patch>();
  const foliage = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  foliage.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float transmission=pow(1.-abs(dot(normalize(vViewPosition), normalize(vNormal))),2.);
      outgoingLight+=diffuseColor.rgb*vec3(.16,.24,.09)*(.4+transmission);
      #include <opaque_fragment>
    `,
    );
  };
  function leaf(a: number[], b: number[], c: number[], color: T.Color) {
    const key = Math.floor(a[2] / 28);
    let patch = patches.get(key);
    // Pack directly into the same vertex formats used by the GPU. Avoid
    // growing millions of boxed numbers and then converting each colour
    // three times during the first scroll.
    if (!patch) {
      patch = { blades: new Float32Array(9 * 1024), hues: new Uint8Array(9 * 1024), used: 0 };
      patches.set(key, patch);
    } else if (patch.used === patch.blades.length) {
      const blades = new Float32Array(patch.used * 2);
      const hues = new Uint8Array(patch.used * 2);
      blades.set(patch.blades);
      hues.set(patch.hues);
      patch.blades = blades;
      patch.hues = hues;
    }
    const { blades, hues, used } = patch;
    blades.set(a, used);
    blades.set(b, used + 3);
    blades.set(c, used + 6);
    const r = Math.min(255, Math.round(color.r * 255));
    const g = Math.min(255, Math.round(color.g * 255));
    const blue = Math.min(255, Math.round(color.b * 255));
    for (let i = used; i < used + 9; i += 3) {
      hues[i] = r;
      hues[i + 1] = g;
      hues[i + 2] = blue;
    }
    patch.used += 9;
  }

  function shadow(x: number, z: number, w: number, d: number, y = 0.021) {
    put(plane, contact, 0xffffff, x, y, z, w, d, 1, -Math.PI / 2);
  }
  // Tufts of arching strap leaves grow from irregular clumps. Younger central
  // leaves stay upright while longer, older ones droop over the rim.
  function shrub(x: number, z: number, y: number, r: number, phase: number) {
    const offset = Math.sin(x * 7.91 + z * 11.9 + phase * 2.2);
    for (let j = 0; j < 24; j++) {
      const a = j * 2.4 + phase + offset,
        u = Math.sin(a),
        v = Math.cos(a);
      const age = Math.sqrt((j + 1) / 24);
      const span = r * age * (0.54 + 0.32 * Math.sin(j * 17 + offset) ** 2);
      const rise = r * (1.42 - 0.65 * age) * (0.8 + 0.48 * Math.sin(a * 3.38) ** 2);
      const tipHeight = rise * (1.04 - 0.61 * age ** 3);
      const half = r * (0.024 + 0.019 * Math.cos(phase + j) ** 2);
      const stem = [x + u * span * 0.14, y, z + v * span * 0.14];
      const edge = (side: number) => [
        x + span * u * 0.53 + half * v * side,
        y + rise * 0.72 + half * side,
        z + span * v * 0.53 - half * u * side,
      ];
      const tip = [x + span * u + r * 0.12, y + tipHeight, z + span * v];
      const col = new T.Color([0x29422f, 0x566a35, 0x374c23, 0x708045, 0x757a42][j % 5]);
      const l = edge(-1),
        b = edge(1);
      leaf(stem, l, b, col);
      leaf(l, b, tip, col.multiplyScalar(1.42));
    }
  }
  // A tapered, leaning stem with staggered cut leaf bases. Mesh and material
  // are shared by all palms in a district, including the fibrous crown flare.
  function palmStem() {
    const segments = 16,
      rows = 58;
    const bark = new T.CylinderGeometry(1, 1, 1, segments, rows, true);
    const pos = bark.getAttribute("position"),
      uv = bark.getAttribute("uv");
    const colors = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const row = Math.floor(i / (segments + 1)),
        j = (i % (segments + 1)) % segments;
      const t = 1 - row / rows;
      const rough = Math.sin(j * 396.25 + row * 34.65);
      const lip = (row + j) % 2;
      const crown = T.MathUtils.smoothstep(t, 0.76, 0.975);
      const radius =
        0.028 +
        0.015 * (1 - t) ** 8 +
        0.012 * crown +
        (0.0036 + 0.002 * crown) * lip +
        rough * 0.0018;
      const a = (j / segments) * Math.PI * 2 + t * 0.94 + 0.067 * rough;
      const py = t + Math.sin(j * 18.451 + row * 31.4) * 0.004;
      pos.setXYZ(
        i,
        radius * Math.sin(a) + 0.043 * t + 0.017 * Math.sin(t * Math.PI),
        py,
        radius * Math.cos(a),
      );
      uv.setXY(i, uv.getX(i), py * 3.7);
      const shade = (0.65 + 0.29 * lip + 0.15 * rough) * (1 - 0.36 * crown);
      colors.set([shade, shade * 0.83, shade * 0.69], 3 * i);
    }
    bark.setAttribute("color", new T.BufferAttribute(colors, 3));
    const faceted = bark.toNonIndexed();
    faceted.computeVertexNormals();
    bark.dispose();
    const fiber = new T.MeshStandardMaterial({
      map: m.limestone.map,
      normalMap: m.limestone.normalMap,
      normalScale: new T.Vector2(0.64, 0.64),
      roughness: 0.96,
      vertexColors: true,
    });
    return { faceted, fiber };
  }
  let stem: ReturnType<typeof palmStem> | undefined;
  function palm(x: number, z: number, h: number) {
    shadow(x - h * 0.3, z, h * 1.27, h * 0.57);
    shadow(x, z, h * 0.96, h * 0.9);
    stem ??= palmStem();
    const yaw = rand() * Math.PI * 2;
    put(stem.faceted, stem.fiber, 0xbeb3aa, x, 0, z, h, h, h, 0, yaw);
    const cx = x + h * 0.043 * Math.cos(yaw),
      cz = z - h * 0.043 * Math.sin(yaw);
    for (let i = 0; i < 47; i++) {
      const a = i * 2.4 + yaw,
        u = Math.sin(a),
        v = Math.cos(a);
      const y = h * (0.88 + (0.122 * i) / 47);
      const knot = (radius: number, rise: number, side = 0) => [
        cx + h * (u * radius + v * side),
        y + h * rise,
        cz + h * (v * radius - u * side),
      ];
      const left = knot(0.046, 0.014, -0.014),
        right = knot(0.046, 0.014, 0.014);
      const col = new T.Color([0x674228, 0x975d38, 0x5a422f][i % 3]);
      leaf(knot(0.03, -0.026), left, right, col);
      leaf(
        left,
        knot(0.051 + rand() * 0.014, 0.026 + rand() * 0.013),
        right,
        col.multiplyScalar(0.69),
      );
    }
    // Older, low fronds bend back down. New leaves fan upward from a tighter
    // core. The rib tapers and each leaflet twists away from its neighbour.
    for (let i = 0; i < 26; i++) {
      const age = (i + 0.5) / 26;
      const a = i * 2.39996 + rand() * 0.27 + yaw;
      const dx = Math.sin(a),
        dz = Math.cos(a);
      const span = h * (0.26 + 0.25 * Math.sin(age * Math.PI) + 0.055 * rand());
      const rise = h * (0.71 - 0.56 * age + 0.1 * rand());
      const drop = h * (0.41 + 0.1 * rand());
      const drift = (rand() - 0.5) * h * 0.13;
      const pos = (t: number, across = 0, fall = 0) => {
        const d = span * t;
        const k = across + drift * t * t;
        return [
          cx + dx * d + dz * k,
          h * (1.012 - age * 0.05) + rise * t - drop * t * t - fall,
          cz + dz * d - dx * k,
        ];
      };
      const col = new T.Color([0x344a30, 0x617346, 0x415832, 0x738045, 0x3d563b][i % 5]);
      if (age > 0.88) col.lerp(new T.Color(0x877039), 0.53);
      // The rachis is a tapered ribbon integral to the leaf mesh. Using
      // one strip also avoids hundreds of tiny overlapping boxes per palm.
      const spine = (t: number, side: number) =>
        pos(t, side * h * (0.0048 - 0.0042 * t), side * h * 0.0011);
      for (let j = 0; j < 7; j++) {
        const a = j / 7,
          b = (j + 1) / 7;
        const v = new T.Color(j < 2 ? 0x786338 : 0x57632e);
        leaf(spine(a, -1), spine(a, 1), spine(b, -1), v);
        leaf(spine(b, -1), spine(a, 1), spine(b, 1), v);
      }
      for (let j = 0; j < 32; j++) {
        for (const side of [-1, 1]) {
          const t = 0.061 + j * 0.028 + rand() * 0.012;
          const len = h * (0.053 + 0.048 * rand()) * Math.pow(Math.sin(t * Math.PI), 0.54);
          const lean = 0.065 + rand() * 0.089;
          const fall = 0.44 + rand() * 0.67;
          const tip = pos(t + lean, len * side, len * fall);
          const mid = pos(t + lean * 0.55, len * side * 0.61, len * (fall * 0.36 + rand() * 0.08));
          const edge = pos(
            t + lean * 0.55 + 0.022 + rand() * 0.011,
            len * side * 0.61,
            len * (fall * 0.36 + 0.074),
          );
          const hue = col.clone().multiplyScalar((0.54 + rand() * 0.7) * (0.61 + 0.55 * t));
          const root = pos(t);
          leaf(root, mid, edge, hue);
          leaf(edge, mid, tip, hue.multiplyScalar(1.28));
        }
      }
    }
    put(cylinder, metal, 0x4f483f, x, 0.041, z, h * 0.221, 0.08, h * 0.221);
    put(cylinder, m.marble, 0xae9e87, x, 0.197, z, h * 0.235, 0.257, h * 0.235);
    put(cylinder, m.marble, 0xe5d7bb, x, 0.36, z, h * 0.24, 0.067, h * 0.24);
    put(cylinder, metal, 0x75614f, x, 0.311, z, h * 0.236, 0.026, h * 0.236);
    put(cylinder, m.limestone, 0x423127, x, 0.38, z, h * 0.218, 0.058, h * 0.218);
    shadow(x, z, h * 0.52, h * 0.52, 0.412);
    for (let k = 0; k < 32; k++) {
      const a = k * 2.39996 + yaw,
        r = h * (0.045 + 0.134 * Math.sqrt((k + 0.5) / 32));
      const u = x + Math.sin(a) * r,
        v = z + Math.cos(a) * r;
      const extent = h * (0.052 + rand() * 0.037) * (1.24 - (0.57 * k) / 32);
      shrub(u, v, 0.399, extent, k * 1.75);
    }
  }
  // Historic limestone houses and projecting timber lattice windows
  function house(x: number, z: number, w: number, h: number) {
    const close = z > -60;
    const patina = x < -20 ? 0xffebd1 : 0xffefdd;
    box(x, h / 2, z - 4, w, h, 8, patina, m.stucco);
    for (let i = 0; i < h - 0.7; i += 3.65) {
      box(x, i + 0.12, z - 4, w + 0.08, 0.17, 8.08, 0xe8caa9, limestone);
      box(x, i + 0.244, z - 4, w + 0.11, 0.058, 8.11, patina, m.stucco);
    }
    if (close) {
      for (let i = 0; i < Math.floor(h / 0.49); i++) {
        const length = i % 2 ? 0.58 : 0.84;
        box(
          x + w / 2 - length / 2,
          i * 0.49 + 0.245,
          z - length / 2,
          length + 0.047,
          0.472,
          length + 0.047,
          patina,
          limestone,
        );
      }
    }
    box(x, h - 0.32, z - 4, w + 0.35, 0.29, 8.3);
    for (let i = 0; i < w; i++)
      box(x - w / 2 + i + 0.42, h + 0.25, z - 0.21, 0.6, 0.62, 0.42, stone, limestone);
    for (let y = 2; y < h - 1.15; y += 3.65) {
      const wood = rand() < 0.38 ? 0x83ffe7 : 0xffd8a2;
      if (z > -60 || x < -70)
        for (let n = 0; n < 2; n++) {
          const q = x + w / 2 + 0.42,
            u = z - 1.81 - n * 3.47;
          box(q, y, u, 1.24, 2.9, 2.27, wood, m.wood);
          box(q + 0.65, y, u, 0.11, 1.83, 2.01, 0xffffff, lamp);
          for (let k = -5; k <= 5; k++) {
            box(q + 0.73, y, u + k * 0.19, 0.12, 1.96, 0.083, wood, m.wood);
            box(q + 0.73, y + k * 0.18, u, 0.12, 0.063, 2.06, wood, m.wood);
          }
          if (close) {
            for (let k = -2; k <= 2; k++)
              box(q + 0.861, y - 1.234, u + k * 0.365, 0.072, 0.235, 0.269, wood, m.wood);
            for (const d of [-1, 1]) {
              box(q + 0.76, y, u + d * 1.055, 0.179, 2.93, 0.135, wood, m.wood);

              beam(
                [q - 0.26, y - 2.09, u + d * 0.82],
                [q + 0.73, y - 1.42, u + d * 0.82],
                0.143,
                wood,
                m.wood,
              );
            }
          }
          for (const offset of [-1.41, -1.04, 1.04, 1.46])
            box(q, y + offset, u, 1.81, 0.107, 2.62, wood, m.wood);
        }
      // Rear screens are visible from the far side of the square.
      if (x < -70) {
        for (const u of [x - 2.15, x + 1.81]) {
          box(u, y, z - 8.31, 2.09, 2.85, 0.87, wood, m.wood);
          box(u, y, z - 8.76, 1.87, 1.94, 0.1, 0xffffff, lamp);
          for (let k = -4; k <= 4; k++) {
            box(u + k * 0.216, y, z - 8.86, 0.114, 2, 0.18, wood, m.wood);
            box(u, y + k * 0.23, z - 8.86, 1.99, 0.107, 0.18, wood, m.wood);
          }
          for (const d of [-1.38, 1.42]) box(u, y + d, z - 8.42, 2.46, 0.19, 1.28, wood, m.wood);
        }
      }
      for (let u = x - w / 2 + 1.44; u < x + w / 2 - 0.9; u += 2.93) {
        if (y === 2 && (close || x < -70) && u === x - w / 2 + 1.44) {
          heritageDoor({ box, beam, put, cylinder, shadow }, m, u, z, 1, x > -20);
          continue;
        }
        box(u, y, z + 0.41, 2.2, 2.91, 1.17, wood, m.wood);
        if (close || (x < -70 && y < 6)) {
          const railZ = z + 1.26;
          for (const k of [-1, 0, 1]) {
            const center = u + k * 0.678;
            box(center, y + 0.054, z + 1.157, 0.572, 1.39, 0.081, 0x3c2720, m.mirror);
            for (let j = 0; j < 6; j++) {
              const node = (l: number) => [
                center + 0.295 * Math.cos((l * Math.PI) / 6),
                y + 0.635 + 0.295 * Math.sin((l * Math.PI) / 6),
                railZ,
              ];
              beam(node(j), node(j + 1), 0.076, wood, m.wood);
            }
            for (const d of [-1, 1]) {
              box(center + 0.298 * d, y - 0.049, railZ, 0.074, 1.47, 0.097, wood, m.wood);
              box(center + 0.298 * d, y + 0.581, railZ, 0.119, 0.124, 0.152, wood, m.wood);
              box(center, y + 1.11, railZ, 0.47, 0.034, 0.068, wood, m.wood, 0, d * 0.424);
            }
            box(center, y - 1.089, z + 1.127, 0.621, 0.484, 0.124, wood, m.wood);
            box(center, y - 1.089, z + 1.2, 0.499, 0.337, 0.045, 0xb77d4e, m.wood);
            beam([center, y - 2, z + 0.13], [center, y - 1.43, z + 1.18], 0.149, wood, m.wood);
          }
          for (let j = -7; j <= 7; j++)
            box(u + j * 0.139, y - 0.456, railZ + 0.069, 0.058, 0.532, 0.062, wood, m.wood);
          for (const off of [-0.767, -0.187, 0.984, 1.251, 1.438])
            box(u, y + off, railZ, 2.21, 0.084, 0.261, wood, m.wood);
          box(u, y + 1.522, z + 0.717, 2.62, 0.089, 1.812, wood, m.wood);
          box(u, y - 1.4, z + 0.699, 2.456, 0.139, 1.603, wood, m.wood);
          continue;
        }
        box(u, y + 0.26, z + 1.02, 1.96, 1.95, 0.1, 0xffffff, lamp);
        for (let j = -5; j <= 5; j++)
          box(u + j * 0.18, y + 0.22, z + 1.08, 0.086, 2.07, 0.12, wood, m.wood);
        for (let j = 0; j < 12; j++)
          box(u, y - 0.7 + j * 0.164, z + 1.09, 2.13, 0.067, 0.1, wood, m.wood);
        for (const j of [-1.38, -0.78, 1.29, 1.48])
          box(u, y + j, z + 0.47, 2.44, 0.12, 1.57, wood, m.wood);
        for (const j of [-0.8, 0, 0.8])
          box(u + j, y - 1.68, z + 0.41, 0.14, 0.88, 0.2, wood, m.wood, 0, 0.04);
        box(u, y - 1.08, z + 1.03, 1.8, 0.37, 0.14, 0x986237);
      }
    }
  }

  function finish() {
    for (const { blades, hues, used } of patches.values()) {
      const leaves = new T.BufferGeometry();
      leaves.setAttribute("position", new T.BufferAttribute(blades.slice(0, used), 3));
      leaves.setAttribute("color", new T.BufferAttribute(hues.slice(0, used), 3, true));
      leaves.computeVertexNormals();
      const crown = new T.Mesh(leaves, foliage);
      crown.castShadow = true;
      scene.add(crown);
    }
    for (const { items, mat, geo } of batches.values()) {
      // Preserve every matrix, mesh and material, but avoid submitting an
      // entire district's instances to the main, shadow and reflection cameras.
      // Opaque dense batches can be split without changing alpha sort order.
      const groups = new Map<string, typeof items>();
      if ("curtain" in m && items.length >= 256 && !mat.transparent) {
        for (const item of items) {
          const e = item[0].elements;
          const key = Math.floor(e[12] / 32) + ":" + Math.floor(e[14] / 32);
          let list = groups.get(key);
          if (!list) groups.set(key, (list = []));
          list.push(item);
        }
      } else groups.set("all", items);
      for (const group of groups.values()) {
        const mesh = new T.InstancedMesh(geo, mat, group.length);
        group.forEach(([matrix, color], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color);
        });
        mesh.castShadow = mat instanceof T.MeshStandardMaterial && !mat.transparent && geo !== plane;
        mesh.receiveShadow = mesh.castShadow || mat instanceof T.MeshLambertMaterial;
        if ("curtain" in m && (geo === cylinder || mat === aura)) mesh.layers.set(1);
        mesh.computeBoundingSphere();
        scene.add(mesh);
      }
    }
  }
  function bench(x: number, z: number) {
    shadow(x, z, 4.6, 1.98);
    for (const side of [-1, 1]) box(x + side * 0.92, 0.24, z, 0.13, 0.48, 0.74, steel, metal);
    for (let j = 0; j < 6; j++)
      box(x, 0.49, z - 0.31 + j * 0.123, 2.45, 0.076, 0.109, 0xc78149, wood);
  }
  return {
    shrub,
    beam,
    box,
    put,
    ring,
    glow,
    shadow,
    bench,
    palm,
    house,
    finish,
    cylinder,
    sphere,
    gilt,
  };
}
export function cityModel(scene: T.Group, m: Palette) {
  const tools = kit(scene, m);
  const { beam, box, put, glow, bench, palm, house, finish, shadow, cylinder, sphere } = tools;
  const { marble, metal, plaster, pavement, mirror, lamp, warm, wood } = m;
  let seed = 73626;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const steel = 0x364249,
    stone = 0xf2dec3;
  house(-23.57, -24.3, 7.9, 14.7);
  house(-23, -15, 8.2, 12.5);
  house(-19.65, -15.6, 6.91, 12.3);
  house(-16.86, -13.44, 4.14, 5.38);
  house(-24.68, -27, 11, 17.9);

  // Curved quay, inlaid rails, planted terraces, eaves and the skyline.
  const reef = boulder(4),
    distant = boulder(2);
  const rockMaterial = m.limestone.clone();
  rockMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
      #include <roughnessmap_fragment>
      float h=cameraPosition.y-(vec4(vViewPosition,0.)*viewMatrix).y;
      float wet=1.-smoothstep(-.59,-.29,h);
      diffuseColor.rgb*=1.-.36*wet;
      roughnessFactor*=1.-.57*wet;
    `,
    );
  };
  for (let j = 0; j < 71; j++) {
    const z = 5 - j * 2,
      r = edge(z);
    box(r - 43, -0.55, z, 86, 1, 2, stone);
    for (let k = 0; k < 12; k++) box(r - 3 - k * 6, -0.052, z, 6, 0.1, 2, 0xfff3e2, pavement);

    const a = [r, 0.02, z],
      b = [edge(z - 2), 0.02, z - 2];
    for (const h of [0, 0.43, 0.92])
      beam([a[0], h, z], [b[0], h, z - 2], h ? 0.055 : 0.25, h ? steel : stone, h ? metal : marble);
    shadow(r - 0.09, z, 0.79, 0.67);
    box(r, 0.49, z, 0.091, 1, 0.091, steel, metal);
    if (j % 2 === 0) {
      box(r - 0.38, 0.32, z, 0.26, 0.71, 0.26, steel);
      box(r - 0.38, 0.69, z, 0.23, 0.15, 0.23, 0xffffff, warm);
      glow(r - 0.38, 0.71, z + 0.18, 1.15, 1.13);
    }
    for (let k = 0; k < 5; k++)
      put(
        j < 30 ? reef : distant,
        rockMaterial,
        [0x75675f, 0x4a4d52, 0x9b795e][k % 3],
        r + 0.29 + rand() * 1.36,
        -0.56,
        z - rand() * 2,
        0.48 + rand() * 0.64,
        0.37 + rand() * 0.35,
        0.53 + rand() * 0.45,
        rand(),
        rand(),
      );
  }
  for (const [px, pz, h] of [
    [-9.91, -11.19, 12.5],
    [-16.4, -14.6, 10.2],

    [-5.83, -24.1, 4.57],

    [1.89, -43.9, 6.44],

    [12.7, -56.1, 5.6],

    [23.4, -70, 5.34],
  ])
    palm(px, pz, h);
  for (let z = -34; z > -102; z -= 10) {
    palm(edge(z) - 1.43, z, 3.45 + rand() * 1.79);
    bench(edge(z + 3.4) - 2.27, z + 3.4);
  }
  // Waterfront tree beds and stone inlays along the walking line.
  for (let j = 0; j < 16; j++) {
    const z = -12 - j * 4.9;
    const x = edge(z) - 2.66;
    const x2 = edge(z - 4.9) - 2.66;
    for (const d of [0, 0.15])
      beam([x - d, 0.006, z], [x2 - d, 0.006, z - 4.9], 0.032, d ? 0xb28a5c : 0xf8e6ce, metal);
    if (j % 2 === 1) {
      shadow(x - 1.24, z, 3.72, 3.65);
      box(x - 1.24, 0.39, z, 1.17, 0.79, 1.17, 0xffefd5, marble);
      box(x - 1.24, 0.71, z, 1.2, 0.055, 1.2, 0xffffff, lamp);
      for (let k = 0; k < 50; k++) {
        const a = rand() * 6.283,
          r = 0.64 * Math.sqrt(rand());
        const u = x - 1.24 + r * Math.cos(a),
          v = z + r * Math.sin(a),
          y = 1.33 - 0.54 * r + rand() * 0.17;
        const phi = rand() * 6.28;
        tools.shrub(u, v, 0.765, y - 0.73, phi + rand());
        if (k % 4 === 0) {
          for (let n = 0; n < 5; n++)
            put(
              sphere,
              plaster,
              k % 8 ? 0xe75456 : 0xffd8c1,
              u + 0.05 * Math.cos(1.256 * n),
              y - 0.068,
              v + 0.05 * Math.sin(1.256 * n),
              0.052,
              0.033,
              0.043,
              n,
              phi,
            );
        }
      }
    }
  }
  // Keep every path from the camera to a threshold clear, even as the plaza grows.
  for (let i = 0; i < 13; i++) {
    const x = square.x + Math.sin(i * 0.48) * (radius - 4);
    const z = square.z + Math.cos(i * 0.48) * (radius - 4);
    if (i >= 2 && i <= 4) continue;
    if (stops.some((stop) => stop.segment === "court" && Math.hypot(x - stop.x, z - stop.z) < 9.2))
      continue;
    bench(x, z);
    box(x + 2, 2.3, z, 0.1, 4.6, 0.1, steel, metal);
    put(sphere, lamp, 0xfffffa, x + 2, 4.54, z, 0.21, 0.39, 0.21);
    glow(x + 2, 4.54, z + 0.22, 2, 2);
  }
  for (let i = 0; i < 10; i++) {
    const angle = 2.28 + i * 0.48;
    const x = square.x + Math.sin(angle) * (radius - 1),
      z = square.z + Math.cos(angle) * (radius - 1);
    if (stops.some((stop) => stop.segment === "court" && Math.hypot(x - stop.x, z - stop.z) < 5.2))
      continue;
    palm(x, z, 5.36 + rand() * 1.8);
  }

  // Lit pavements and glazed shopfronts share the same world coordinates.
  // Blend the light pools into the stone without introducing a light per window.
  const pool = new T.MeshBasicMaterial({
    map: m.aura.map,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.4,
  });
  const quad = new T.PlaneGeometry();
  for (let j = 0; j < 33; j++) {
    const z = 5 - j * 4,
      x = edge(z) - 0.38;
    put(quad, m.splash, 0xffc475, x - 0.39, 0.033, z, 3.97, 3.69, 1, -Math.PI / 2);
    put(quad, m.splash, 0xffd6a2, x, 0.76, z + 0.19, 1.52, 1.55, 1);
  }
  for (const door of stops) {
    const bed = door.local(0, 0.02, 0.68);
    put(quad, m.contact, 0xffffff, bed.x, bed.y, bed.z, 21, 5.81, 1, -Math.PI / 2, 0, door.yaw);
    const wash = door.local(0, 0.037, 2.72);
    put(quad, m.splash, 0xffb76b, wash.x, wash.y, wash.z, 16, 9.2, 1, -Math.PI / 2, 0, door.yaw);
    const pt = door.local(0, 0.038, 2.04);
    put(quad, pool, 0xffb067, pt.x, pt.y, pt.z, 11, 6.7, 1, -Math.PI / 2, 0, door.yaw);
    for (const sign of [-1, 1]) {
      const foot = door.local(sign * 4.93, 0.036, 1.95);
      shadow(foot.x, foot.z, 2.6, 2.18);
      const up = door.local(sign * 4.99, 1.44, 1.15);
      put(quad, m.splash, 0xffaf5e, up.x, up.y, up.z, 3.24, 6.47, 1, 0, door.yaw);
    }
  }
  // A skyline set behind the spray, with lit strips along the waterline.
  for (let i = 0; i < 20; i++) {
    const x = 48 + i * 1.9,
      h = 5 + rand() * 8,
      z = -135 - rand() * 7;
    box(x, h * 0.5, z, 1.68, h, 2, 0x8296a6, mirror);
    for (let j = 0; j < h - 0.5; j += 0.75) {
      const c = rand();
      for (let l = -1; l <= 1; l++)
        box(
          x + l * 0.52,
          j,
          z + 1.054,
          0.368,
          0.18,
          0.076,
          c < 0.45 ? 0xffd7b2 : 0xfff9f0,
          ((l + 2) * c) % 1 > 0.41 ? m.panes : metal,
        );
    }
  }
  for (let i = 0; i < 110; i++) {
    const u = -115 + i * 2.29;
    const h = 2 + rand() ** 3 * (u < 15 ? 18 : 6);
    const z = -175 - rand() * 28;
    box(u, h / 2, z, 2.42, h, 3, rand() > 0.5 ? 0xdcd2bf : 0x7991a4);
    if (i % 5 === 0) box(u, h + 0.62, z, 0.085, 2, 0.085, steel);
    for (let j = 1; j < h; j += 0.77)
      box(u, j, z + 1.52, 1.91, 0.225, 0.08, 0xffffff, rand() < 0.38 ? m.panes : mirror);
  }
  for (let j = 0; j < 24; j++) {
    const z = -48 - j * 3.3;
    const x = 55 + j * 1.81 + rand() * 1.6;
    const h = 2.31 + rand() * 3.2;
    box(x, 0, z, 6, 1, 4.1, stone, marble);
    box(x, h / 2, z, 4.78, h, 3.51, 0xfff5ef, marble);
    box(x, h, z, 5.01, 0.22, 3.81);
    for (const k of [-1, 0, 1]) {
      box(x + k * 1.42, h * 0.58, z + 1.79, 0.65, 1.66, 0.14, steel, mirror);
      box(x - 2.41, h * 0.58, z + k * 1.17, 0.12, 1.61, 0.56, steel, mirror);
      box(x - 2.52, h * 0.58, z + k * 1.17, 0.042, 1.24, 0.42, 0xffffff, lamp);
    }
    if (j % 3 === 1) palm(x - 3.6, z, 3.95);
  }
  yachts(tools, m);
  const rows = Math.ceil((2 * radius + 79) / 10);
  for (let j = 0; j < Math.ceil((130 + 2 * radius) / 10) + 5; j++) {
    const x = 43 - j * 10;
    for (let k = 0; k < rows; k++)
      if (x < -22 || k * 10 > radius - 10)
        box(x, -0.06, -105 + radius - k * 10, 10, 0.1, 10, 0xfff1de, pavement);
  }
  // Arcades and plaza paving use the same centerline as the camera.
  for (let j = 0; j < 4; j++) {
    const r = radius - 6.8 - j * 0.28;
    for (let k = 0; k < 96; k++) {
      const node = (i: number) => [
        square.x + r * Math.sin((i * Math.PI) / 48),
        0.001,
        square.z + r * Math.cos((i * Math.PI) / 48),
      ];
      beam(
        node(k),
        node(k + 1),
        j % 2 ? 0.07 : 0.022,
        j === 2 ? 0xffffff : 0x9e6d46,
        j === 2 ? warm : metal,
      );
    }
  }
  for (let j = 0; j < 7; j++) {
    const x = 25 - j * 15.5;
    for (const s of [-1, 1]) {
      const z = square.z + s * 10;
      for (const offset of [4.1, 4.39, 8.19])
        box(
          x,
          0.003,
          square.z + s * offset,
          15.5,
          0.02,
          0.085,
          offset === 8.19 ? 0xffffff : 0x634a3d,
          offset === 8.19 ? warm : metal,
        );
      for (let t = -2; t <= 2; t++) {
        box(x + t * 3.09, 0.008, square.z + s * 6.3, 0.087, 0.022, 3.67, 0x695e53, metal);
      }
      palm(x + 6, z, 4.49 + Math.sin(j * 1.63 + s) * 0.6);
      bench(x - 4, z);
      // Fill the gaps between staggered buildings with set-back colonnades.
      if ((j % 2 === 0) === s > 0) {
        const rear = square.z + s * 18;
        box(x, 3.74, rear, 18.85, 7.52, 1.44, 0xe3c8a6, m.limestone);
        box(x, 7.61, rear - s * 1.35, 19.05, 0.48, 4.42, stone, marble);
        box(x, 7.38, rear - s * 3.56, 19, 0.064, 0.12, 0xffffff, warm);
        for (let c = -3; c <= 3; c++) {
          const u = x + c * 2.59;
          if (c % 3 === 0) {
            box(u, 2.15, rear - s * 0.82, 2.42, 4.33, 0.18, 0xf2d7b3, m.stucco);
            heritageDoor(tools, m, u, rear - s * 0.906, -s, j % 3 === 1);
          } else box(u, 3.42, rear - s * 0.78, 2.31, 5.81, 0.16, 0x354554, mirror);
          box(u, 5.66, rear - s * 0.905, 2.18, 1.04, 0.12, 0xfcbc78, lamp);
          for (let l = -4; l <= 4; l++)
            box(u + 0.251 * l, 5.66, rear - s * 1.01, 0.073, 1.29, 0.19, 0x71492b, wood);
          shadow(u - 1.28, rear - s * 3, 2.1, 1.93);
          box(u - 1.28, 0.298, rear - s * 3, 0.62, 0.596, 0.73, stone, m.limestone);
          box(u - 1.28, 3.68, rear - s * 3, 0.39, 7.41, 0.47, stone, marble);
          box(u - 1.28, 7.13, rear - s * 3, 0.61, 0.28, 0.66, 0xab703e, metal);
        }
      }
      const post = x + 6;
      put(cylinder, metal, steel, post, 4.27, z, 0.129, 8.54, 0.129);
      put(cylinder, metal, steel, post, 8.56, z, 0.348, 0.19, 0.348);
      put(cylinder, lamp, 0xffecc2, post, 8.99, z, 0.254, 0.737, 0.254);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(post + a * 0.201, 8.99, z + b * 0.201, 0.044, 0.77, 0.044, steel, metal);
      put(cylinder, metal, steel, post, 9.392, z, 0.39, 0.129, 0.39);
      put(sphere, metal, 0xb47835, post, 9.469, z, 0.32, 0.14, 0.32);
      glow(post, 9, z + 0.35, 2.33, 2.84);
    }
    if (j === 1 || j === 4 || j === 6) {
      for (let k = -8; k <= 8; k++)
        box(x + 6 + k * 0.38, 10.12, square.z, 0.14, 0.48, 21, 0xac6842, wood);
      for (const dx of [3, 9]) box(x + dx, 9.82, square.z, 0.23, 0.15, 21, steel, metal);
      for (let k = -5; k <= 5; k++) {
        const y = 8.76 + 0.036 * k * k;
        box(x + 6, y, square.z + k * 1.68, 0.08, 1, 0.08, steel);
        put(sphere, lamp, 0xffffff, x + 6, y - 0.52, square.z + k * 1.68, 0.17, 0.29, 0.17);
      }
    }
  }
  for (let k = 0; k < 26; k++) {
    const angle = (2 * Math.PI * k) / 26,
      x = square.x + Math.sin(angle) * radius,
      z = square.z + Math.cos(angle) * radius;
    if (k < 4 || k > 9)
      house(x + Math.sin(angle) * 22, z + Math.cos(angle) * 22, 10, 7 + rand() * 9);
    if (k % 2 === 0) palm(square.x + Math.sin(angle) * 10, square.z + Math.cos(angle) * 10, 6.25);
  }
  for (let j = 0; j < 6; j++) {
    put(
      cylinder,
      marble,
      stone,
      square.x,
      0.12 + j * 0.2,
      square.z,
      8 - j * 0.35,
      0.22,
      8 - j * 0.35,
    );
  }
  put(cylinder, mirror, 0x408894, square.x, 1.24, square.z, 6.01, 0.06, 6.01);
  for (let j = 0; j < 39; j++) {
    const a = j * 0.64;
    beam(
      [square.x + Math.sin(a) * 2, 1.22, square.z + Math.cos(a) * 2],
      [
        square.x + Math.sin(a + 2) * 0.63,
        6 + Math.sin(a * 0.23) * 2,
        square.z + Math.cos(a + 2) * 0.63,
      ],
      0.127,
      j % 4 ? 0xdaaf75 : 0xffffff,
      j % 4 ? metal : warm,
    );
  }
  // Return the railing along the exposed end of the quay beyond the arcade.
  const quayZ = -100 + radius - rows * 10;
  const quayLength = -136 - quayZ;
  for (let z = -136; z >= quayZ; z -= 2) {
    box(47.92, 0.47, z, 0.094, 0.98, 0.094, steel, metal);
    if (z % 6 === 0) {
      box(47.7, 0.49, z, 0.28, 1, 0.28, steel, metal);
      box(47.7, 0.94, z, 0.3, 0.14, 0.3, 0xffffff, warm);
      glow(47.7, 0.94, z + 0.24, 1.5, 1.5);
      put(quad, m.splash, 0xffc475, 47, 0.02, z, 3, 4.1, 1, -Math.PI / 2);
    }
  }
  const mid = quayZ + quayLength / 2;
  for (const h of [0.44, 0.91]) box(47.92, h, mid, 0.069, 0.069, quayLength, steel, metal);
  box(47.92, -0.39, mid, 0.32, 0.87, quayLength, stone, m.limestone);
  palm(45.7, -154, 5.43);
  palm(46.2, -165, 4.47);
  palm(45.9, -178, 5.87);
  bench(43.32, -159.44);
  finish();
}
