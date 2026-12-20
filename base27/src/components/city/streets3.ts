import * as T from "three";
import { kit } from "./architecture";
import type { Finishes as Palette } from "./finishes4";
import { heritageDoor } from "./heritage";
import { yachts } from "./waterfront";
import { point, plots, streetLength as END, zoneAt, isVenue } from "./road3";
import { berth } from "./Blocks";
import { frontage } from "./lens3";
import { completeEnvironment } from "./environmentCompletion";
import { addDistrictGateways } from "./districtGateways";
import { upperStoreys } from "./upper5";

// Metres along the curve and signed offset to the right of the pedestrian.
// A rigid building uses one frame. Kerbs and the quay follow the curve itself.
import roadSamples from "./roadSamples.json";
function frame(s: number) {
  const row=roadSamples[s+35];
  if(row) {
    const [x,z,yaw,c,t]=row;
    return {yaw,at:(d:number,y=0,ahead=0):[number,number,number]=>[x+d*c-ahead*t,y,z-d*t-ahead*c]};
  }
  const o = point(s),
    a = point(s - 0.1),
    b = point(s + 0.1);
  const yaw = Math.atan2(a.x - b.x, a.z - b.z);
  const c = Math.cos(yaw),
    t = Math.sin(yaw);
  const at = (d: number, y = 0, ahead = 0): [number, number, number] => [
    o.x + d * c - ahead * t,
    y,
    o.z - d * t - ahead * c,
  ];
  return { at, yaw };
}

const P = (s: number, d: number, y = 0) => frame(s).at(d, y);
const smooth = T.MathUtils.smoothstep;
// When the reserved waterside address is leased, wrap the existing coping
// and handrail around the new pier, keeping the camera centerline unchanged.
const piers = plots.filter(
  (p) => p.slug && !p.level && p.side < 0 && !isVenue(p.at) && zoneAt(p.at) === "waterfront",
);
const overPier = (s: number) => piers.some((p) => Math.abs(s - p.at) < 9);
function coast(s: number) {
  const shore = -27 + 16.5 * (smooth(s, 94, 136) - smooth(s, 228, 263));
  let extension = 0;
  for (const p of piers)
    extension = Math.max(extension, 8.5 * (1 - smooth(Math.abs(s - p.at), 7.6, 13.5)));
  // Widen the land behind the business waterfront without moving any
  // entrance or the pier. The industrial/aviation precincts continue inland.
  const business = 12.5 * smooth(s, 300, 350);
  const inland = 20 * smooth(s, 480, 515);
  return shore - extension - business - inland;
}
const brass = 0xc08b51,
  basalt = 0x303d42,
  shell = 0xffead3,
  sand = 0xe6c49c;
type Build = ReturnType<typeof kit>;

// Indexed ribbons have a single edge shared by neighbouring quads. The UVs
// are measured in metres, including corners, so the ground never slides.
function grid(
  stage: T.Group,
  mat: T.Material,
  rows: number,
  cols: number,
  vertex: (i: number, j: number) => number[],
) {
  const positions: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const [x, y, z, u, v] = vertex(i, j);
      positions.push(x, y, z);
      coords.push(u, v);
      if (i < rows && j < cols) {
        const a = i * (cols + 1) + j,
          b = a + cols + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, mat);
  mesh.receiveShadow = true;
  stage.add(mesh);
  return mesh;
}

function paving(stage: T.Group, m: Palette) {
  const from = -35,
    length = END + 90;
  // No bright lane markings. Broader, cooler stone and more open sky at the
  // corniche blend naturally into the shade of the near buildings.
  const colors: number[] = [];
  const blue = new T.Color(0xc2cad2),
    warm = new T.Color(0xf5e7cd);
  const tint = new T.Color(),concrete=new T.Color(0x999b92),ash=new T.Color(0x8d9ca6),ivory=new T.Color(0xe9d9bf);
  m.pavement.vertexColors = true;
  const floor = grid(stage, m.pavement, length, 24, (i, j) => {
    const s = i + from;
    const t = (j - 12) / 12;
    const inland = smooth(s, 477, 515) * 38;
    const edge = t < 0 ? -coast(s) : 28 + inland;
    const d = t * (9.4 + (edge - 9.4) * t * t);
    const [x, y, z] = P(s, d);
    const opening = smooth(s, 105, 128) - smooth(s, 224, 253);
    const width = 2.9 + smooth(s, 228, 248) * 2.58;
    const shade = smooth(Math.abs(d), width - 1, width + 5);
    const lift = (d < 0 ? 0.39 : 0.14) * opening;
    const variation =
      0.063 * Math.sin(0.48 * s + 0.115 * d) + 0.041 * Math.cos(0.19 * s - 0.47 * d);
    tint.copy(warm).lerp(blue, smooth(s, 89, 197) * 0.64 + 0.29 * shade);
    tint.multiplyScalar(1.08 + variation - shade * (0.47 - lift));
    const industry = smooth(s,493,516)-smooth(s,583,602);
    const airport = smooth(s,584,607)-smooth(s,632,651);
    const legal = smooth(s,636,657);
    tint.lerp(concrete,industry*.75);
    tint.lerp(ash,airport*.63);
    tint.lerp(ivory,legal*.58);
    colors.push(tint.r, tint.g, tint.b);
    return [x, y, z, x / 3.8, z / 3.8];
  });
  floor.geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  // Compute shared normals before slicing. Each patch has its own exact
  // draw range and bounds but references the original, unsplit GPU buffers.
  stage.remove(floor);
  const source=floor.geometry;
  for(let lo=0;lo<length;lo+=80){
    const hi=Math.min(length,lo+80);
    const tile=new T.BufferGeometry();
    for(const [key,attr] of Object.entries(source.attributes))tile.setAttribute(key,attr);
    tile.setIndex(source.index);
    tile.setDrawRange(lo*144,(hi-lo)*144);
    const positions=source.getAttribute("position");
    const bounds=new T.Box3(),pt=new T.Vector3();
    for(let i=lo*25;i<(hi+1)*25;i++)bounds.expandByPoint(pt.fromBufferAttribute(positions,i));
    tile.boundingBox=bounds;tile.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
    const patch=new T.Mesh(tile,m.pavement);patch.receiveShadow=true;stage.add(patch);
  }
  // Inlaid, flush stone bands define the small market street and keep the
  // central walking area continuous. They do not add raised obstacles.
  for(const side of [-1,1]){
    grid(stage,m.limestone,105,2,(i,j)=>{
      const s=i, d=side*(4.65+j*.095);
      return [...P(s,d,.006),s/1.45,j*.085];
    });
  }

  for (const sign of [-1, 1]) {
    grid(stage, m.limestone, length, 1, (i, j) => {
      const s = i + from,
        y = (sign < 0 ? j - 1 : -j) * 2.6;
      return [...P(s, sign < 0 ? coast(s) : 28 + smooth(s, 477, 515)*38, y), s / 3.3, y / 3.3];
    });
  }
  // A common surveyed shore for the old promenade, port junction and
  // business waterfront. Leave the 11.8-metre pier mouth at berth open.
  for (const [start,finish] of [[90,berth-6],[berth+6,492]]) {
    const span=finish-start;
    grid(stage,m.limestone,span,3,(i,j)=>{
      const s=start+i,[x,y,z]=P(s,coast(s)+.38+j*.91,.019);
      return [x,y,z,x/3.8,z/3.8];
    });
    grid(stage,m.marble,span,1,(i,j)=>{
      const s=start+i;return [...P(s,coast(s)+.38*j,.17),s/3.7,j*.1];
    });
    for(const edge of [0,1])grid(stage,m.marble,span,1,(i,j)=>{
      const s=start+i,y=.17*(edge?1-j:j);
      return [...P(s,coast(s)+.38*edge,y),s/3.7,y/3.7];
    });
  }

}

// Anchoring shadows local to each footprint remain at the door even when
// the moving sunlight's limited shadow atlas follows the next bend.
function footings(stage: T.Group) {
  const occupied = plots.filter((p) => (p.slug || zoneAt(p.at) === "towers") && !p.level);
  const shadow = new T.MeshBasicMaterial({
    color: 0x120d0a,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  });
  shadow.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 vFoot;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
       vFoot = (uv-.5)*vec2(12.6,10.6);`,
      );
    shader.fragmentShader =
      "varying vec2 vFoot;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `float g=length(max(vec2(0.),abs(vFoot)-vec2(4.16,3.16)));
       diffuseColor.a=(.37*exp(-1.81*g)+.34*exp(-9.*g))*(1.-smoothstep(1.42,2.06,g));
       #include <opaque_fragment>`,
      );
  };
  const base = new T.InstancedMesh(new T.PlaneGeometry(12.6, 10.6), shadow, occupied.length);
  const t = new T.Object3D();
  occupied.forEach((p, i) => {
    const { x, z, rotation } = frontage(p.at, p.side);
    const venue = isVenue(p.at);
    const depth = venue ? 3.43 : 3.16;
    t.scale.set(venue ? 1.486 : 1, depth / 3.16, 1);
    t.position.set(x - depth * Math.sin(rotation), 0.012, z - depth * Math.cos(rotation));
    t.rotation.set(-Math.PI / 2, 0, rotation);
    t.updateMatrix();
    base.setMatrixAt(i, t.matrix);
  });
  base.renderOrder = -1;
  stage.add(base);
}

// The door's swept forecourt must remain clear. Furniture is placed
// in the inter-building space (including the crown clearance of palms).
function clearAddress(s:number,d:number,radius:number){
  if (Math.abs(d)<3.6+radius) return false;
  return !plots.some(p=>(p.slug||zoneAt(p.at)==="towers")&&p.side===Math.sign(d)&&Math.abs(p.at-s)<(zoneAt(p.at)==="industrial"?11:7.4)+radius);
}
function furnitureAddress(s:number,d:number,radius:number){
  for(const shift of [0,-3,3,-6,6,-9,9])if(clearAddress(s+shift,d,radius))return s+shift;
}
function seat(k: Build, m: Palette, s: number, d: number) {
  const free = furnitureAddress(s,d,1.3);
  if(free===undefined)return;
  s=free;
  const { at, yaw } = frame(s),
    side = Math.sign(d);
  const [x, , z] = at(d);
  k.shadow(x, z, 3.18, 4.85);
  for (const a of [-0.92, 0.92]) {
    const [footX, , footZ] = at(d, 0, a);
    k.shadow(footX, footZ, 2.05, 0.94);
    k.box(...at(d, 0.051, a), 0.74, 0.102, 0.114, basalt, m.metal, yaw);
    k.box(...at(d, 0.412, a), 0.78, 0.078, 0.119, basalt, m.metal, yaw);
    for (const sign of [-1, 1])
      k.beam(
        at(d + 0.317 * sign, 0.063, a),
        at(d + 0.249 * sign, 0.413, a),
        0.084,
        basalt,
        m.metal,
      );
    k.box(...at(d + side * 0.32, 0.67, a), 0.06, 0.54, 0.08, brass, m.metal, yaw);
  }
  for (let i = 0; i < 6; i++)
    k.box(...at(d - 0.32 + i * 0.125, 0.47), 0.112, 0.074, 2.46, 0xcf915f, m.wood, yaw);
  for (const h of [0.73, 0.89])
    k.box(...at(d + side * 0.26, h), 0.072, 0.129, 2.46, 0xc48652, m.wood, yaw);
}

function planter(k: Build, m: Palette, s: number, d: number) {
  const free = furnitureAddress(s,d,1.45);
  if(free===undefined)return;
  s=free;
  const { at, yaw } = frame(s);
  const [x, , z] = at(d);
  k.shadow(x, z, 2.55, 4.1);
  k.box(...at(d, 0.034), 0.882, 0.074, 2.562, basalt, m.metal, yaw);
  k.box(...at(d, 0.271), 0.98, 0.416, 2.68, shell, m.marble, yaw);
  k.box(...at(d, 0.472), 1.008, 0.048, 2.709, sand, m.limestone, yaw);
  k.box(...at(d, 0.49), 0.79, 0.03, 2.5, 0x42342a, m.plaster, yaw);
  for (let i = 0; i < 11; i++) {
    const [u, , v] = at(d + Math.sin(i * 3) * 0.19, 0, i * 0.225 - 1.13);
    k.shrub(u, v, 0.5, 0.43 + 0.12 * Math.sin(s + i), i);
  }
  for (const sign of [-1, 1]) {
    k.put(
      m.spray,
      m.blossom,
      0xffd8de,
      ...at(d + 0.44 * sign, 0.581, -0.02),
      2.84,
      0.68,
      0.7,
      -0.24,
      yaw + (sign * Math.PI) / 2,
      0,
    );
  }
}

function lamp(k: Build, m: Palette, s: number, d: number, modern = false) {
  const free = furnitureAddress(s,d,0.35);
  if(free===undefined)return;
  s=free;
  const { at, yaw } = frame(s);
  const [x, , z] = at(d);
  k.shadow(x, z, 1.35, 1.35);
  k.put(k.cylinder, m.metal, basalt, x, 0.064, z, 0.158, 0.128, 0.158);
  k.put(k.cylinder, m.metal, basalt, x, 0.244, z, 0.11, 0.268, 0.11);
  if (modern) {
    // Recess a narrow frosted lens in the dark column.
    k.box(...at(d, 2.19), 0.132, 4.38, 0.161, basalt, m.metal, yaw);
    for (const sign of [-1, 1]) {
      k.box(...at(d, 3.39, sign * 0.081), 0.071, 1.73, 0.012, 0xffedcf, m.enamel, yaw);
      k.box(...at(d + sign * 0.064, 3.421), 0.021, 1.916, 0.189, 0xb9b6ab, m.metal, yaw);
    }
    k.glow(x, 3.435, z + 0.112, 0.73, 2.49);
    return;
  }
  k.put(k.cylinder, m.metal, basalt, x, 1.76, z, 0.061, 3.37, 0.061);
  for (const [y, r] of [
    [0.31, 0.15],
    [0.54, 0.11],
    [2.92, 0.09],
    [3.14, 0.23],
    [3.76, 0.29],
  ]) {
    k.put(k.cylinder, m.metal, brass, x, y, z, r, 0.071, r);
  }
  k.put(k.cylinder, m.enamel, 0xffefdc, x, 3.46, z, 0.106, 0.52, 0.106);
  for (const y of [3.184, 3.693, 3.727])
    k.box(...at(d, y), 0.37, 0.034, 0.37, basalt, m.metal, yaw);
  k.box(...at(d, 3.449), 0.321, 0.51, 0.321, 0xf5eee4, m.glass, yaw);
  for (const a of [-0.17, 0.17])
    for (const b of [-0.17, 0.17])
      k.box(...at(d + a, 3.45, b), 0.032, 0.62, 0.032, basalt, m.metal, yaw);
  k.put(k.sphere, m.metal, basalt, x, 3.81, z, 0.26, 0.15, 0.26);
  k.put(k.sphere, m.metal, brass, x, 4.01, z, 0.058, 0.12, 0.058);
  k.glow(x, 3.46, z + 0.22, 1.65, 1.65);
}

function gate(stage: T.Group, k: Build, m: Palette) {
  const { at, yaw } = frame(115);
  const r = 3.95,
    spring = 3.2;
  const profile = new T.Shape();
  profile.moveTo(-7.3, -0.05);
  profile.lineTo(-7.3, 8.4);
  profile.lineTo(7.3, 8.4);
  profile.lineTo(7.3, -0.05);
  profile.lineTo(r, -0.05);
  profile.lineTo(r, spring);
  profile.absarc(0, spring, r, 0, Math.PI, false);
  profile.lineTo(-r, -0.05);
  profile.closePath();
  const geo = new T.ExtrudeGeometry(profile, {
    depth: 2,
    bevelEnabled: false,
    curveSegments: 26,
  });
  const uv = geo.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.3, uv.getY(i) / 3.3);
  const wall = new T.Mesh(geo, m.limestone);
  wall.position.set(...at(0, 0, 1));
  wall.rotation.y = yaw;
  wall.castShadow = wall.receiveShadow = true;
  stage.add(wall);
  k.box(...at(0, 8.42), 14.9, 0.21, 2.34, shell, m.stucco, yaw);
  for (let i = -7; i <= 7; i++) {
    k.box(...at(i, 8.91), 0.65, 0.82, 2.01, sand, m.limestone, yaw);
    k.box(...at(i, 9.34), 0.56, 0.12, 1.93, shell, m.stucco, yaw);
  }
  for (const side of [-1, 1]) {
    k.box(...at(side * 7, 4.51), 2.25, 9.02, 3.12, sand, m.limestone, yaw);
    for (const y of [0.31, 3.18, 8.25, 9.06])
      k.box(...at(side * 7, y), 2.55, 0.24, 3.4, shell, m.stucco, yaw);
    k.box(...at(side * (r + 0.19), spring / 2), 0.42, spring, 2.21, shell, m.stucco, yaw);
    k.box(...at(side * (r + 0.19), spring), 0.72, 0.24, 2.43, sand, m.marble, yaw);
    for (const face of [-1.06, 1.06]) {
      for (let i = 0; i < 16; i++) {
        const step = Math.PI / 32,
          a = (i + 0.5) * step;
        k.box(
          ...at(side * 4.15 * Math.cos(a), spring + 4.15 * Math.sin(a), face),
          0.44,
          0.397,
          0.23,
          i % 2 ? shell : sand,
          m.stucco,
          yaw,
          side * a,
        );
      }
    }
    lamp(k, m, 112.9, 5.14 * side);
    const [x, , z] = at(side * 4.8, 0, -1.41);
    for (const n of [-1, 1]) {
      k.put(k.cylinder, m.metal, basalt, x + n * 0.3, 0.09, z, 0.16, 0.16, 0.16);
      k.put(k.cylinder, m.enamel, shell, x + n * 0.3, 0.18, z, 0.135, 0.034, 0.135);
    }
    k.glow(x, 0.38, z + 0.22, 2.21, 2.36);
    k.glow(x, 2.03, z + 0.26, 2.17, 5.1);
    k.put(
      m.spray,
      m.blossom,
      0xffe6dc,
      ...at(5.89 * side, 7.83, -1.63),
      4.65,
      3.78,
      1,
      0,
      yaw,
      0.13 * side,
    );
    k.put(
      m.spray,
      m.blossom,
      0xfbead7,
      ...at(6.54 * side, 5.78, -1.69),
      2.09,
      3.83,
      1,
      0,
      yaw,
      -0.38 * side,
    );
  }
}

export function oldTown(stage: T.Group, k: Build, m: Palette, entranceOnly = false) {
  // Recessed side streets between the freestanding shopfronts. The timber
  // bays project from the plaster, with an actual shadow gap behind each.
  for (const side of [-1, 1]) {
    for (let i = 0; i < (entranceOnly ? 4 : 13); i++) {
      const s = i * 9.8 - 10 + 1.5 * side,
        { at, yaw } = frame(s);
      const rows = 2 + ((i + (side > 0 ? 1 : 0)) % 3),
        h = 3.3 * rows + 3.45;
      const face = 15.45 + .89 * Math.sin(i * 7 + side);
      const finish = [0xf5e9d4,0xe6d1b6,0xfff2df,0xdcc4a6][(i+rows)%4];
      const timber = [0x4e6a59,0x73523a,0x684638,0x536b74,0x8b6346][(i+rows)%5];
      const length=9.8+.27*Math.sin(i*3.9+side);
      const stone=0xe5d0b1;
      // Close the distant view through adjoining structures with a recessed
      // masonry service wall, leaving each traditional side alley legible.
      k.box(...at(side*(face+4.7),2.75),2.8,5.5,11.5,finish,m.stucco,yaw);
      k.box(...at(side*(face+4.7),5.55),3.04,.17,11.68,stone,m.limestone,yaw);

      k.box(...at(side * (face + 3.4), h / 2), 6.8, h, length, finish, m.stucco, yaw);
      k.box(...at(side * (face + 3.4), h), 7.1, 0.23, length+.16, stone, m.limestone, yaw);
      k.box(...at(side * (face + 3.4), 0.58), 7.12, 1.16, length+.04, stone, m.limestone, yaw);
      // Coral-rubble masonry is exposed at street level. Thin plaster string
      // courses and individual footing stones vary with the house age.
      const exposed = i%4===1?1.85:1.12;
      k.box(...at(side*(face-.035),exposed*.5),.10,exposed,length-.11,[0xe1ceb2,0xd2b99a,0xe7d8be][i%3],m.limestone,yaw);
      k.box(...at(side*(face-.095),exposed+.045),.16,.09,length+.03,finish,m.stucco,yaw);
      for(let level=0;level<rows;level++){
        const y=3.45+level*3.3;
        k.box(...at(side*(face-.04),y),.14,.105,length-.12,stone,m.limestone,yaw);
      }
      // Parapet silhouettes: roof terraces, stepped coping and stone vents.
      if(i%3===0){
        for(let vent=-3;vent<=3;vent++){
          k.box(...at(side*(face-.02),h+.28,vent*1.22),.38,.57,.78,finish,m.stucco,yaw);
          k.box(...at(side*(face-.02),h+.59,vent*1.22),.53,.11,.89,stone,m.limestone,yaw);
        }
      }else{
        k.box(...at(side*(face-.03),h+.29),.26,.58,length,finish,m.stucco,yaw);
        k.box(...at(side*(face-.03),h+.60),.39,.105,length+.14,stone,m.limestone,yaw);
      }
      for(const a of [-length*.48,length*.48]){
        k.box(...at(side*(face-.055),h/2,a),.19,h,.22,stone,m.limestone,yaw);
      }
      for (const a of (i%3===2?[-2.85,0,2.85]:[-2.35,1.75])) {
        // Double leaf joinery and a deep lintel in the alleys between shops.
        k.box(...at(side * (face - 0.05), 1.56, a), 0.2, 3.12, 2.05, timber, m.wood, yaw);
        k.box(...at(side*(face-.18),2.97,a),.20,.18,2.24,0xb5a184,m.limestone,yaw);
        k.box(...at(side * (face - 0.18), 0.056, a), 0.58, 0.112, 2.3, sand, m.limestone, yaw);
        k.box(...at(side * (face - 0.194), 3.14, a), 0.356, 0.162, 2.452, sand, m.limestone, yaw);
        for (const sign of [-1, 1]) {
          k.box(
            ...at(side * (face - 0.161), 1.55, a + sign * 1.051),
            0.219,
            3.11,
            0.162,
            sand,
            m.limestone,
            yaw,
          );
          const u = a + sign * 0.47;
          k.box(...at(side * (face - 0.151), 1.538, u), 0.054, 2.87, 0.914, 0xb68761, m.wood, yaw);
          for (const y of [0.738, 1.562, 2.383]) {
            k.box(...at(side * (face - 0.18), y, u), 0.042, 0.708, 0.726, timber, m.wood, yaw);
            k.box(...at(side*(face-.21),y,u),.038,.58,.59,0x946d48,m.wood,yaw);
            for(const v of [-.24,.24])k.box(...at(side*(face-.24),y,u+v),.024,.55,.035,timber,m.wood,yaw);
          }
          k.box(
            ...at(side * (face - 0.214), 1.471, a + sign * 0.139),
            0.067,
            0.239,
            0.037,
            brass,
            m.metal,
            yaw,
          );
        }
        if(i%4===1&&a<0){
          // Canvas awning on a recessed souq doorway: supported by timber
          // braces, free of branding and outside the main walking route.
          const canopy=0x9b8061;
          k.box(...at(side*(face-.87),3.52,a),1.62,.075,2.23,canopy,m.linen,yaw);
          k.box(...at(side*(face-1.69),3.43,a),.10,.18,2.23,canopy,m.linen,yaw);
          for(const u of [-.96,.96]){
            k.beam(at(side*(face-.12),3.12,a+u),at(side*(face-1.52),3.50,a+u),.075,timber,m.wood);
            k.beam(at(side*(face-.08),3.55,a+u),at(side*(face-1.7),3.55,a+u),.053,timber,m.wood);
          }
          for(let j=-2;j<=2;j++)k.box(...at(side*(face-1.72),3.40,a+j*.42),.055,.24,.20,0xbb9b73,m.linen,yaw);
          // Small timber stand and woven-like clay jars sit under shade.
          k.box(...at(side*(face-.91),.48,a+1.54),.64,.89,.73,timber,m.wood,yaw);
          k.box(...at(side*(face-.91),.95,a+1.54),.79,.13,.85,0xb38e68,m.wood,yaw);
          for(const u of [1.32,1.73]){
            const [x,y,z]=at(side*(face-.91),1.13,a+u);
            k.put(k.sphere,m.limestone,0xc19162,x,y,z,.18,.24,.18);
            k.put(k.cylinder,m.wood,0x815638,x,y+.16,z,.095,.08,.095);
          }
        }
        for (let level = 0; level < rows; level++) {
          const mid = 5.1 + level * 3.3;
          k.box(...at(side * (face - 0.31), mid, a), 0.79, 2.83, 2.84, timber, m.wood, yaw);
          const tone = m.windowTypes[(i + level + 3 + (side > 0 ? 1 : 0)) % 6];
          k.box(...at(side * (face - 0.734), mid, a), 0.094, 2.81, 2.81, tone, m.rawshan, yaw);
          for (const sign of [-1, 1])
            k.box(
              ...at(side * (face - 0.46), mid + sign * 1.415, a),
              1.06,
              0.115,
              3.06,
              timber,
              m.wood,
              yaw,
            );
          // Real raised rim shutters, crossbars and corbels over the carved
          // bay texture, giving readable depth under grazing illumination.
          for(const u of [-1.32,0,1.32]){
            k.box(...at(side*(face-.812),mid,a+u),.08,2.73,.061,timber,m.wood,yaw);
          }
          for(const y of [-1.06,-.54,.67,1.18])k.box(...at(side*(face-.818),mid+y,a),.08,.047,2.72,timber,m.wood,yaw);
          for(const u of [-.96,.96])k.beam(at(side*(face-.18),mid-1.82,a+u),at(side*(face-.86),mid-1.39,a+u),.105,timber,m.wood);
          if (level === 0 && (i % 2 === 0 || a > 0))
            k.put(
              m.spray,
              m.blossom,
              0xffe5ce,
              ...at(side * (face - 0.951), mid - 1.65, a),
              3.61,
              2.08,
              1,
              0,
              yaw - (side * Math.PI) / 2,
            );
        }
      }
    }
  }
  if (entranceOnly) return;
  const blank = plots.find((p) => !p.slug && !p.level && p.at < 115);
  if (blank) {
    const { at, yaw } = frame(blank.at);
    const door = new T.Group();
    door.position.set(...at(8.9 * blank.side));
    door.rotation.y = yaw - (blank.side * Math.PI) / 2;
    stage.add(door);
    const local = kit(door, m);
    local.box(0, 3.23, -2.85, 7.5, 6.46, 5.7, shell, m.stucco);
    local.box(0, 6.49, -2.85, 7.82, 0.24, 5.95, sand, m.limestone);
    for (const x of [-2.72, 2.72]) {
      local.box(x, 3.1, 0.06, 0.37, 6.2, 0.31, sand, m.limestone);
      local.box(x, 5.91, 0.12, 0.59, 0.24, 0.47, shell, m.stucco);
    }
    heritageDoor(local, m, 0, 0, 1, true);
    local.finish();
  }
  for (const [s, side] of [
    [3, -1],
    [23, 1],
    [34, -1],
    [44, 1],
    [54, -1],
    [65, 1],
    [74, -1],
    [82, 1],
    [94, -1],
    [104, 1],
  ]) {
    lamp(k, m, s, side * 6.9);
    planter(k, m, s - 2.15, side * 7.8);
    if (s % 2 === 0) seat(k, m, s - 2.14, side * 8.45);
  }
  for (const [s, d] of [
    [6, -9],
    [32, 8.7],
    [72, 9],
    [108, 9],
  ]) {
    const free = furnitureAddress(s,d,2.6);
    if(free===undefined)continue;
    const [x, , z] = P(free, d);
    k.palm(x, z, 5.8 + 0.5 * Math.sin(s));
  }
  gate(stage, k, m);
}

function promenade(stage: T.Group, k: Build, m: Palette) {
  for (let s = 90; s < 492; s++) {
    if(s>=berth-6&&s<berth+6)continue;
    const a = coast(s) + 0.19,
      b = coast(s + 1) + 0.19;
    for (const h of [0.44, 0.68, 0.91, 1.14])
      k.beam(
        P(s, a, h),
        P(s + 1, b, h),
        h === 1.14 ? 0.071 : 0.022,
        h === 1.14 ? brass : 0x849da4,
        m.metal,
      );
    if (s % 2 === 0 || s < 126 || (s > 230 && s < 284)) {
      k.beam(P(s, a, 0.15), P(s, a, 1.14), 0.057, basalt, m.metal);
      k.put(k.cylinder, m.metal, 0x888784, ...P(s, a, 0.183), 0.105, 0.048, 0.105);
      k.put(k.cylinder, m.metal, 0x9b9a97, ...P(s, a, 1.078), 0.054, 0.048, 0.054);
    }
  }
  for (let i = 0; i < 7; i++) {
    const s = 127 + i * 16,
      [x, , z] = P(s, -5.72);
    if (overPier(s)) continue;
    k.palm(x, z, 5.95 + 0.38 * Math.cos(s));
    const { yaw } = frame(s);
    for (const turn of [0, 1, 2, 3, 4, 5]) {
      const a = yaw + (turn * Math.PI) / 3;
      k.put(
        m.spray,
        m.blossom,
        turn % 2 ? 0xfdecce : 0xd0aeaa,
        x + 1.34 * Math.sin(a),
        0.475,
        z + 1.34 * Math.cos(a),
        1.77,
        0.58,
        0.78,
        -0.42,
        a,
        0.06 * Math.sin(s * turn),
      );
    }
    for (const d of [-1.32, 1.32]) k.glow(x + d, 0.43, z + 0.11, 0.89, 0.46);
    const pole = s + (i === 0 ? 3.23 : 4.86);
    if (!overPier(pole)) lamp(k, m, pole, -6.31);
    if (i < 6 && !overPier(s + 8)) seat(k, m, s + 8, -5.61);
  }
  for (const s of [130, 150, 170, 190, 210, 230]) {
    if(clearAddress(s,6.7,2.0))planter(k, m, s, 6.7);
    if(clearAddress(s+2.4,7.14,1.3))lamp(k, m, s + 2.4, 7.14);
    if(clearAddress(s,10.75,2.6)){
      const [x, , z] = P(s, 10.75);
      k.palm(x, z, 5.89);
    }
  }
  // Tensioned shade membranes, alternating high and low corners. All their
  // supports stay on the waterside, leaving the route and the signs clear.
  const canvas = new T.MeshStandardMaterial({
    color: 0xffead6,
    map: m.stucco.map,
    normalMap: m.stucco.normalMap,
    normalScale: new T.Vector2(0.11, 0.11),
    roughness: 0.9,
    side: T.DoubleSide,
  });
  canvas.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 vCanvas;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vCanvas = uv;
    `,
      );
    shader.fragmentShader =
      "varying vec2 vCanvas;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec2 q=vCanvas;
      float rib=abs(fract(q.y*4.+.5)-.5);
      float shadow=(1.-smoothstep(0.,.024,rib))*(1.-smoothstep(.6,.96,q.x));
      float seam=smoothstep(.966,.998,abs(q.y))+1.-smoothstep(.005,.028,q.x);
      outgoingLight *= 1.-shadow*.35-min(seam,.9)*.4;
      float glow = .36*exp(-4.*q.x)*exp(-q.y*q.y*2.2);
      outgoingLight += glow*vec3(1.,.53,.22);
      #include <opaque_fragment>
    `,
      );
  };
  const sail = plots.find((p) => p.face === "sail" && !p.slug);
  const mast = new T.CylinderGeometry(0.61, 1, 1, 10);
  function outrigger(a: number[], b: number[], width: number) {
    const foot = new T.Vector3().fromArray(a);
    const axis = new T.Vector3().fromArray(b).sub(foot);
    const length = axis.length();
    const mid = foot.clone().addScaledVector(axis, 0.5);
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize());
    const angle = new T.Euler().setFromQuaternion(q);
    const paint = 0xdedacc;
    k.put(
      mast,
      m.metal,
      paint,
      mid.x,
      mid.y,
      mid.z,
      width,
      length,
      width,
      angle.x,
      angle.y,
      angle.z,
    );
    k.put(k.sphere, m.metal, basalt, b[0], b[1], b[2], width * 0.798, width * 0.798, width * 0.798);
    if (a[1] === 0) {
      k.put(
        k.cylinder,
        m.metal,
        basalt,
        foot.x,
        0.066,
        foot.z,
        width * 1.564,
        0.132,
        width * 1.564,
      );
      k.shadow(foot.x, foot.z, 0.93, 0.91);
    }
  }
  for (const center of [135, 167, ...(sail ? [sail.at] : []), 215]) {
    if (overPier(center)) continue;
    const span = center === sail?.at ? 7.2 : 5.6;
    const peak = P(center, -1.44, 7.27);
    const base = P(center, -5.9, 5.4);
    for (const sign of [-1, 1]) {
      const end = center + sign * span;
      const joint = P(end, -6.2, 6);
      const footing = P(end, -6.92, 0);
      outrigger(footing, joint, 0.091);
      k.beam(joint, peak, 0.023, basalt, m.metal);
      k.beam(joint, P(end + sign * 0.707, -7.08, 0.077), 0.02, 0x8a9698, m.metal);
      k.beam(joint, base, 0.021, basalt, m.metal);
    }
    outrigger(P(center, -7, 0), base, 0.127);
    outrigger(base, peak, 0.096);
    const fabric = grid(stage, canvas, 16, 8, (i, j) => {
      const t = i / 8 - 1,
        v = j / 8;
      const d = -6.2 + 4.76 * v + 0.3 * (1 - t * t) * (1 - v);
      const h = 5.4 + 0.6 * t * t + (1.87 - 0.6 * t * t) * v - 1.5 * v * (1 - v);
      return [...P(center + t * span * (1 - v), d, h), v, t];
    });
    fabric.castShadow = true;
  }
  for (let s = 132; s <= 232; s += 12.5) {
    const { at, yaw } = frame(s),
      h = 5.61 + 1.32 * Math.sin(s);
    k.box(...at(21.5, h / 2), 7.9, h, 14.85, shell, m.stucco, yaw);
    k.box(...at(21.5, h), 8.71, 0.22, 15.24, sand, m.marble, yaw);
    for (const a of [-4.75, -1.6, 1.6, 4.75]) {
      k.box(...at(17.47, 1.92, a), 0.15, 3.84, 2.71, 0x354858, m.mirror, yaw);
      k.box(...at(17.30, 2.02, a - 1.41), 0.55, 4.03, 0.31, sand, m.marble, yaw);
      k.box(...at(17.28, 3.91, a), 0.26, 0.067, 2.71, 0xffd6a8, m.warm, yaw);
    }
  }
}

function bay(k: Build, m: Palette) {
  // The mosque stands over the water on piles, with a turquoise drum,
  // shallow secondary cupolas and a separate, double-balconied minaret.
  const x = -88,
    z = -241;
  k.box(x, 0.74, z, 27, 0.65, 19.2, shell, m.limestone);
  for (let i = -4; i <= 4; i++) {
    for (const a of [-8.5, 8.5]) {
      k.put(k.cylinder, m.plaster, shell, x + i * 3, -0.15, z + a, 0.44, 1.9, 0.44);
      k.put(k.cylinder, m.plaster, shell, x + i * 3, 3.12, z + a, 0.22, 4.22, 0.22);
      if (i % 2 === 0) k.put(k.sphere, m.stucco, shell, x + i * 3, 5.6, z + a, 1.01, 0.86, 1.01);
    }
  }
  k.box(x, 5.27, z, 26.4, 0.62, 18.6, shell, m.stucco);
  k.box(x, 5.11, z, 26.48, 0.12, 18.64, 0xffd693, m.warm);
  k.box(x, 0.96, z, 27.1, 0.11, 19.34, 0xffcf8a, m.warm);
  for (let i = -3; i <= 3; i++) {
    k.box(x + i * 2.42, 3.13, z + 6.77, 1.65, 3.33, 0.11, 0xe8b480, m.enamel);
    k.box(x + i * 2.42, 3.13, z + 6.85, 0.13, 3.33, 0.09, 0x8c6c55, m.metal);
  }
  k.box(x, 3.87, z, 18.4, 5.86, 13.4, shell, m.stucco);
  k.put(k.cylinder, m.stucco, shell, x, 7, z, 5.75, 2.15, 5.75);
  const dome = new T.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  k.put(dome, m.metal, 0x419f9b, x, 8, z, 5.56, 5.07, 5.56);
  for (const y of [6.43, 7.91]) k.put(k.cylinder, m.marble, shell, x, y, z, 5.92, 0.186, 5.92);
  for (let j = 0; j < 28; j++) {
    const a = (j * Math.PI) / 14;
    k.box(
      x + Math.sin(a) * 5.741,
      7.159,
      z + Math.cos(a) * 5.741,
      0.495,
      1.026,
      0.092,
      0xf8c581,
      m.enamel,
      a,
    );
  }
  for (let j = -4; j < 4; j++) {
    const u = x + 1.5 + j * 3;
    const arch = (t: number) => [u + 1.421 * Math.cos(t), 3.694 + 1.319 * Math.sin(t), z + 8.48];
    for (let p = 0; p < 7; p++)
      k.beam(arch((p * Math.PI) / 7), arch(((p + 1) * Math.PI) / 7), 0.232, shell, m.stucco);
  }
  k.put(k.cylinder, m.metal, brass, x, 13.4, z, 0.11, 2.1, 0.11);
  const mx = x + 10.4;
  k.put(k.cylinder, m.stucco, shell, mx, 14, z, 0.73, 18.1, 0.73);
  for (const h of [13.1, 20.32]) {
    k.put(k.cylinder, m.stucco, shell, mx, h, z, 1.54, 0.83, 1.54);
    k.put(k.cylinder, m.limestone, sand, mx, h - 0.51, z, 1.235, 0.237, 1.235);
    k.put(k.cylinder, m.metal, brass, mx, h + 1.164, z, 1.475, 0.089, 1.475);
    for (let j = 0; j < 14; j++) {
      const a = (j * Math.PI) / 7;
      k.box(
        mx + Math.sin(a) * 1.416,
        h + 0.822,
        z + Math.cos(a) * 1.416,
        0.073,
        0.694,
        0.071,
        shell,
        m.stucco,
        a,
      );
    }
    k.put(k.cylinder, m.warm, 0xfff9d9, mx, h + 0.49, z, 1.54, 0.17, 1.54);
  }
  k.put(k.sphere, m.metal, 0x218482, mx, 23.5, z, 0.85, 1.75, 0.85);
  k.put(k.cylinder, m.metal, brass, mx, 25.6, z, 0.07, 1.9, 0.07);

  // A freestanding, curved sail truss with an open centre out on the jetty.
  const foot = [-57, 0.48, -191],
    tip = [-62.4, 13.4, -194.7];
  k.box(-61, -0.06, -195, 14, 1.14, 10, shell, m.limestone);
  k.beam(foot, tip, 0.34, shell, m.plaster);
  k.beam(tip, [-66, 0.55, -198], 0.26, shell, m.plaster);
  for (let i = 0; i < 18; i++) {
    const edge = (t: number) => [
      -66 + t * 3.6 - Math.sin(t * Math.PI) * 2.91,
      0.55 + 12.85 * t,
      -198 + 3.3 * t,
    ];
    k.beam(edge(i / 18), edge((i + 1) / 18), 0.26, shell, m.plaster);
    if (i % 2 === 0)
      k.beam(
        edge(i / 18),
        [-57 - (5.4 * i) / 18, 0.48 + (12.92 * i) / 18, -191 - (3.7 * i) / 18],
        0.093,
        shell,
        m.plaster,
      );
  }
}

function plaza(k: Build, m: Palette) {
  // The ramps remain at grade. Steps are confined to the sides, between
  // entrances. The two wings splay apart at the arrival from the corniche.
  for (const side of [-1, 1]) {
    for (const s of [
      ...(side === 1 ? [239] : []),
      ...plots
        .filter((p) => zoneAt(p.at) === "towers" && p.side === side && !p.level)
        .map((p) => p.at + 10.5),
    ]) {
      const { at, yaw } = frame(s);
      const length = s === 239 ? 7.1 : 6.37;
      for (let i = 0; i < 4; i++) {
        const rise = 0.155 * (1 + i);
        k.box(
          ...at((10.25 + i * 0.27) * side, rise / 2),
          4.76 - i * 0.54,
          rise,
          length,
          i % 2 ? 0xcac2bb : 0xf5e8d2,
          m.marble,
          yaw,
        );
        k.box(
          ...at((7.861 + i * 0.54) * side, rise - 0.045),
          0.039,
          0.024,
          length - 0.2,
          0x796b5b,
          m.metal,
          yaw,
        );
      }
      if (clearAddress(s,12.26*side,2.15) && (s === 239 || (s > 257 + extension && s < 349 + extension && Math.floor(s) % 2 === 1))) {
        const [x, , z] = at(12.26 * side, 0.04, 1.54);
        k.palm(x, z, 5.77 + Math.cos(s) * 0.34);
      }
      lamp(k, m, s - 2.27, side * 7.38, true);
      planter(k, m, s + 1.49, side * 7.11);
      if (s !== 239) seat(k, m, s - 0.92, side * 7.11);
    }
  }
  // A second, offset skyline is visible between the occupied towers.
  // Vary crowns and shafts instead of scaling the same façade vertically.
  function tower(s: number, d: number, w: number, h: number, n: number) {
    const { at, yaw } = frame(s);
    const tint = [0x416779, 0x3f565d, 0x747270, 0x52748a][n % 4];
    const trim = n % 2 ? 0x978373 : 0xa4b6bf;
    const r = w / 2;
    k.box(...at(d, h / 2), w, h, w, tint, m.curtain, yaw);
    if (n % 3 === 0) {
      const glassHeight = h * 0.82;
      k.box(...at(d, glassHeight / 2, r), w * 0.6, glassHeight, w * 0.29, tint, m.curtain, yaw);
      for (let y = 3.1; y < glassHeight; y += 3.1)
        k.box(...at(d, y, r), w * 0.662, 0.244, w * 0.328, 0xb4ae9d, m.marble, yaw);
    }
    if (n % 3 === 1) {
      for (const sign of [-1, 1])
        k.box(...at(d + sign * r, h / 2 + 0.648), 0.716, h + 1.296, 1.19, 0xd3c1a7, m.marble, yaw);
      k.box(...at(d, h + 1.154), w + 0.716, 0.284, 1.19, 0xd3c1a7, m.marble, yaw);
    }
    for (let y = 2.25; y < h; y += 3.12)
      k.box(...at(d, y), w + 0.21, 0.22, w + 0.21, trim, m.metal, yaw);
    for (const sign of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        const u = r * i * 0.49;
        k.box(...at(d + r * sign, h / 2, u), 0.25, h, 0.11, trim, m.metal, yaw);
        k.box(...at(d + u, h / 2, r * sign), 0.11, h, 0.25, trim, m.metal, yaw);
      }
    }
    k.box(...at(d, h), w + 0.21, 0.21, w + 0.21, trim, m.metal, yaw);
    if (n % 3 === 2) {
      for (let i = 0; i < 4; i++)
        k.box(
          ...at(d, h + 0.469 * i),
          w * (1 - 0.08 * i),
          0.442,
          w * (1 - 0.08 * i),
          trim,
          m.metal,
          yaw,
        );
      k.put(k.cylinder, m.metal, trim, ...at(d, h + 3.8), 0.051, 5.68, 0.051, 0, yaw);
    }
    if (n % 2 === 0) k.box(...at(d, h + 1.41), w * 0.75, 2.84, w * 0.75, tint, m.mirror, yaw);
  }
  for (let i = 0; i < 6; i++) {
    tower(253 + extension + i * 22, i === 0 ? -23.1 : -21.5, 9.9, 31 + ((37 * i) % 44), i);
    tower(256 + extension + i * 22, 21.75, 10.2, 37 + ((27 * i) % 42), 11 - i);
  }
  tower(360 + extension, -33, 12, 46, 2);
  tower(360 + extension - 9, 36, 15, 59, 5);
  const end = frame(360 + extension + 13);
  for (let i = 0; i < 5; i++) {
    const w = 17 - i * 3.3,
      d = 43 + i * 0.87,
      y = 9 + 18 * i;
    k.box(...end.at(d, y), w, 18, w, 0x4a6576, m.curtain, end.yaw);
    for (const side of [-1, 1]) {
      k.beam(
        end.at(d + (side * w) / 2, y - 9, -w / 2),
        end.at(d + 0.87 + (side * (w - 3.3)) / 2, y + 9, -(w - 3.3) / 2),
        0.27,
        brass,
        m.metal,
      );
    }
    for (let j = 0; j < 6; j++)
      k.box(...end.at(d, y + 8.9 - j * 3), w + 0.16, 0.14, w + 0.16, 0xc6cfd2, m.metal, end.yaw);
  }
  k.beam(end.at(46.48, 90), end.at(46.48, 111), 0.32, 0xb8cbd2, m.metal);
}

export function addStreet(stage:T.Group,m:Palette){
  for(const _ of streetStages(stage,m)){ /* offline assembly */ }
}
export function* streetStages(stage: T.Group, m: Palette) {
  paving(stage, m);
  yield;
  footings(stage);
  // Per-district batches allow frustum culling behind the pedestrian.
  yield;
  const balad = kit(stage, m);
  oldTown(stage, balad, m);
  // Seven original strings now terminate on permanently grounded, slender
  // bronze columns in the gaps between storefronts. These surveyed pairs
  // keep the poles clear of the entrances, existing lanterns and the arch.
  yield;
  const anchors = [[17,21],[23,32],[42,42],[53,63],[72,76],[93,90],[105,107]];
  const anchorHeight=8;
  for (const [index, [left,right]] of anchors.entries()) {
    const string=new T.Group();
    string.name=`heritage-string:${index+1}`;
    stage.add(string);
    const k=kit(string,m);
    const endpoints=[P(left,-5.65,anchorHeight),P(right,5.65,anchorHeight)];
    for(const [x,y,z] of endpoints){
      k.shadow(x,z,.93,.93);
      k.put(k.cylinder,m.limestone,0xc5ab86,x,.19,z,.29,.38,.29);
      k.put(k.cylinder,m.metal,brass,x,.42,z,.152,.11,.152);
      k.put(k.cylinder,m.metal,basalt,x,4.04,z,.105,7.46,.105);
      k.put(k.cylinder,m.metal,brass,x,7.91,z,.145,.28,.145);
      k.put(k.cylinder,m.metal,basalt,x,7.99,z,.174,.09,.174);
      k.put(k.sphere,m.metal,brass,x,y+.15,z,.16,.16,.16);
    }
    const a=new T.Vector3(...endpoints[0]),b=new T.Vector3(...endpoints[1]);
    const sag=index%2===0?1.38:1.18;
    const curve=(t:number)=>a.clone().lerp(b,t).add(new T.Vector3(0,-4*sag*t*(1-t),0));
    // Resample the parabolic cable by arc length so bulb spacing stays even
    // across both straight and diagonal runs.
    const points=Array.from({length:65},(_,i)=>curve(i/64));
    const lengths=[0];
    for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+points[i].distanceTo(points[i-1]));
    const total=lengths[lengths.length-1],segments=Math.ceil(total/.68);
    for(let i=0;i<segments;i++){
      const sample=(t:number)=>{
        const distance=t*total;
        let j=1;
        while(j<lengths.length-1&&lengths[j]<distance)j++;
        return points[j-1].clone().lerp(points[j],(distance-lengths[j-1])/(lengths[j]-lengths[j-1]));
      };
      const start=sample(i/segments),end=sample((i+1)/segments);
      k.beam(start.toArray(),end.toArray(),.022,0x614428,m.metal);
      const {x,y,z}=sample((i+.5)/segments);
      k.put(k.cylinder,m.metal,0x45372d,x,y-.041,z,.032,.083,.032);
      k.put(k.sphere,m.warm,0xffeed1,x,y-.123,z,.046,.062,.046);
      if(i%2===0)k.glow(x,y-.12,z,.52,.51);
    }
    k.finish();
  }
  balad.finish();

  yield;
  const sea = kit(stage, m);
  promenade(stage, sea, m);
  bay(sea, m);
  // Waterfront gardens between the junction and business district.
  // Low limestone islands occupy only the outer promenade, away from the
  // pier opening and the stadium camera itinerary.
  for(const s of [289,308,329,352]) {
    const d=coast(s)+9.2;
    const {at,yaw}=frame(s);
    sea.box(...at(d,.075),4.7,.15,7.6,0xdac6a7,m.marble,yaw);
    sea.box(...at(d,.32),3.75,.45,6.65,0xc5b195,m.limestone,yaw);
    sea.box(...at(d,.56),3.45,.045,6.32,0x5a6245,m.stucco,yaw);
    for(let j=0;j<11;j++) {
      const [x,,z]=at(d+.94*Math.sin(j*2.4),0,(j-5)*.53);
      sea.shrub(x,z,.59,.67+(j%3)*.1,j+s);
    }
    for(const a of [-3.8,3.8]){
      sea.box(...at(d,.43,a),2.85,.17,.66,0x9c7250,m.wood,yaw);
      for(const x of [-.93,.93])sea.box(...at(d+x,.24,a),.19,.48,.49,0x8f8679,m.limestone,yaw);
    }
    for(const a of [-2.9,2.9]){
      sea.box(...at(d+2.2,.47,a),.14,.94,.14,0x525e61,m.metal,yaw);
      sea.box(...at(d+2.2,.94,a),.15,.081,.15,0xffd3a1,m.warm,yaw);
    }
  }
  // Additional promenade furniture and low landscaped overlooks where the
  // former shoreline ended abruptly behind the tower facades.
  for(const s of [252,264,284,296,309,322,337,351,367,382,397,412,428,444,460,476,489]){
    if(Math.abs(s-berth)<9)continue;
    const shore=coast(s);
    lamp(sea,m,s,shore+2.05,true);
    seat(sea,m,s+3.9,shore+2.23);
    const [x,,z]=P(s+1.5,shore+4.62);
    sea.palm(x,z,4.9+Math.sin(s)*.45);
    // Real raised planted base below the palms.
    sea.put(sea.cylinder,m.limestone,0xbda88f,x,.18,z,1.23,.36,1.23);
    sea.put(sea.cylinder,m.stucco,0x554d37,x,.37,z,1.14,.04,1.14);
    for(let j=0;j<6;j++)sea.shrub(x+Math.cos(j*Math.PI/3)*.78,z+Math.sin(j*Math.PI/3)*.78,.39,.49,j+s);
  }
  // Port approach landscape made from physical paving and planters. The
  // central surveyed walking and pier camera path remains entirely clear.
  for(const s of [247,262,278,294,307,322]){
    const d=13.5;
    if(s===278||s===294)continue; // stadium/pier junction
    planter(sea,m,s,d);lamp(sea,m,s+2.7,d,true);
  }
  sea.finish();

  const moorings = new T.Group();
  moorings.position.set(-46, 0.19, -231);
  moorings.rotation.y = Math.PI;
  stage.add(moorings);
  const boats = kit(moorings, m);
  yachts(boats, m);
  boats.finish();

  // Rebalance the vacant MB Noor address as a neutral glazed lobby with
  // the existing tower silhouette, no second branded fascia or project stop.
  for(const plot of plots.filter(p=>!p.slug&&zoneAt(p.at)==="towers")){
    const root=new T.Group(),pos=frontage(plot.at,plot.side);
    root.name="unoccupied-office";
    root.position.set(pos.x,0,pos.z);root.rotation.y=pos.rotation;
    stage.add(root);
    const k=kit(root,m), frame=0x7b898a, stone=0xc9ba9f;
    k.box(0,.07,-3.175,8.3,.14,6.35,stone,m.marble);
    k.box(0,1.79,-3.175,8.3,3.58,6.35,0x52646d,m.curtain);
    k.box(0,4.93,-3.175,8.3,2.7,6.35,frame,m.curtain);
    k.box(0,3.62,.075,8.38,.18,.27,stone,m.marble);
    k.box(0,6.22,.085,8.36,.15,.28,stone,m.marble);
    for(const x of [-4.05,-2.8,-1.4,0,1.4,2.8,4.05]){
      k.box(x,1.79,.05,.09,3.58,.13,frame,m.metal);
      k.box(x,4.92,.13,.09,2.56,.13,frame,m.metal);
    }
    upperStoreys(k,m,plot,6.28,0x52646d,frame,0xc9b997,3);
    k.finish();
  }
  yield;
  const towers = kit(stage, m);
  plaza(towers, m);
  towers.finish();

  yield;
  addDistrictGateways(stage, m);
  yield;
  completeEnvironment(stage,m);
}

import {extension} from "./Blocks";
