import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { kit, Palette } from "./architecture";

export const edge = (z: number) =>
  Math.min(
    51 + 0.85 * Math.sin(z * 0.125),
    Math.max(2.5, -0.195 * z) + Math.sin(z * 0.19) * 0.88 + Math.max(0, -z - 22) * 0.88,
  );
const marina = [
  [18.5, -30, 1, 0.085],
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

// Cross sections from the transom through the raised bow.
function hull() {
  const points: number[] = [],
    index: number[] = [];
  const profile = [
    [-3, 0.84, 0.18],
    [-2.36, 1, 0.18],
    [-0.38, 1.02, 0.21],
    [1, 0.9, 0.28],
    [2.32, 0.54, 0.39],
    [3.06, 0.24, 0.48],
    [3.56, 0.009, 0.55],
  ];
  for (const [i, [x, r, y]] of profile.entries()) {
    const base = points.length / 3;
    for (const [j, [k, h]] of [
      [-1, y],
      [-0.97, -0.18],
      [-0.77, -0.64],
      [0, -1.18],
      [0.77, -0.64],
      [0.97, -0.18],
      [1, y],
    ].entries()) {
      points.push(x + (h < 0 && x > 1 ? h * 0.76 : 0), h, k * r);
      const v = base + j;
      if (i && j) index.push(v - 8, v - 1, v, v - 8, v, v - 7);
    }
    if (i) index.push(base - 7, base - 1, base, base - 1, base + 6, base);
  }
  const bow = (profile.length - 1) * 7;
  for (let j = 1; j < 6; j++) index.push(0, j, j + 1, bow, bow + 1 + j, bow + j);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
export function yachts({ put, box, beam }: ReturnType<typeof kit>, m: Palette) {
  const body = hull();
  const ivory = 0xfff7e7,
    ink = 0x183142;
  for (const [x, z, size, a] of marina) {
    const pt = (u: number, h: number, v: number) =>
      [
        x + size * (u * Math.cos(a) + v * Math.sin(a)),
        (h + 0.678) * size - 0.678,
        z + size * (v * Math.cos(a) - u * Math.sin(a)),
      ] as const;
    function part(
      u: number,
      h: number,
      v: number,
      w: number,
      l: number,
      d: number,
      c = ivory,
      mat: T.Material = m.metal,
      tilt = 0,
    ) {
      box(...pt(u, h, v), w * size, l * size, d * size, c, mat, a, tilt);
    }
    function rail(
      u: number,
      h: number,
      v: number,
      b: number,
      t: number,
      w: number,
      r = 0.025,
      c = ivory,
    ) {
      beam([...pt(u, h, v)], [...pt(b, t, w)], r * size, c, m.metal);
    }
    put(body, m.metal, ivory, ...pt(0, 0, 0), size, size, size, 0, a);
    part(-0.42, 0.33, 0, 3.6, 0.38, 1.52);
    part(-0.52, 0.655, 0, 3.03, 0.37, 1.47, ink, m.mirror);
    part(1.05, 0.645, 0, 0.36, 0.51, 1.46, ink, m.mirror, 0.83);
    part(-0.62, 0.885, 0, 3.52, 0.096, 1.61);
    part(-0.52, 0.774, 0, 2.98, 0.041, 1.487, 0xffda9a, m.panes);
    part(-1.3, 1.956, 0, 0.075, 0.089, 0.097, 0xffffff, m.lamp);
    part(-0.71, 1.01, 0, 1.69, 0.19, 1.03, ink, m.mirror);
    part(-0.79, 1.14, 0, 2.11, 0.1, 1.2);
    part(-2.91, -0.15, 0, 0.78, 0.09, 1.45, 0xbb8755, m.wood);
    rail(-1.1, 1.14, 0, -1.3, 1.94, 0, 0.065);
    rail(-1.58, 1.74, 0, -0.92, 1.74, 0, 0.092);
    for (const d of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        part(-1.64 + 0.69 * j, -0.089, d * 0.996, 0.46, 0.118, 0.039, ink, m.mirror);
        rail(-1.88 + j * 0.87, 0.47, d * 0.754, -2 + j * 0.86, 0.86, d * 0.754, 0.045);
      }
      for (const [u, v, b, w] of [
        [-2.95, 0.81, -1, 0.96],
        [-1, 0.96, 1, 0.85],
        [1, 0.85, 2.4, 0.45],
        [2.4, 0.45, 3.49, 0],
      ]) {
        const h = 0.19 + Math.max(0, u) * 0.095,
          t = 0.19 + Math.max(0, b) * 0.095;
        rail(u, h, d * v, b, t, d * w, 0.044, ink);
        rail(u, h, d * v, u, h + 0.28, d * v, 0.023);
        rail(u, h + 0.28, d * v, b, t + 0.28, d * w);
      }
    }
  }
}
