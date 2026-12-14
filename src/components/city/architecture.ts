import * as T from "three";
import { entrances, first } from "./collection";

export function cityModel(scene: T.Scene) {
  let seed = 73626;
  const rand = () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const steel = 0x364249,
    stone = 0xf2dec3,
    timber = 0x653b25,
    gilt = 0xcb873e;
  const tau = 2 * Math.PI;
  const warm = new T.MeshBasicMaterial({ color: 0xffd99c });
  const lamp = new T.MeshBasicMaterial({ color: 0xffba68 });
  const enamel = new T.MeshBasicMaterial({ color: 0xfff1d5 });
  const plaster = new T.MeshStandardMaterial({ roughness: 0.78 });
  const metal = new T.MeshStandardMaterial({ roughness: 0.39, metalness: 0.23 });
  const glass = new T.MeshPhongMaterial({
    transparent: true,
    opacity: 0.29,
    shininess: 110,
    specular: 0xffdcae,
    depthWrite: false,
  });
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

  // Fine mineral grain, seams and veining are generated in material space.
  function texture(kind: "marble" | "tiles" | "glass" | "aura") {
    const canvas = document.createElement("canvas");
    const n = (canvas.width = canvas.height = 512);
    const ctx = canvas.getContext("2d")!;
    if (kind === "aura") {
      const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
      g.addColorStop(0, "#ffce76");
      g.addColorStop(0.23, "#ffad4e70");
      g.addColorStop(1, "#ffb94700");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, n, n);
    } else {
      const g = ctx.createLinearGradient(0, 0, kind === "glass" ? 125 : 512, 512);
      (kind === "glass"
        ? ["#253340", "#7993ac", "#c6c0af", "#352d29", "#9e6538", "#261a16"]
        : ["#d4cac1", "#fffbf7", "#d5cebc", "#f9f4e8"]
      ).forEach((s, i, a) => g.addColorStop(i / (a.length - 1), s));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, n, n);
      for (let i = 0; i < 13000; i++) {
        ctx.fillStyle = rand() > 0.52 ? "#0000000e" : "#ffffff19";
        ctx.fillRect(rand() * n, rand() * n, rand() * 3, rand() * 3);
      }
      if (kind === "tiles") {
        for (let j = 0; j < 6; j++)
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = "rgba(99,67,42," + rand() * 0.15 + ")";
            ctx.fillRect((j * 512) / 6, k * 128, 512 / 6, 128);
            ctx.strokeStyle = "#57432e50";
            ctx.lineWidth = 0.75;
            ctx.strokeRect((j * 512) / 6, k * 128, 512 / 6, 128);
          }
      } else if (kind === "marble") {
        for (let i = 0; i < 38; i++) {
          let y = rand() * n;
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x <= n; x += 4) {
            y += rand() * 7 - 3.65;
            ctx.lineTo(x, y + Math.sin(x * 0.032) * 18);
          }
          ctx.strokeStyle = rand() > 0.5 ? "#74695d36" : "#ffffff6c";
          ctx.lineWidth = rand() * 1.2;
          ctx.stroke();
        }
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  const marble = new T.MeshStandardMaterial({ map: texture("marble"), roughness: 0.53 });
  const tiles = texture("tiles");
  tiles.repeat.set(11.5, 0.31);
  const pavement = new T.MeshPhongMaterial({ map: tiles, shininess: 28, specular: 0x594942 });
  const mirror = new T.MeshPhongMaterial({
    map: texture("glass"),
    shininess: 75,
    specular: 0xffde9d,
    side: T.DoubleSide,
  });
  const aura = new T.MeshBasicMaterial({
    map: texture("aura"),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const plane = new T.PlaneGeometry();
  function glow(x: number, y: number, z: number, w: number, h: number) {
    put(plane, aura, 0xffffff, x, y, z, w, h, 1);
  }
  function ring(x: number, y: number, z: number, r: number, flat = false) {
    const mesh = new T.Mesh(new T.TorusGeometry(r, 0.037, 6, 80), warm);
    mesh.position.set(x, y, z);
    if (flat) mesh.rotation.x = Math.PI / 2;
    scene.add(mesh);
    return mesh;
  }
  function front(x: number, y: number, z: number, pts: number[][], color: number, mat: T.Material) {
    const shape = new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v)));
    const geo = new T.ShapeGeometry(shape);
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!;
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (uv.getX(i) - bounds.min.x) / (bounds.max.x - bounds.min.x),
        (uv.getY(i) - bounds.min.y) / (bounds.max.y - bounds.min.y),
      );
    put(geo, mat, color, x, y, z, 1, 1, 1);
  }
  // Each arching frond has a midrib and a tapered comb of individually cut leaflets.
  const leaves = new T.BufferGeometry();
  const blades: number[] = [],
    hues: number[] = [];
  function leaf(a: number[], b: number[], c: number[], color: T.Color) {
    blades.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) hues.push(color.r, color.g, color.b);
  }
  const contact = new T.MeshBasicMaterial({
    map: aura.map,
    transparent: true,
    depthWrite: false,
    color: 0x1d1105,
    opacity: 0.62,
  });
  function shadow(x: number, z: number, w: number, d: number) {
    put(plane, contact, 0xffffff, x, 0.021, z, w, d, 1, -Math.PI / 2);
  }
  function palm(x: number, z: number, h: number) {
    shadow(x - h * 0.3, z, h * 1.27, h * 0.57);
    const base = h * 0.032;
    put(cylinder, plaster, 0x71523a, x, h * 0.49, z, base, h, base);
    for (let i = 0; i < 13; i++)
      put(
        cylinder,
        plaster,
        0x967352,
        x,
        h * (0.07 + i * 0.071),
        z,
        base * 1.09,
        h * 0.03,
        base * 1.09,
      );
    for (let i = 0; i < 18; i++) {
      const angle = i * 2.4 + rand() * 0.22,
        len = h * (0.26 + rand() * 0.19),
        up = 0.37 + (i % 5) * 0.29;
      const dx = Math.sin(angle),
        dz = Math.cos(angle);
      const pos = (t: number, k = 0, fall = 0) => [
        x + dx * len * t + dz * k,
        h + len * (up * t - 1.08 * t * t) - fall,
        z + dz * len * t - dx * k,
      ];
      const color = new T.Color([0x516320, 0x405e22, 0x778932, 0x94a343, 0x345b21][i % 5]);
      for (let j = 0; j < 6; j++) beam(pos(j / 6), pos((j + 1) / 6), h * 0.005, 0x586126, plaster);
      for (let j = 0; j < 27; j++) {
        const t = 0.065 + j * 0.034;
        for (const sign of [-1, 1]) {
          const len0 = Math.pow(Math.sin(t * 3.14), 0.65) * len * (0.078 + rand() * 0.068);
          const tip = pos(t + 0.096, len0 * sign, len0 * (0.52 + rand() * 0.75));
          const mid = pos(t + 0.057, len0 * sign * 0.74, len0 * 0.24);
          const hue = color.clone().multiplyScalar(0.67 + rand() * 0.56);
          leaf(pos(t), mid, pos(t + 0.051), hue);
          leaf(pos(t + 0.051), mid, tip, hue);
        }
      }
    }
    put(cylinder, plaster, 0xc6b399, x, 0.18, z, h * 0.25, 0.36, h * 0.25);
    put(cylinder, plaster, 0x617b29, x, 0.38, z, h * 0.227, 0.07, h * 0.227);
    for (let k = 0; k < 21; k++) {
      const u = x + Math.sin(k * 2.4) * h * 0.159,
        v = z + Math.cos(k * 2.4) * h * 0.159;
      put(
        sphere,
        plaster,
        k % 2 ? 0x456429 : 0x70852c,
        u,
        0.44 + rand() * 0.14,
        v,
        h * 0.075,
        h * 0.063,
        h * 0.076,
      );
      if (k % 3 === 1)
        put(sphere, plaster, k % 4 ? 0xdd4075 : 0xffc777, u, 0.71, v, 0.065, 0.088, 0.065);
    }
  }
  // Historic limestone houses and projecting timber lattice windows
  function house(x: number, z: number, w: number, h: number) {
    box(x, h / 2, z - 4, w, h, 8, 0xffe5c6, marble);
    box(x, h - 0.32, z - 4, w + 0.35, 0.29, 8.3);
    for (let i = 0; i < w; i++)
      box(x - w / 2 + i + 0.42, h + 0.25, z - 0.21, 0.6, 0.62, 0.42, stone, marble);
    for (let y = 2; y < h - 1.15; y += 3.65) {
      const wood = rand() < 0.38 ? 0x125552 : timber;
      for (let u = x - w / 2 + 1.44; u < x + w / 2 - 0.9; u += 2.93) {
        box(u, y, z + 0.41, 2.2, 2.91, 1.17, wood);
        box(u, y + 0.26, z + 1.02, 1.96, 1.95, 0.1, 0xffffff, lamp);
        for (let j = -5; j <= 5; j++)
          box(u + j * 0.18, y + 0.22, z + 1.08, 0.086, 2.07, 0.12, wood);
        for (let j = 0; j < 12; j++) box(u, y - 0.7 + j * 0.164, z + 1.09, 2.13, 0.067, 0.1, wood);
        for (const j of [-1.38, -0.78, 1.29, 1.48]) box(u, y + j, z + 0.47, 2.44, 0.12, 1.57, wood);
        for (const j of [-0.8, 0, 0.8])
          box(u + j, y - 1.68, z + 0.41, 0.14, 0.88, 0.2, wood, plaster, 0, 0.04);
        box(u, y - 1.08, z + 1.03, 1.8, 0.37, 0.14, 0x986237);
      }
    }
  }
  house(-19.88, -24.3, 8.7, 14.7);
  house(-23, -15, 8.2, 12.5);
  house(-11.82, -17.7, 7.8, 3.86);
  house(-14.5, -36, 12.6, 12.7);
  house(-8, -50, 13.8, 9.6);
  function atrium(x: number, z: number, w: number, h: number) {
    box(x, h / 2, z - 5, w, h, 0.3, 0xad7044, marble);
    box(x, h - 0.13, z - 2.5, w, 0.25, 5, 0x995a2d);
    box(x, 0.06, z - 2.5, w, 0.15, 5, stone, marble);
    box(x, h / 2, z - 0.19, w, h, 0.09, 0xffc87e, glass);
    for (let i = -4; i <= 4; i++)
      box(x + (i * w) / 8, h / 2, z - 0.08, 0.065, h, 0.1, 0x462916, metal);
    ring(x, h - 0.4, z - 2.5, w * 0.21, true);
    glow(x, h - 0.58, z - 0.13, w * 1.22, 2.6);
    box(x, 0.52, z - 2, w * 0.57, 1, 1.2, 0xc79356, marble);
    for (let j = 0; j < 6; j++) {
      const u = x + (j - 2.5) * w * 0.133;
      box(u, h * 0.5, z - 4.69, 0.065, h * 0.79, 0.053, 0xffffff, warm);
      for (let k = 0; k < 4; k++) {
        box(u + 0.13, 0.72 + k * 0.78, z - 4.58, 0.95, 0.06, 0.56, timber);
        box(u + 0.13, 0.75 + k * 0.78, z - 4.25, 0.93, 0.03, 0.04, 0xffffff, warm);
      }
    }
    for (let i = 0; i < 4; i++) {
      put(cylinder, metal, gilt, x + (i - 1.5) * 0.92, 0.52, z - 1, 0.055, 1, 0.055);
      put(cylinder, plaster, 0x8f6247, x + (i - 1.5) * 0.92, 1, z - 1, 0.285, 0.14, 0.285);
    }
    for (const sign of [-1, 1]) {
      box(x + sign * w * 0.48, h / 2, z - 2.5, 0.28, h, 5, 0x9c5b2b);
      box(x + sign * w * 0.47, h / 2, z, 0.064, h, 0.09, 0xffffff, warm);
      box(x + sign * w * 0.34, 1.21, z - 3, 0.28, 2.35, 0.28, 0xffd697, marble);
    }
  }
  for (const [u, v, w] of [
    [-12, -25, 13],
    [-4.95, -39, 14],
    [4.2, -50, 13],
    [16.4, -64, 11],
    [29.2, -78, 14],
  ]) {
    shadow(u, v, w * 1.5, 6);
    for (let k = 0; k < 4; k++) {
      box(u, 0.09 * k, v - 0.16 * k, w * 0.53, 0.12, 1.55 - 0.22 * k, stone, marble);
      box(u, 0.09 * k + 0.052, v + 0.81 - 0.27 * k, w * 0.53, 0.034, 0.052, 0xffffff, warm);
    }
    glow(u, 0.47, v + 0.88, w * 0.9, 1.25);
  }
  const op = entrances[0];
  atrium(op.x, -27, 8.15, 6.25);
  const vertices = [
    [-4.15, 0],
    [-4.15, 11.7],
    [-2, 15.7],
    [1, 16.9],
    [3.75, 15.5],
    [4.4, 10.8],
    [4.4, 0],
    [4.4, 5],
    [-4.15, 6.6],
  ];
  for (const [i, j] of [
    [1, 2],
    [2, 3],
    [3, 4],
    [4, 5],
    [5, 7],
    [7, 8],
    [8, 1],
  ]) {
    front(
      op.x,
      0,
      -26.93,
      [vertices[i], vertices[j], [0.55, 10.6]],
      i % 2 ? 0x9eb0c2 : 0xe4d4c1,
      mirror,
    );
    const p = (k: number) => [op.x + vertices[k][0], vertices[k][1], -26.88];
    beam(p(i), p(j), 0.046);
    beam(p(i), [op.x + 0.55, 10.6, -26.88], 0.034, gilt, metal);
  }
  for (const side of [-1, 1]) {
    box(op.x + side * 4.07, 6.8, -30.53, 0.27, 13.6, 7, 0x846550, mirror);
    beam([op.x + side * 4.09, 0, -26.86], [op.x + side * 4.09, 11.7, -26.86], 0.05);
  }
  function plaque(x: number, y: number, z: number, r: number) {
    put(
      cylinder,
      x < 0 ? marble : enamel,
      x < 0 ? 0x263747 : 0xfff5dc,
      x,
      y,
      z - 0.12,
      r,
      0.1,
      r,
      Math.PI / 2,
    );
    ring(x, y, z - 0.051, r);
    glow(x, y, z - 0.25, r * 2.95, r * 2.95);
  }
  plaque(op.x, op.y, op.z, 3.37);
  const circle = entrances[1];
  atrium(circle.x, -40, 10.48, 5.56);
  put(cylinder, metal, 0xe36932, circle.x, 8.02, -46.2, 5.54, 5.1, 6.2);
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 27; i++) {
      const a = (i - 13 + (j % 2) * 0.5) * 0.119;
      box(
        circle.x + Math.sin(a) * 5.55,
        5.87 + j * 0.596,
        -46.2 + Math.cos(a) * 6.21,
        0.14,
        0.14,
        0.052,
        0xffffff,
        i % 5 === 1 ? lamp : metal,
        a,
      );
    }
  for (const y of [5.5, 10.58]) {
    const rim = ring(circle.x, y, -46.2, 6.16, true);
    rim.scale.x = 0.9;
  }
  box(circle.x, circle.y, -39.84, 6.8, 3.04, 0.22, 0xffefdc, enamel);

  // The central portal is open all the way into the gallery. No facade behind the doors.
  const x = first.x;
  for (const s of [-1, 1]) {
    box(x + s * 4.62, 7.65, -52.77, 2.63, 15.3, 1.46, 0x074e42, marble);
    for (let k = 0; k < 10; k++) {
      const h = 15.55 - k * 0.12 + (s < 0 ? 1 : 0);
      box(
        x + s * (3.37 + 0.293 * k),
        h / 2,
        -51.8,
        0.145,
        h,
        0.64,
        k % 2 ? 0x007259 : 0x154934,
        metal,
      );
      box(
        x + s * (3.41 + 0.293 * k),
        h / 2,
        -51.45,
        0.027,
        h,
        0.027,
        k === 0 ? 0xffffff : 0x6d8f6f,
        k === 0 ? warm : metal,
      );
    }
  }
  front(
    x,
    0,
    -51.86,
    [
      [-3.37, 5.3],
      [3.37, 7.17],
      [3.37, 14.8],
      [-1.25, 16.6],
      [-3.37, 15.4],
    ],
    0x08604e,
    marble,
  );
  for (const [a, b] of [
    [
      [-3.37, 5.3],
      [3.37, 7.17],
    ],
    [
      [-3.37, 15.4],
      [-1.25, 16.6],
    ],
    [
      [-1.25, 16.6],
      [3.37, 14.8],
    ],
  ]) {
    beam([x + a[0], a[1], -51.76], [x + b[0], b[1], -51.76], 0.061);
  }
  plaque(x, first.y, first.z, 3.11);
  for (let j = 0; j < 4; j++) {
    box(x, j * 0.145, -50.7 - j * 0.285, 7.2 - j * 0.14, 0.22, 2.4 - j * 0.33, stone, marble);
    box(x, j * 0.145 + 0.074, -49.48 - j * 0.45, 7.22 - j * 0.14, 0.038, 0.068, 0xffffff, warm);
  }
  const doors = [-1, 1].map((s) => {
    const group = new T.Group();
    for (const k of [-1, 1]) {
      const bar = new T.Mesh(boxGeo, metal);
      bar.scale.set(0.068, 5.1, 0.1);
      bar.position.x = k * 1.56;
      group.add(bar);
      const handle = new T.Mesh(boxGeo, warm);
      handle.scale.set(0.058, 1.45, 0.084);
      handle.position.set(-s * 1.38, -0.38, 0.18);
      group.add(handle);
    }
    const pane = new T.Mesh(boxGeo, glass);
    pane.scale.set(3.12, 5.15, 0.05);
    group.add(pane);
    group.position.set(x + s * 1.59, 3.1, -52);
    scene.add(group);
    return group;
  });

  // Side splays give the entrance more depth without closing the sightline to the next shop.
  const tarta = entrances[3],
    ex = entrances[4];
  atrium(tarta.x, -66, 10, 5.3);
  box(tarta.x, 7.75, -69.4, 10.7, 5, 7, 0xffdcc1, marble);
  for (const s of [-1, 1])
    put(cylinder, marble, 0xe3b499, tarta.x + 5.16 * s, 5, -66.3, 0.63, 10, 0.64);
  for (let i = 0; i < 10; i++) ring(tarta.x - 4.85 + i * 1.08, 9.87, -65.88, 0.51);
  atrium(ex.x, -80, 12.7, 5.1);
  box(ex.x, 7.9, -83.2, 12.85, 5.6, 6.29, 0x283749, mirror);
  for (let i = 0; i < 32; i++) {
    const a = i * 0.098;
    box(
      ex.x - 7 + i * 0.45,
      10.28 + Math.sin(a) * 1.83,
      -83,
      0.47,
      0.31,
      9,
      0xebd2af,
      metal,
      0,
      0.38 * Math.cos(a),
    );
    box(
      ex.x - 7 + i * 0.45,
      10.13 + Math.sin(a) * 1.83,
      -78.5,
      0.47,
      0.046,
      0.05,
      0xffffff,
      warm,
      0,
      0.38 * Math.cos(a),
    );
  }

  // Curved quay, inlaid rails, planted terraces, eaves and the skyline.
  const edge = (z: number) => 15.15 - 0.59 * (z + 48) + Math.sin(z * 0.26) * 1.25;
  for (let j = 0; j < 54; j++) {
    const z = 5 - j * 2,
      r = edge(z);
    box(r - 48, -0.51, z, 96, 1, 2.02, 0xe6cdb3, pavement);
    const a = [r, 0.02, z],
      b = [edge(z - 2), 0.02, z - 2];
    for (const h of [0, 0.43, 0.92])
      beam([a[0], h, z], [b[0], h, z - 2], h ? 0.055 : 0.25, h ? steel : stone, h ? metal : marble);
    box(r, 0.49, z, 0.091, 1, 0.091, steel, metal);
    if (j % 2 === 0) {
      box(r - 0.38, 0.32, z, 0.26, 0.71, 0.26, steel);
      box(r - 0.38, 0.69, z, 0.23, 0.15, 0.23, 0xffffff, warm);
      glow(r - 0.38, 0.71, z + 0.18, 1.15, 1.13);
    }
    for (let k = 0; k < 5; k++)
      put(
        sphere,
        plaster,
        [0x75675f, 0x4a4d52, 0x9b795e][k % 3],
        r + 0.29 + rand() * 1.36,
        -0.56,
        z - rand() * 2,
        0.54 + rand() * 0.52,
        0.41 + rand() * 0.42,
        0.87,
        rand(),
        rand(),
      );
  }
  for (const [px, pz, h] of [
    [-16.4, -17.6, 10.2],
    [-7.7, -19, 3.5],
    [-7.7, -25, 3.05],
    [-1.28, -35, 3.05],
    [0.1, -49.7, 2.66],
    [8.8, -50, 2.7],
    [9.9, -55, 3.6],
    [18.4, -64, 4.13],
    [20.4, -73, 3.7],
    [29, -76, 4.65],
  ])
    palm(px, pz, h);
  for (let z = -25; z > -102; z -= 10)
    if (z !== -35 && z !== -45) palm(edge(z) - 1.9, z, 2.4 + rand() * 1.45);

  // A skyline set behind the spray, with lit strips along the waterline.
  for (let i = 0; i < 20; i++) {
    const x = 48 + i * 1.9,
      h = 5 + rand() * 8,
      z = -135 - rand() * 7;
    box(x, h * 0.5, z, 1.68, h, 2, 0x8296a6, mirror);
    for (let j = 0; j < h - 0.5; j += 0.75)
      box(x, j, z + 1.05, 1.48, 0.076, 0.074, 0xffffff, rand() > 0.53 ? lamp : metal);
  }
  for (let i = 0; i < 110; i++) {
    const u = -115 + i * 2.29;
    const h = 2 + rand() ** 3 * (u < 15 ? 18 : 6);
    const z = -125 - rand() * 28;
    box(u, h / 2, z, 2.42, h, 3, rand() > 0.5 ? 0xdcd2bf : 0x7991a4);
    if (i % 5 === 0) box(u, h + 0.62, z, 0.085, 2, 0.085, steel);
    for (let j = 1; j < h; j += 0.77)
      box(u, j, z + 1.52, 1.91, 0.225, 0.08, 0xffffff, rand() < 0.38 ? lamp : mirror);
  }
  for (let j = 0; j < 24; j++) {
    const z = -48 - j * 3.3;
    const x = 42 + j * 1.81 + rand() * 1.6;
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
  for (const [x, z] of [
    [22, -38],
    [27, -45],
    [35, -60],
    [44, -77],
  ]) {
    put(sphere, metal, 0xfaf8ef, x, -0.25, z, 3.43, 0.63, 0.86);
    box(x - 0.36, 0.4, z, 3.85, 0.72, 1.31, 0xfefefe);
    box(x - 0.36, 0.58, z, 3.99, 0.27, 1.35, steel, mirror);
    box(x - 0.67, 0.97, z, 2.39, 0.32, 1);
    box(x - 0.55, 1.6, z, 0.057, 1.52, 0.057, steel);
    for (const s of [-1, 1])
      beam([x - 0.55, 2.24, z], [x + s * 1.92, 0.68, z], 0.017, stone, metal);
    for (let i = 0; i < 9; i++)
      box(x - 2.24 + i * 0.53, -0.09, z + 0.77, 0.22, 0.11, 0.12, steel, mirror);
  }
  // Warm gallery behind First Advance
  const floorMap = texture("tiles");
  floorMap.repeat.set(2.5, 2);
  const floor = new T.MeshPhongMaterial({
    map: floorMap,
    specular: 0x765332,
    shininess: 36,
    transparent: true,
    opacity: 0.8,
  });
  box(x, 0.25, -60, 17.4, 0.6, 15.8, 0xd7b693, floor);
  for (let k = 0; k < 9; k++) {
    const z = -61.8 + k * 0.98;
    box(x - 1.21, 9.17, z, 9.34, 0.074, 0.076, 0xffffff, warm);
    glow(x - 0.4, 8.98, z, 10, 0.76);
  }
  box(x, 5, -65, 16.83, 10, 0.25, 0xe3ba8b, marble);
  box(x, 9.5, -59.5, 11.82, 0.22, 12.6, 0xcaa073, marble);
  for (const s of [-1, 1]) {
    box(x + s * 8.45, 4.5, -64.44, 0.29, 9, 1, stone, marble);
    box(x + s * 5.88, 5, -56.33, 0.25, 9.82, 7.4, 0x0d4636, marble);
    box(x + s * 5.7, 4.95, -59.25, 0.12, 9.88, 0.12, 0xffffff, warm);
    glow(x + s * 5.7, 4.98, -59.12, 1.46, 10);
    for (let j = 0; j < 7; j++)
      box(
        x + s * (3.1 + j * 0.134),
        3.1,
        -52.46,
        0.058,
        5.25,
        0.82,
        j % 2 ? gilt : 0xffffff,
        j % 2 ? metal : warm,
      );
  }
  for (let i = 0; i < 7; i++) {
    const px = x - 9 + i * 1.64,
      h = 8.6 - i * 0.5,
      pz = -63.2 - i * 0.15;
    box(px, h / 2, pz, 1.7, h, 0.55, 0x07533d, marble, -0.24);
    for (let k = 0; k < 9; k++)
      box(
        px - 0.8 + k * 0.185,
        h / 2,
        pz + 0.3 + (k - 4) * 0.047,
        0.066,
        h,
        0.084,
        0x09654b,
        metal,
      );
    box(px, h, pz + 0.35, 1.79, 0.053, 0.06, 0xffffff, warm, -0.24);
    glow(px, h, pz + 0.62, 3.1, 0.62);
    glow(px + 0.84, h / 2, pz + 0.59, 0.45, h * 1.9);
    box(px + 0.84, h / 2, pz + 0.54, 0.027, h, 0.06, 0xffffff, warm);
  }
  for (let i = 0; i < 56; i++) {
    const pt = (j: number) => [
      x + 5.34 * Math.sin(j * 0.053),
      0.581,
      -62.5 + 4.19 * Math.cos(j * 0.053),
    ];
    beam(pt(i), pt(i + 1), 0.036);
  }
  leaves.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
  leaves.setAttribute("color", new T.Float32BufferAttribute(hues, 3));
  leaves.computeVertexNormals();
  scene.add(
    new T.Mesh(leaves, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })),
  );
  for (const { items, mat, geo } of batches.values()) {
    const mesh = new T.InstancedMesh(geo, mat, items.length);
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    scene.add(mesh);
  }
  return { doors, warm, lamp, glass };
}
