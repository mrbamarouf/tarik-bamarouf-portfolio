import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { kit, Palette } from "./architecture";

export const edge = (z: number) =>
  Math.min(
    51 + 0.85 * Math.sin(z * 0.125),
    Math.max(2.5, -0.195 * z) + Math.sin(z * 0.19) * 0.88 + Math.max(0, -z - 22) * 0.88,
  );
export const marina = [
  [18.5, -23, 1, 0.085],
  [32, -42, 0.86, -0.23],
  [52, -60, 1.13, 0.29],
  [68, -77, 0.95, -0.08],
];

// Periodic slope field, mip-filtered on the GPU. Three independent swells
// travel through it in world coordinates, so camera motion never moves the sea.
function windField() {
  const size = 128,
    data = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);
  for (let i = 0; i < 36; i++) {
    const x = Math.round(Math.sin(i * 2.4) * (3 + i * 0.37)),
      z = Math.round(Math.cos(i * 0.95) * (6 + i * 0.61));
    for (let j = 0; j < heights.length; j++)
      heights[j] +=
        Math.sin((2 * Math.PI * (x * (j % size) + z * Math.floor(j / size))) / size + i * 1.35) /
        (3 + i);
  }
  for (let j = 0; j < heights.length; j++) {
    const right = j % size === size - 1 ? j - size + 1 : j + 1;
    data[4 * j] = T.MathUtils.clamp(128 + 850 * (heights[right] - heights[j]), 0, 255);
    data[4 * j + 1] = T.MathUtils.clamp(
      128 + 530 * (heights[(j + size) % heights.length] - heights[j]),
      0,
      255,
    );
    data[4 * j + 2] = T.MathUtils.clamp(128 + 116 * heights[j], 0, 255);
    data[4 * j + 3] = 255;
  }
  const field = new T.DataTexture(data, size, size);
  field.wrapS = field.wrapT = T.RepeatWrapping;
  field.generateMipmaps = true;
  field.minFilter = T.LinearMipMapLinearFilter;
  field.magFilter = T.LinearFilter;
  field.needsUpdate = true;
  return field;
}
export function bay(compact: boolean, env: { time: { value: number }; night: { value: number } }) {
  const water = new Reflector(new T.PlaneGeometry(500, 380), {
    textureWidth: compact ? 384 : 768,
    textureHeight: compact ? 384 : 448,
    clipBias: 0.002,
    multisample: 0,
  });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.678, -77);
  const mat = water.material as T.ShaderMaterial;
  const field = windField();
  const reflection = { value: 1 };
  Object.assign(mat.uniforms, env, {
    reflection,
    field: { value: field },
    moorings: { value: marina.map((v) => new T.Vector4().fromArray(v)) },
  });
  mat.vertexShader =
    "varying vec3 world;\n" +
    mat.vertexShader.replace(
      "vUv = textureMatrix",
      "world=(modelMatrix*vec4(position,1.)).xyz; vUv = textureMatrix",
    );
  mat.fragmentShader = `
  uniform sampler2D tDiffuse,field;
  uniform vec4 moorings[4];
  uniform float time,night,reflection;
  varying vec4 vUv;
  varying vec3 world;
  void main(){
   vec2 p=world.xz;
   vec3 eye=normalize(cameraPosition-world);
   vec3 swell=texture2D(field,p*vec2(.017,.025)+time*vec2(.003,.009)).rgb-.5;
   vec3 chop=texture2D(field,p*vec2(.058,.073)+time*vec2(-.012,.014)+.018*swell.rg).rgb-.5;
   vec3 capillary=texture2D(field,p.yx*vec2(.143,.25)+time*vec2(.017,.036)).rgb-.5;
   vec2 slope=swell.rg*.12+chop.rg*.093+capillary.gr*.058;
   vec3 normal=normalize(vec3(slope.x,1.,slope.y));
   float coast=min(51.+.85*sin(p.y*.125),max(2.5,-.195*p.y)+.88*sin(.19*p.y)+.88*max(0.,-p.y-22.));
   float depth=max(0.,p.x-coast);
   float shallows=1.-smoothstep(0.,17.,depth+2.*swell.b);
   float hull=100.;
   float cabin=0.;
   for(int i=0;i<4;i++){
     vec4 boat=moorings[i];
     vec2 q=p-boat.xy;
     float a=boat.w;
     q=mat2(cos(a),sin(a),-sin(a),cos(a))*q/boat.z;
     cabin+=exp(-abs(q.x+.43)*1.36-abs(q.y-1.)*.72);
     hull=min(hull,length((q+vec2(.19,0.))*vec2(.237,1.))-.73);
   }
   float contact=min(depth-1.4,hull);
   float fresnel=.052+.78*pow(max(0.,1.-dot(normal,eye)),4.);
   vec2 uv=vUv.xy/vUv.w;
   vec2 flow=vec2(dot(slope,vec2(eye.z,-eye.x)),dot(slope,eye.xz));
   vec2 warp=flow*vec2(.118,.408)*smoothstep(0.,.18,eye.y);
   vec3 reflected=mix(vec3(.75,.85,.95),vec3(.075,.126,.26),night);
   if(reflection>0.){
     vec3 captured=texture2D(tDiffuse,clamp(uv+warp,.001,.999)).rgb;
     reflected=mix(reflected,linearToOutputTexel(vec4(captured/(1.+captured*.58),1.)).rgb,reflection);
   }
   vec3 deep=mix(vec3(.038,.298,.413),vec3(.012,.082,.158),night);
   vec3 shelf=mix(vec3(.045,.531,.542),vec3(.015,.254,.317),night);
   vec3 col=mix(deep,shelf,shallows);
   col*=.94+.28*swell.b+.18*chop.b;
   col*=.68+.32*smoothstep(-.03,1.36,contact);
   col=mix(col,reflected,fresnel*(.93-.12*night));
   float spark=max(0.,dot(reflect(-eye,normal),normalize(vec3(.59,.19,-.81))));
   col+=vec3(.94,.83,.66)*(.28*pow(spark,920.)+.07*pow(spark,92.))*(1.-night);
   float lace=1.-smoothstep(.015,.23,abs(contact-.13-.24*chop.b-.4*swell.b));
   col+=mix(vec3(.4,.55,.55),vec3(.16,.26,.28),night)*lace*smoothstep(.05,.48,chop.b+capillary.b+.21);
   // Light pools follow the actual bollards on the curved quay and the four cabins.
   float pierZ=5.-4.*floor((5.-p.y)*.25+.5);
   float lightGap=abs(p.y-pierZ+.47*swell.x+.36*chop.b);
   float streak=exp(-1.22*lightGap*lightGap-.42*max(0.,depth-1.));
   float glitter=smoothstep(-.21,.38,.74*swell.x+chop.y+.76*capillary.x);
   col+=vec3(1.,.674,.302)*(streak*.32+cabin*.38)*glitter*night;
   col+=vec3(.108,.239,.284)*night*glitter*(.14+.33*shallows);
   col=mix(col,mix(vec3(.81,.88,.92),vec3(.15,.22,.38),night),.52*exp(-eye.y*18.));
   gl_FragColor=vec4(col,1.);
  }`;
  return { water, field, reflection };
}

// Rounded, fractured breakwater with continuous normals across the original UV seam.
export function boulder(detail: number) {
  const poly = new T.IcosahedronGeometry(1, detail);
  poly.deleteAttribute("uv");
  poly.deleteAttribute("normal");
  const geo = mergeVertices(poly);
  poly.dispose();
  const pos = geo.getAttribute("position");
  const uv = [];
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k),
      y = pos.getY(k),
      z = pos.getZ(k);
    const r =
      1 +
      0.16 * Math.sin(4 * x + 3 * z) * Math.cos(4 * y) +
      0.061 * Math.cos(8 * y + 11 * z) * Math.sin(12 * x);
    pos.setXYZ(k, x * r, Math.tanh(y * 1.34) * r, z * r);
    uv.push(0.5 + x * 0.39 - z * 0.25, y * 0.5 + z * 0.21);
  }
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// Stations from the teak transom to the raised bow. The rail and the
// hull share the same sheer line, including the taper over the foredeck.
const sheer = [
  [-3, 0.8, 0.08],
  [-2.55, 0.94, 0.08],
  [-1.8, 0.99, 0.09],
  [-0.6, 1.01, 0.11],
  [0.35, 0.99, 0.15],
  [1.12, 0.91, 0.21],
  [1.85, 0.77, 0.29],
  [2.5, 0.55, 0.36],
  [3.05, 0.295, 0.42],
  [3.56, 0.009, 0.49],
];

type Vertex = [number, number, number];

// Smooth along each strip while keeping hard edges between deck, chine
// and glazing. All four boats share one painted moulding and one glass mesh.
function mould() {
  const points: number[] = [],
    index: number[] = [];
  function strip(a: Vertex[], b: Vertex[]) {
    for (let i = 0; i < a.length; i++) {
      const v = points.length / 3;
      points.push(...a[i], ...b[i]);
      if (i) index.push(v - 2, v, v + 1, v - 2, v + 1, v - 1);
    }
  }
  function solid(rings: Vertex[][]) {
    const n = rings[0].length;
    for (let i = 0; i < n; i++)
      strip(
        rings.map((r) => r[i]),
        rings.map((r) => r[(i + 1) % n]),
      );
    for (const end of [0, rings.length - 1]) {
      const v = points.length / 3;
      for (const p of rings[end]) points.push(...p);
      for (let i = 1; i < n - 1; i++) {
        if (end) index.push(v, v + i + 1, v + i);
        else index.push(v, v + i, v + i + 1);
      }
    }
  }
  function geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
  }
  return { strip, solid, geometry };
}

function yachtGeometry() {
  const paint = mould(),
    glass = mould();
  paint.solid(
    sheer.map(([x, r, h]): Vertex[] => {
      const rake = Math.max(0, x - 1) * 0.29;
      return [
        [x, h, -r],
        [x - rake * 0.4, -0.36, -r * 0.946],
        [x - rake, -0.91, -r * 0.72],
        [x - rake, -1.11, 0],
        [x - rake, -0.91, r * 0.72],
        [x - rake * 0.4, -0.36, r * 0.946],
        [x, h, r],
      ];
    }),
  );

  // The windscreen leans back, following a narrower, arched roof.
  // Each cross section records the lower and upper corners on one side.
  function coachwork(mesh: ReturnType<typeof mould>, stations: number[][]) {
    mesh.solid(
      stations.map(([x, y, r, u, h, v]) => [
        [u, h, -v],
        [x, y, -r],
        [x, y, r],
        [u, h, v],
      ]),
    );
  }
  coachwork(paint, [
    [-2.15, 0, 0.8, -2.1, 0.39, 0.79],
    [-1.5, 0.02, 0.84, -1.49, 0.37, 0.817],
    [-0.26, 0.07, 0.839, -0.26, 0.36, 0.81],
    [0.93, 0.12, 0.77, 0.93, 0.39, 0.73],
    [1.56, 0.18, 0.65, 1.56, 0.424, 0.61],
    [2.1, 0.25, 0.49, 1.94, 0.425, 0.434],
  ]);
  coachwork(glass, [
    [-2.06, 0.36, 0.772, -2.19, 0.84, 0.708],
    [-1.45, 0.35, 0.794, -1.52, 0.888, 0.741],
    [-0.18, 0.345, 0.792, -0.25, 0.88, 0.734],
    [0.95, 0.37, 0.726, 0.53, 0.81, 0.677],
    [1.55, 0.4, 0.585, 0.94, 0.776, 0.59],
    [1.76, 0.41, 0.416, 1.08, 0.754, 0.414],
  ]);
  coachwork(paint, [
    [-2.72, 0.766, 0.688, -2.69, 0.82, 0.69],
    [-2.2, 0.825, 0.815, -2.16, 0.9, 0.8],
    [-1.5, 0.865, 0.833, -1.5, 0.961, 0.8],
    [-0.24, 0.858, 0.819, -0.24, 0.96, 0.793],
    [0.53, 0.793, 0.74, 0.53, 0.906, 0.71],
    [1.11, 0.738, 0.545, 1.08, 0.807, 0.539],
    [1.21, 0.735, 0.402, 1.19, 0.783, 0.388],
  ]);
  // Recessed dark ribbons above the waterline.
  for (const side of [-1, 1]) {
    const stations = [
      [-2.44, 0.955],
      [-1.8, 0.99],
      [-0.6, 1.01],
      [0.35, 0.99],
      [1.12, 0.91],
      [1.65, 0.81],
    ];
    const top = stations.map(([x, r]) => [x, -0.131 + 0.025 * x, side * r] as Vertex);
    const bottom = stations.map(
      ([x, r], i) =>
        [
          x + (i === 0 ? 0.122 : i === stations.length - 1 ? -0.22 : 0),
          -0.292 + 0.028 * x,
          side * (r + (i === stations.length - 1 ? 0.048 : -0.017)),
        ] as Vertex,
    );
    if (side < 0) glass.strip(top, bottom);
    else glass.strip(bottom, top);
  }
  return { body: paint.geometry(), glass: glass.geometry() };
}

export function yachts({ put, box, beam }: ReturnType<typeof kit>, m: Palette) {
  const { body, glass } = yachtGeometry();
  const ivory = 0xfffaf0,
    ink = 0x142d40;
  for (const [i, [x, z, size, a]] of marina.entries()) {
    const pt = (u: number, h: number, v: number) =>
      [
        x + size * (u * Math.cos(a) + v * Math.sin(a)),
        (h + 0.678) * size - 0.678,
        z + size * (v * Math.cos(a) - u * Math.sin(a)),
      ] as const;
    function rail(start: Vertex, end: Vertex, width: number, c = ivory, mat: T.Material = m.metal) {
      beam([...pt(...start)], [...pt(...end)], width * size, c, mat);
    }
    function deck(u: number, h: number, w: number, t: number, d: number, c = ivory, tilt = 0) {
      box(...pt(u, h, 0), w * size, t * size, d * size, c, m.metal, a, tilt);
    }
    put(
      body,
      m.metal,
      [ivory, 0xeae0cf, 0xf4f6ff, ivory][i],
      ...pt(0, 0, 0),
      size,
      size,
      size,
      0,
      a,
    );
    put(glass, m.mirror, ink, ...pt(0, 0, 0), size, size, size, 0, a);
    deck(-3.12, -0.456, 0.68, 0.096, 1.45);
    deck(-3.13, -0.384, 0.651, 0.052, 1.39, 0xb87545);
    deck(-2.75, 0.191, 0.33, 0.233, 1.27, 0xd4b59b);
    deck(-2.88, 0.33, 0.089, 0.214, 1.32);
    rail([-2.165, 0.72, -0.664], [-2.165, 0.72, 0.664], 0.053, 0xffcd88, m.panes);

    const flybridge = i % 2 === 0;
    for (const d of [-1, 1]) {
      // Aft buttresses, window mullions, cabin cove lighting and bow pulpit.
      rail([-1.84, 0.35, d * 0.798], [-2.27, 0.839, d * 0.748], 0.131);
      rail([0.59, 0.357, d * 0.753], [0.12, 0.862, d * 0.714], 0.052);
      rail([-1.74, 0.695, d * 0.789], [-1.15, 0.695, d * 0.789], 0.044, 0xffcf8f, m.panes);
      rail([-1.052, 0.694, d * 0.789], [0.087, 0.69, d * 0.769], 0.044, 0xffcf8f, m.panes);
      rail([-0.92, 0.36, d * 0.809], [-1.19, 0.88, d * 0.754], 0.048, ink);
      for (let j = 1; j < sheer.length; j++) {
        const [u, r, h] = sheer[j - 1],
          [v, s, k] = sheer[j];
        rail([u, h, d * r], [v, k, d * s], 0.042, i === 1 ? 0xb88655 : ink);
        rail([u, h + 0.23, d * r], [v, k + 0.23, d * s], 0.021);
        if (j % 2 === 1) rail([u, h, d * r], [u, h + 0.23, d * r], 0.024);
      }
      rail([3.56, 0.49, d * 0.009], [3.56, 0.72, d * 0.009], 0.022);
      if (flybridge) {
        rail([-0.76, 0.938, d * 0.55], [-1.34, 1.467, d * 0.538], 0.117);
        rail([0.461, 0.903, d * 0.533], [0.21, 1.165, d * 0.533], 0.046, ink);
      }
    }
    if (flybridge) {
      deck(-0.873, 1.462, 2.03, 0.086, 1.345, ivory, -0.036);
      deck(-0.27, 1.025, 0.97, 0.163, 1.023, ink, -0.05);
      deck(0.317, 1.033, 0.103, 0.368, 1.059, ink, 0.758);
    }
    const height = flybridge ? 1.5 : 0.947;
    rail([-0.95, height, 0], [-1.182, height + 0.43, 0], 0.084);
    rail([-1.15, height + 0.36, -0.35], [-1.15, height + 0.36, 0.35], 0.075);
    rail([-1.18, height + 0.41, 0], [-1.27, height + 0.779, 0], 0.031);
    deck(-1.572, height + 0.085, 0.317, 0.184, 0.297);
    rail([-1.262, height + 0.731, 0], [-1.27, height + 0.801, 0], 0.073, 0xffedb9, m.panes);
  }
}
