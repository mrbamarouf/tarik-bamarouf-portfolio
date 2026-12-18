import * as T from "three";
import type { Loader } from "./textureLoader";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type V = [number, number, number];
type Paint = number | string;
const pi = Math.PI;
export function workshop(scene: T.Scene, street: Loader, hall: Loader) {
  let seed = 4921;
  const rnd = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const skyLight = { value: 1 },
    skyBounce = { value: 0 };
  const surfaces = new Map<string, T.Material>(),
    forms = new Map<string, T.BufferGeometry>();
  const batches = new Map<
    string,
    { g: T.BufferGeometry; m: T.Material; parts: [T.Matrix4, T.Color][]; group: T.Group }
  >();
  const textures: T.Texture[] = [];
  let parent = scene as T.Group | T.Scene;
  let transform = new T.Matrix4();
  const local = (
    x: number,
    y: number,
    z: number,
    turn: number,
    run: () => void,
    rx = 0,
    rz = 0,
  ) => {
    const before = transform;
    transform = before
      .clone()
      .multiply(
        new T.Matrix4()
          .makeRotationFromEuler(new T.Euler(rx, turn, rz, "YXZ"))
          .setPosition(x, y, z),
      );
    run();
    transform = before;
  };
  function zone(group: T.Group, run: () => void) {
    const previous = parent;
    scene.add(group);
    parent = group;
    run();
    parent = previous;
  }
  function image(name: string, inner = false, linear = false) {
    const tex = (inner ? hall : street).load(
      name.startsWith("/") ? name : "/walk/house/" + name + ".webp",
    );
    tex.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.anisotropy = 8;
    textures.push(tex);
    return tex;
  }
  function material(id: string, props: T.MeshStandardMaterialParameters, meters = 0) {
    const m = new T.MeshStandardMaterial(props);
    if (meters || id === "solid" || id === "bronze" || id === "relief") {
      // A shared, world-space irradiance approximation for the four rooms.
      // Include baseboard occlusion, the light from real window apertures,
      // grazing light under the cornice and the perforated window pattern.
      const useUV = meters > 0;
      // One instance can span a long wall and another a step. Derive the two
      // tangent lengths from its transform, never scale a bitmap to fit a face.
      m.onBeforeCompile = (shader) => {
        shader.uniforms.daylight = skyLight;
        shader.uniforms.inside = skyBounce;
        shader.vertexShader =
          "varying vec3 place;\n" +
          shader.vertexShader.replace(
            "#include <begin_vertex>",
            "#include <begin_vertex>\nplace=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;",
          );
        shader.fragmentShader =
          "varying vec3 place;uniform float daylight,inside;\n" +
          shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
         float u=abs(place.x);float z=-place.z;float y=place.y-1.05;
         if(z>21.62){

           bool sideRoom=u>5.96&&z<34.8;
           float around=sideRoom?abs(z-30.35):abs(u-2.95);
           float depth=sideRoom?u-5.9:z-35.2;
           float wallDistance=depth>0.?min(7.66-depth,2.89-around):min(5.82-u,35.1-z);
           float floorShade=1.-.46*exp(-max(0.,y)*4.)-.28*exp(-abs(wallDistance)*3.);
           float corner=exp(-abs(wallDistance)*1.66);
           floorShade*=1.-.26*corner*exp(-abs(y-4.6)*3.);
           vec3 tint=vec3(1.,.998,.95)*max(.51,floorShade);
           if(depth>0.){
             float wash=exp(-abs(around-1.3)*2.-abs(depth-7.1)*.88-abs(y-2.4)*.78);
             float accent=exp(-.65*abs(around-.2)-.47*abs(depth-4.6));
             float beam=(1.-smoothstep(.62,1.72,abs(around-.27*y)))*smoothstep(2.44,5.53,depth);
             vec2 motif=abs(fract((vec2(around-y*.21,depth+y*1.58))*5.8)-.5);
             float mesh=smoothstep(.02,.16,min(motif.x,motif.y));
             // Local bounce from the reading lamps and millwork shadows.
             float cove = exp(-3.7*abs(y-3.9)-2.8*abs(around-2.64));
             float lamp = exp(-2.23*abs(around-2.12)-1.57*abs(depth-6.38)-2.01*abs(y-1.37));
             float shelf = smoothstep(2.35,2.75,around)*smoothstep(2.7,3.5,depth);
             float crevice = exp(-10.*abs(fract((y-.653)/.428)-.91));
             tint *= (1.-shelf*.48*crevice) * (1.+cove*1.7);
             tint += vec3(2.39,1.39,.61)*lamp;
             tint*=vec3(.74,.65,.57)+vec3(1.82,1.37,.94)*wash+vec3(.89,.94,.88)*accent+vec3(.46,.38,.18)*daylight*beam*mesh;
           }else{
             float rim=exp(-abs(y-4.48)*2.8)*smoothstep(3.2,5.76,u);
             tint*=.98+.51*inside*rim;
           }
           outgoingLight*=tint;
         }else{
           float base=max(0.,place.y);
           float wash=exp(-abs(fract((u+.01)/2.69)-.5)*5.-abs(base-2.1)*.73-abs(z-21.22)*1.15);
           float threshold=exp(-1.74*abs(u-1.62)-1.41*abs(z-20.61)-.69*abs(base-2.29));
           float uplight=exp(-3.2*abs(fract((u-.31)/1.42)-.5)-1.15*abs(z-16.59)-1.32*base);
           outgoingLight*=vec3(1.,.999,.98)*(.95-.27*exp(-base*4.)*smoothstep(15.,18.,z))+vec3(1.51,.77,.21)*(wash+threshold*2.6+uplight*1.9);
         }
         #include <opaque_fragment>`,
          );
        if (useUV)
          shader.vertexShader = shader.vertexShader.replace(
            "#include <uv_vertex>",
            `
        vec3 scale3=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 an=abs(normal);
        vec2 metricUV=uv*(an.y>.85?scale3.xz:an.x>.85?scale3.zy:scale3.xy)/${meters.toFixed(3)};
        #define uv metricUV
        #include <uv_vertex>
        #undef uv
        `,
          );
      };
      m.customProgramCacheKey = () => String(meters);
    }
    surfaces.set(id, m);
    return m;
  }
  // Sample only an orthogonal piece of fretwork, not the surrounding wall
  // or any perspective view. Carved stiles and reveals are modelled separately.
  const fret = image("rawshan-garden");
  fret.offset.set(0.484, 0.764);
  fret.repeat.set(0.053, 0.119);
  material("carved", {
    map: fret,
    emissiveMap: fret,
    emissive: 0xffd289,
    emissiveIntensity: 0.49,
    roughness: 0.51,
  });
  const relief = image("rawashin");
  relief.offset.set(0.404, 0.609);
  relief.repeat.set(0.188, 0.074);
  material("relief", { map: relief, roughness: 0.6 });
  const stone = image("stone_wall_03-Diffuse"),
    timber = image("wood_table_001-Diffuse"),
    marble = image("marble_01-Diffuse");
  const plaster = image("plastered_wall_02-Diffuse");
  material(
    "stone",
    {
      map: stone,
      color: 0xffeadb,
      normalMap: image("stone_wall_03-nor_gl", false, true),
      normalScale: new T.Vector2(0.32, 0.32),
    },
    2.5,
  );
  material(
    "cream",
    {
      map: marble,
      normalMap: image("plastered_wall_02-nor_gl", false, true),
      normalScale: new T.Vector2(0.153, 0.153),
      color: 0xfff9f3,
      roughness: 0.72,
    },
    2.15,
  );
  material("rose", { map: marble, color: 0x96635b, roughness: 0.54 }, 2.06);
  material("plaster", { map: plaster, color: 0xffefdc }, 2.4);
  material("wood", { map: timber, roughness: 0.51 }, 1.48);
  material("lattice", { map: image("lattice"), emissive: 0x1b0b03, roughness: 0.63 }, 0.82);
  material("bronze", { color: 0x7d431f, metalness: 0.43, roughness: 0.36 });
  material("gold", { color: 0xffbd65, metalness: 0.51, roughness: 0.31, emissive: 0x4b2308 });
  material("bulb", { emissive: 0xffab45, emissiveIntensity: 1.41, color: 0xffe8cb });
  material("door", { map: image("joinery"), roughness: 0.5 });
  material("grass", { map: image("grass") }, 1.7);
  const floor = material(
    "paving",
    {
      map: image("pavement_02-Diffuse"),
      normalMap: image("pavement_02-nor_gl", false, true),
      normalScale: new T.Vector2(0.35, 0.35),
      color: 0xb3bcc7,
    },
    1.82,
  );
  material("marble", { map: marble, color: 0xfff7f1, roughness: 0.29 }, 2.5);
  material("leather", { map: plaster, color: 0x783826, roughness: 0.44 }, 1.2);
  material("velvet", { map: plaster, roughness: 0.94 }, 1);
  const glass = image("stained-glass", true);
  material(
    "glass",
    {
      map: glass,
      emissiveMap: glass,
      emissive: 0xffeecc,
      emissiveIntensity: 1.23,
      side: T.DoubleSide,
    },
    4,
  );
  material("bloom", { map: image("bougainvillea"), alphaTest: 0.48, side: T.DoubleSide });
  function canvas(
    id: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D) => void,
    emission = 0,
    unlit = false,
  ) {
    const c =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(w, h)
        : Object.assign(document.createElement("canvas"), { width: w, height: h });
    draw(c.getContext("2d") as CanvasRenderingContext2D);
    const map = new T.CanvasTexture(c);
    map.anisotropy = 8;
    map.colorSpace = T.SRGBColorSpace;
    surfaces.set(
      id,
      unlit
        ? new T.MeshBasicMaterial({
            map,
            transparent: true,
            depthWrite: false,
            blending: id === "halo" ? T.AdditiveBlending : T.NormalBlending,
          })
        : new T.MeshStandardMaterial({
            map,
            emissiveMap: map,
            emissive: 0xffffff,
            emissiveIntensity: emission,
          }),
    );
  }
  for (const id of ["halo", "shadow", "wash"]) {
    canvas(
      id,
      128,
      128,
      (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64),
          col = id === "shadow" ? "23,10,5" : "255,161,54";
        for (const [p, a] of [
          [0, 0.87],
          [0.22, 0.48],
          [0.55, 0.16],
          [1, 0],
        ])
          g.addColorStop(p, "rgba(" + col + "," + a + ")");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      },
      0,
      true,
    );
  }
  function piece(
    id: string,
    g: T.BufferGeometry,
    paint: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint = 0xffffff,
  ) {
    const name = typeof paint === "number" ? "solid" : paint;
    if (!surfaces.has("solid")) material("solid", { roughness: 0.72 });
    const key = parent.id + "-" + id + "-" + name;
    if (!batches.has(key))
      batches.set(key, { m: surfaces.get(name)!, g, parts: [], group: parent as T.Group });
    const m = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z).premultiply(transform);
    batches.get(key)!.parts.push([m, new T.Color(typeof paint === "number" ? paint : tint)]);
  }
  function shape(key: string, build: () => T.BufferGeometry) {
    if (!forms.has(key)) forms.set(key, build());
    return forms.get(key)!;
  }
  // Creased blades, with an arched midrib. Winding both faces makes the
  // same frond readable from the stairs, balcony and the open room doors.
  const petalGeo = new T.BufferGeometry();
  const blade: number[] = [],
    faces: number[] = [];
  for (let j = 0; j <= 4; ++j) {
    const t = j / 4,
      b = Math.sin(Math.PI * t) ** 0.82;
    for (const v of [-1, 0, 1])
      blade.push(t * 2 - 1, b * (1.2 - 0.89 * Math.abs(v)) - 0.36 * t * t, b * v);
    if (j > 0)
      for (let k = 0; k < 2; k++) {
        const i = 3 * (j - 1) + k;
        faces.push(i, i + 1, i + 3, i + 3, i + 1, i + 4);
      }
  }
  petalGeo.setAttribute("position", new T.Float32BufferAttribute(blade, 3));
  petalGeo.setIndex(faces);
  petalGeo.computeVertexNormals();
  material("leaf", { roughness: 0.67, side: T.DoubleSide });
  const petal = new T.OctahedronGeometry(1);
  const lance = new T.BufferGeometry();
  lance.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -1, 0, 0, -0.26, 0.29, -0.87, -0.15, 1.02, 0, -0.26, 0.29, 0.87, 0.54, 0.38, -0.76, 0.43,
        0.91, 0, 0.54, 0.38, 0.76, 1, -0.34, 0,
      ],
      3,
    ),
  );
  lance.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 5, 2, 5, 3, 3, 5, 6, 4, 7, 5, 5, 7, 6]);
  lance.computeVertexNormals();
  const leaf = (x: number, y: number, z: number, w: number, h: number, d: number, p: Paint) =>
    h > w * 0.5
      ? piece("petal", petal, p, x, y, z, w, h, d)
      : piece(
          "leaf",
          parent.name === "Plaza" ? lance : petalGeo,
          "leaf",
          x,
          y,
          z,
          w,
          h,
          d,
          typeof p === "number" ? p : 0x345623,
        );
  const cube = new T.BoxGeometry(),
    plane = new T.PlaneGeometry(),
    ball = new T.SphereGeometry(1, 14, 10),
    round = new RoundedBoxGeometry(1, 1, 1, 2, 0.095);
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    p: Paint,
    tint = 0xffffff,
  ) => piece("c", cube, p, x, y, z, w, h, d, tint);
  const pad = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    p: Paint,
    tint = 0xffffff,
  ) => piece("r", round, p, x, y, z, w, h, d, tint);
  const orb = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    p: Paint,
    tint = 0xffffff,
  ) => piece("o", ball, p, x, y, z, w, h, d, tint);
  const tile = (x: number, y: number, z: number, w: number, h: number, p: Paint, tint = 0xffffff) =>
    piece("f", plane, p, x, y, z, w, h, 1, tint);
  // The joinery is a matched pair. Keep a single material and cut the
  // UVs at the meeting stile so each hinge carries just its own leaf.
  function doorLeaf(side: number) {
    const key = side < 0 ? "leftLeaf" : "rightLeaf";
    const leaf = shape(key, () => {
      const g = plane.clone();
      const uv = g.getAttribute("uv");
      for (let i = 0; i < uv.count; i++)
        uv.setX(i, 0.5 * (uv.getX(i) + (side > 0 ? 1 : 0)));
      return g;
    });
    piece(key, leaf, "door", -side * 0.476, 1.46, 0.067, 0.95, 2.92, 1);
  }
  const disc = (x: number, y: number, z: number, w: number, h: number, p: Paint, tint = 0xffffff) =>
    local(x, y, z, 0, () => tile(0, 0, 0, w, h, p, tint), -pi / 2);
  const shade = (x: number, y: number, z: number, w: number, h: number) =>
    disc(x, y + 0.006, z, w, h, "shadow");
  function cylinder(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    p: Paint,
    top = 1,
    n = 16,
  ) {
    const key = "t" + top + "-" + n;
    piece(
      key,
      shape(key, () => new T.CylinderGeometry(top, 1, 1, n)),
      p,
      x,
      y,
      z,
      r,
      h,
      r,
    );
  }
  function beam(a: V, b: V, r: number, p: Paint, top = 1) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a)),
      len = v.length();
    const before = transform;
    transform = transform
      .clone()
      .multiply(
        new T.Matrix4()
          .makeRotationFromQuaternion(
            new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()),
          )
          .setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2),
      );
    cylinder(0, 0, 0, r, len, p, top, 7);
    transform = before;
  }
  // Two mirrored quadratic arches: matching profiles cut the masonry and
  // form the recessed archivolts. Side faces are real extruded reveals.
  function arch(
    x: number,
    y: number,
    z: number,
    w: number,
    spring: number,
    rise: number,
    depth: number,
    p: Paint,
    border = 0.13,
    mode: "rim" | "infill" | "wall" = "rim",
  ) {
    const key = [w, spring, rise, depth, border, mode].join(":");
    const geo = shape(key, () => {
      const s = new T.Shape(),
        a = w / 2;
      s.moveTo(-a, 0);
      s.lineTo(-a, spring);
      s.quadraticCurveTo(-a, spring + rise * 0.57, 0, spring + rise);
      s.quadraticCurveTo(a, spring + rise * 0.57, a, spring);
      s.lineTo(a, 0);
      if (mode === "rim") {
        const b = a + border,
          h = rise + border;
        s.lineTo(b, 0);
        s.lineTo(b, spring);
        s.quadraticCurveTo(b, spring + h * 0.57, 0, spring + h);
        s.quadraticCurveTo(-b, spring + h * 0.57, -b, spring);
        s.lineTo(-b, 0);
      } else if (mode === "wall") {
        s.lineTo(a + border, 0);
        s.lineTo(a + border, spring + rise + 0.48);
        s.lineTo(-a - border, spring + rise + 0.48);
        s.lineTo(-a - border, 0);
      }
      s.closePath();
      return new T.ExtrudeGeometry(s, {
        depth,
        curveSegments: 12,
        bevelSegments: 2,
        bevelSize: 0.012,
        bevelThickness: 0.012,
      });
    });
    piece(key, geo, p, x, y, z, 1, 1, 1);
  }
  function caption(
    id: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    top: string,
    bottom = "",
  ) {
    canvas(
      id,
      1024,
      Math.round((1024 * h) / w),
      (c) => {
        const H = c.canvas.height;
        c.fillStyle = "#191712";
        c.fillRect(0, 0, 1024, H);
        c.strokeStyle = "#e8b468";
        c.lineWidth = 4;
        c.strokeRect(9, 9, 1006, H - 18);
        c.fillStyle = "#ffdb91";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = "bold " + H * (bottom ? 0.42 : 0.57) + "px Georgia, serif";
        c.fillText(top, 512, H * (bottom ? 0.34 : 0.55), 922);
        c.font = H * 0.235 + "px Georgia, serif";
        if (bottom) c.fillText(bottom, 512, H * 0.76, 909);
      },
      0.64,
    );
    box(x, y, z, w + 0.08, h + 0.08, 0.115, "bronze");
    tile(x, y, z + 0.061, w, h, id);
  }
  function finish() {
    for (const [key, { g, m, parts, group }] of batches) {
      const inst = new T.InstancedMesh(g, m, parts.length);
      parts.forEach(([mat, color], i) => {
        inst.setMatrixAt(i, mat);
        inst.setColorAt(i, color);
      });
      inst.castShadow = !m.transparent && group.name === "Plaza" && !key.endsWith("paving");
      inst.receiveShadow = !m.transparent;
      inst.name = key;
      group.add(inst);
    }
    batches.clear();
  }
  return {
    skyLight,
    skyBounce,
    leaf,
    zone,
    rnd,
    box,
    pad,
    orb,
    cylinder,
    beam,
    arch,
    tile,
    disc,
    shade,
    caption,
    doorLeaf,
    local,
    canvas,
    material,
    image,
    finish,
    textures,
    surfaces,
    floor,
  };
}
export type Kit = ReturnType<typeof workshop>;
