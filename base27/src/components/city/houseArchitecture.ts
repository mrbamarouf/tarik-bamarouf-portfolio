import * as T from "three";
import type { Loader } from "./textureLoader";
import type { HouseTarget } from "./houseEngine";
import { doorX, entries, hallEye, hallZ, houseRooms, landing, smooth } from "./houseRoute";

// Architectural camera mapping. p is a point in metres, st is measured in the
// source plate, q is the depth in the *source* camera. Keeping q through the
// rasterizer makes oblique floors, vaults and reveals perspective correct.
type Point = [number, number, number];
type Pixel = [number, number];
type Rect = [number, number, number, number];
type Face = [Point, Point, Point, Point];
type Light = {
  night: { value: number };
  wet: { value: number };
  flash: { value: number };
  clouds: { value: number };
};
const tint = () => ({
  night: { value: 0 },
  wet: { value: 0 },
  flash: { value: 0 },
  clouds: { value: 0 },
});
function surface(texture: T.Texture, light: Light, outdoor = false, stone = false) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      plate: { value: texture },
      ...light,
      outdoor: { value: Number(outdoor) },
      stone: { value: Number(stone) },
    },
    vertexShader: `
      attribute vec3 photograph;
      attribute float shade;
      varying vec3 uvq;
      varying float brightness;
      varying vec3 pos;
      void main(){
        uvq=photograph;brightness=shade;
        vec4 world=modelMatrix*vec4(position,1.);
        pos=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      uniform sampler2D plate;
      uniform float night,wet,flash,clouds,outdoor,stone;
      varying vec3 uvq,pos;
      varying float brightness;
      void main(){
        vec3 c=texture2D(plate,uvq.xy/uvq.z).rgb;
        if(stone>.5 && outdoor>.5){
          vec2 uv=uvq.xy/uvq.z;
          float border=smoothstep(.33,.477,abs(uv.x-.5));
          vec3 paving=texture2D(plate,vec2(.23+.54*uv.x,uv.y)).rgb;
          c=mix(c,paving,border*smoothstep(1.,4.5,abs(cameraPosition.x)));
        }
        float warm=smoothstep(.055,.51,c.r-c.b)*smoothstep(.1,.76,c.r);
        float dusk=night*mix(.24,1.,outdoor);
        vec3 shade=mix(vec3(1.),vec3(.21,.31,.57),dusk*(1.-warm));
        shade+=vec3(.30,.14,.03)*warm*dusk;
        c*=shade*(1.-clouds*.19*outdoor)+vec3(.24,.32,.48)*flash*outdoor;
        if(stone>.5){
          vec3 v=normalize(cameraPosition-pos);
          float fresnel=pow(1.-abs(v.y),3.);
          float gloss=mix(.14,.55,wet*outdoor);
          c*=1.-wet*.24*outdoor;
          c+=vec3(.45,.51,.64)*fresnel*gloss*(1.-night*.66);
          for(int i=-1;i<=1;i++){
            float a=abs(pos.x-(float(i)*12.7+0.32))+.08*sin(31.*pos.z);
            c+=vec3(1.,.56,.15)*exp(-a*a*3.4)*fresnel*gloss*(.26+.54*night);
          }
        }
        gl_FragColor=vec4(c*brightness,1.);
        #include <colorspace_fragment>
      }`,
  });
}

class Masonry {
  points: number[] = [];
  coords: number[] = [];
  shades: number[] = [];
  indices: number[] = [];
  constructor(
    readonly material: T.Material,
    readonly width = 1672,
    readonly height = 941,
  ) {}
  corner(p: Point, uv: Pixel, q = 1, light = 1) {
    this.points.push(...p);
    this.coords.push((q * uv[0]) / this.width, q * (1 - uv[1] / this.height), q);
    this.shades.push(light);
  }
  face(pts: Face, rect: Rect, light = 1, depths?: number[]) {
    const [l, t, r, b] = rect;
    this.patch(
      pts,
      [
        [l, t],
        [r, t],
        [r, b],
        [l, b],
      ],
      light,
      depths,
    );
  }
  patch(pts: Face, pixels: Pixel[], light = 1, depths?: number[]) {
    const start = this.points.length / 3;
    pts.forEach((p, i) => this.corner(p, pixels[i], depths?.[i] ?? 1, light));
    this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  wall(x: number, y: number, z: number, w: number, h: number, rect: Rect, light = 1) {
    this.face(
      [
        [x, y + h, z],
        [x + w, y + h, z],
        [x + w, y, z],
        [x, y, z],
      ],
      rect,
      light,
    );
  }
  flush(parent: T.Object3D, name: string) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute("photograph", new T.Float32BufferAttribute(this.coords, 3));
    g.setAttribute("shade", new T.Float32BufferAttribute(this.shades, 1));
    g.setIndex(this.indices);
    const mesh = new T.Mesh(g, this.material);
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
}
const court = (x: number, y: number, d: number): Point => [
  ((x - 836) * d) / 1e3,
  4.5 + ((470.5 - y) * d) / 1e3,
  -d,
];
const hall = (x: number, y: number, d: number): Point => [
  ((x - 836) * d) / 1e3,
  hallEye + ((470.5 - y) * d) / 1e3,
  hallZ - d,
];
type MapPoint = typeof court;
function sheet(b: Masonry, mapper: MapPoint, rect: Rect, d: number, uv = rect, light = 1) {
  const [l, t, r, bt] = rect;
  b.face([mapper(l, t, d), mapper(r, t, d), mapper(r, bt, d), mapper(l, bt, d)], uv, light);
}
function project(b: Masonry, mapper: MapPoint, pts: Point[], light = 1) {
  b.patch(
    pts.map((p) => mapper(...p)) as Face,
    pts.map(([x, y]) => [x, y]),
    light,
    pts.map((p) => p[2]),
  );
}
function boundary(mapper: MapPoint, rect: Rect, d: number) {
  return new T.Box3().setFromPoints([
    new T.Vector3(...mapper(rect[0], rect[1], d)),
    new T.Vector3(...mapper(rect[2], rect[3], d)),
  ]);
}
// Pierced pointed arch with a continuous stone reveal.
function arch(
  b: Masonry,
  map: MapPoint,
  l: number,
  r: number,
  top: number,
  crown: number,
  spring: number,
  base: number,
  d: number,
  thickness: number,
  stone: Rect,
) {
  const profile = (u: number): Pixel => [
    l + (r - l) * u,
    crown + (spring - crown) * (1 - Math.sqrt(1 - Math.pow(Math.abs(2 * u - 1), 1.34))),
  ];
  const behind = (p: Point): Point => [p[0], p[1], p[2] - thickness];
  function reveal(a: Pixel, c: Pixel) {
    const p = map(...a, d),
      q = map(...c, d);
    b.face([p, q, behind(q), behind(p)], stone, 0.66);
  }
  for (let i = 0; i < 28; i++) {
    const a = profile(i / 28),
      c = profile((i + 1) / 28);
    project(b, map, [
      [a[0], top, d],
      [c[0], top, d],
      [...c, d],
      [...a, d],
    ]);
    reveal(a, c);
  }
  for (const x of [l, r]) reveal([x, spring], [x, base]);
}
export function buildHouse(scene: T.Scene, loader: Loader, interiorLoader: Loader) {
  const light = tint(),
    textures: T.Texture[] = [];
  function map(name: string, source = loader) {
    const t = source.load("/walk/house/" + name + ".webp");
    textures.push(t);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
    return t;
  }
  const plaza = map("court"),
    diwan = map("diwan", interiorLoader),
    suite = map("suites", interiorLoader),
    wood = map("joinery"),
    garden = map("canopy");
  const front = new Masonry(surface(plaza, light, true)),
    paving = new Masonry(surface(plaza, light, true, true));
  const lanes = new Masonry(surface(map("lanes"), light, true), 1536, 1024);
  const arcade = new Masonry(surface(map("rawshan-garden"), light, true), 1536, 1024);
  const palms = new Masonry(surface(garden, light, true), 863, 1823);
  const walls = new Masonry(surface(diwan, light)),
    floor = new Masonry(surface(diwan, light, false, true));
  const doors = surface(wood, light, true);
  const outside = new T.Group(),
    inside = new T.Group();
  outside.name = "Garden and twin portals";
  inside.name = "Grand atrium";
  scene.add(outside, inside);
  const targets = {} as Record<HouseTarget, T.Box3>;
  sheet(palms, court, [-2e3, -3300, 3700, 350], 62, [-1032, -965, 1910, 737]);
  sheet(palms, court, [-90, -1490, 1762, 226], 49, [-46, 0, 909, 759]);
  for (const side of [-1, 1]) {
    const outer = side * 17.42;
    const edge = outer + side * 14;
    arcade.wall(Math.min(outer, edge), -0.025, -20.98, 14, 9.87, [2, 2, 1534, 1021], 0.88);
    for (let j = 0; j < 3; j++) {
      const z = -21 + j * 12;
      arcade.face(
        [
          [edge, 9.845, z],
          [edge, 9.845, z + 12],
          [edge, -0.025, z + 12],
          [edge, -0.025, z],
        ],
        [4, 2, 1530, 1020],
        0.84,
      );
    }
    for (const dx of [2, 7, 12]) {
      const x = outer + side * dx;
      arcade.wall(x - 1.61, 4.51, -20.47, 3.22, 5.33, [550, 2, 1001, 568], 0.92);
      for (const u of [x - 1.61, x + 1.61])
        arcade.face(
          [
            [u, 9.84, -20.48],
            [u, 9.84, -21],
            [u, 4.51, -21],
            [u, 4.51, -20.48],
          ],
          [550, 2, 615, 567],
          0.62,
        );
      arcade.face(
        [
          [x - 1.61, 4.51, -20.47],
          [x + 1.61, 4.51, -20.47],
          [x + 1.61, 4.51, -21],
          [x - 1.61, 4.51, -21],
        ],
        [550, 466, 1001, 546],
        0.41,
      );
    }
    for (const x of [outer, side < 0 ? -9.81 : 9.67]) {
      const top = x === outer ? 9.6 : 8.1;
      front.face(
        [
          [x, top, -20.85],
          [x, top, -23.4],
          [x, 0, -23.4],
          [x, 0, -20.85],
        ],
        [59, 242, 88, 680],
        0.72,
      );
    }
  }
  for (const [l, r] of [
    [301, 502],
    [1200, 1378],
  ]) {
    const start = l < 400 ? 357 : 1214,
      end = l < 400 ? 490 : 1310;
    // Trace the crown against the sky instead of retaining a rectangular
    // band of the baked sky above a tree.
    const palmTop = l < 400 ? [218, 211, 194, 204, 190, 228] : [301, 279, 315, 260, 240, 231];
    const band = (end - start) / 5;
    for (let i = 0; i < 5; i++) {
      const x = start + i * band;
      project(front, court, [
        [x, palmTop[i], 21.53],
        [x + band, palmTop[i + 1], 21.53],
        [x + band, 699, 21.53],
        [x, 699, 21.53],
      ]);
    }
    front.wall(l < 400 ? -10.4 : 7.6, 0, -22.48, 3.2, 8.12, [start, 223, end, 695]);
  }
  for (const right of [false, true]) {
    const id = right ? "city" : "classic";
    const [a, l, r, e] = right ? [1300, 1384, 1586, 1672] : [0, 102, 290, 366];
    const d = 20.85;
    sheet(front, court, [a, 188, l, 698], d);
    sheet(front, court, [r, 188, e, 698], d);
    arch(front, court, l, r, 188, 385, 513, 698, d, 0.85, [57, 503, 72, 661]);
    const offset = right ? 768 : 0;
    const deep = 25;
    const x0 = court(l, 695, d)[0],
      x1 = court(r, 695, d)[0];
    const c = (l + r) / 2;
    const mid = court(c, 0, deep)[0];
    const u = offset + 384;
    const xLeft = Math.min(mid - 2.65, x0 - 0.18),
      xRight = Math.max(mid + 2.65, x1 + 0.18);
    const height = 7.68;
    lanes.wall(xLeft, -0.04, -deep, mid - xLeft, height, [offset + 2, 2, u, 915]);
    lanes.wall(mid, -0.04, -deep, xRight - mid, height, [u, 2, offset + 766, 915]);
    for (const [x, end] of [
      [x0, xLeft],
      [x1, xRight],
    ]) {
      arcade.face(
        [
          [x, height, -21.69],
          [end, height, -deep],
          [end, 0, -deep],
          [x, 0, -21.69],
        ],
        [351, 3, 1180, 1020],
        0.89,
      );
    }
    lanes.face(
      [
        [xLeft, height, -deep],
        [xRight, height, -deep],
        [x1, height, -21.69],
        [x0, height, -21.69],
      ],
      [offset + 5, 5, offset + 760, 382],
    );
    lanes.face(
      [
        [xLeft, 2e-3, -deep],
        [xRight, 2e-3, -deep],
        [x1, 2e-3, -21.69],
        [x0, 2e-3, -21.69],
      ],
      [offset + 32, 885, offset + 736, 1021],
    );
    const sign: Rect = right ? [1357, 266, 1604, 335] : [91, 260, 325, 335];
    sheet(front, court, sign, d - 0.085);
    targets[(id + "-sign") as HouseTarget] = boundary(court, sign, d - 0.085);
    targets[(id + "-building") as HouseTarget] = boundary(court, [a, 202, e, 690], d);
  }
  targets["house-building"] = boundary(court, [462, 208, 1240, 650], 21.5);
  targets["house-sign"] = boundary(court, [757, 650, 966, 750], 14.93);
  // Relief bays, eaves, hinged walnut door leaves and independent stone steps.
  const facade = 21.5;
  sheet(front, court, [470, 204, 1277, 273], 20.92);
  sheet(front, court, [479, 232, 1226, 530], facade);
  sheet(front, court, [479, 530, 750, 646], facade);
  sheet(front, court, [816, 530, 1226, 684], facade);
  sheet(front, court, [750, 626, 816, 684], facade);
  for (const [l, r] of [
    [490, 710],
    [723, 987],
    [1e3, 1217],
  ]) {
    const n = l === 723 ? 4 : 5;
    for (let k = 0; k < n; k++) {
      const a = l + ((r - l) * k) / n,
        b = l + ((r - l) * (k + 1)) / n,
        t = l === 723 ? 294 : 335;
      sheet(front, court, [a + 4, t, b - 4, 446], facade - 0.074);
      for (const u of [a + 4, b - 4])
        project(
          front,
          court,
          [
            [u, t, facade],
            [u, t, facade - 0.074],
            [u, 446, facade - 0.074],
            [u, 446, facade],
          ],
          0.74,
        );
    }
  }
  for (const x of [782, 933]) {
    project(front, court, [
      [x - 64, 485, 20.28],
      [x, 464, 21.43],
      [x + 64, 485, 20.28],
      [x, 496, 20.28],
    ]);
    sheet(front, court, [x - 62, 485, x + 62, 501], 20.28);
    project(
      front,
      court,
      [
        [x - 62, 501, 20.28],
        [x + 62, 501, 20.28],
        [x + 54, 503, 21.5],
        [x - 54, 503, 21.5],
      ],
      0.74,
    );
  }
  const hinges: T.Group[] = [];
  for (const center of [doorX, (933 - 836) * 0.0215]) {
    for (const side of [-1, 1]) {
      const hinge = new T.Group();
      hinge.position.set(center + 0.71 * side, landing, -21.48);
      outside.add(hinge);
      const leaf = new Masonry(doors, 1024, 1536);
      const x = side < 0 ? 0 : -0.712;
      leaf.wall(x, 0, 0, 0.712, 2.07, side < 0 ? [1, 2, 512, 1533] : [512, 2, 1023, 1533], 0.68);
      const end = x + (side < 0 ? 0.712 : 0);
      leaf.face(
        [
          [end, 2.07, 0],
          [end, 2.07, -0.052],
          [end, 0, -0.052],
          [end, 0, 0],
        ],
        [2, 4, 40, 1530],
        0.55,
      );
      leaf.flush(hinge, "Carved walnut leaf");
      if (center === doorX) hinges.push(hinge);
    }
  }
  for (const center of [doorX, 2.08]) {
    const l = center - 1.22,
      r = center + 1.22;
    for (let i = 0; i < 8; i++) {
      const z = -18.56 - i * 0.307,
        h = (landing * (i + 1)) / 8;
      front.wall(l, h - landing / 8, z, r - l, landing / 8, [727, 638, 801, 643], 0.88);
      front.face(
        [
          [l, h, z - 0.307],
          [r, h, z - 0.307],
          [r, h, z],
          [l, h, z],
        ],
        [725, 631, 802, 636],
        1.08,
      );
    }
    front.face(
      [
        [l, landing, -21.55],
        [r, landing, -21.55],
        [r, landing, -21],
        [l, landing, -21],
      ],
      [724, 631, 801, 636],
    );
    for (const x of [l, r]) {
      for (const edge of [x - 0.065, x + 0.065])
        front.face(
          [
            [edge, 0.46, -18.46],
            [edge, landing + 0.43, -21.42],
            [edge, 0.01, -21.42],
            [edge, 0.01, -18.46],
          ],
          [676, 651, 692, 680],
        );
      front.face(
        [
          [x - 0.065, 0.46, -18.46],
          [x + 0.065, 0.46, -18.46],
          [x + 0.065, landing + 0.43, -21.42],
          [x - 0.065, landing + 0.43, -21.42],
        ],
        [732, 631, 742, 669],
      );
      front.wall(x - 0.065, 0, -18.46, 0.13, 0.46, [676, 651, 692, 680]);
    }
  }
  for (const [l, r] of [
    [340, 642],
    [1054, 1355],
  ]) {
    const hedgeHeight = court(l, 668, 17.32)[1];
    const farHeight = court(l, 584, 19.97)[1];
    const left = court(l, 668, 17.32)[0],
      right = court(r, 668, 17.32)[0];
    // Closed returns keep the planting beds solid as the camera rounds them.
    front.face(
      [
        [left, hedgeHeight, -20.15],
        [right, hedgeHeight, -20.15],
        [right, hedgeHeight, -17.32],
        [left, hedgeHeight, -17.32],
      ],
      [363, 724, 638, 670],
      0.92,
    );
    for (const u of [l, r]) {
      const x = court(u, 730, 17.32)[0];
      front.face(
        [
          [x, hedgeHeight, -20.15],
          [x, hedgeHeight, -17.32],
          [x, 0, -17.32],
          [x, 0, -20.15],
        ],
        [388, 672, 546, 726],
        0.77,
      );
      const back = court(u, 690, 19.97)[0];
      front.face(
        [
          [back, farHeight, -21.51],
          [back, farHeight, -19.97],
          [back, 0, -19.97],
          [back, 0, -21.51],
        ],
        [389, 604, 472, 684],
        0.79,
      );
    }
    sheet(front, court, [l, 584, r, 696], 19.97);
    sheet(front, court, [l, 668, r, 731], 17.32);
  }
  const outline = [
    [641, 768],
    [641, 736],
    [680, 725],
    [700, 686],
    [768, 685],
    [768, 663],
    [943, 663],
    [943, 684],
    [1018, 694],
    [1077, 732],
    [1080, 773],
  ];
  for (let i = 1; i < outline.length; i++) {
    const [x, t] = outline[i - 1],
      [r, y] = outline[i];
    project(front, court, [
      [x, t, 14.93],
      [r, y, 14.93],
      [r, 773, 14.93],
      [x, 773, 14.93],
    ]);
  }
  for (const u of [641, 1080]) {
    const [x] = court(u, 773, 14.93);
    front.face(
      [
        [x, 0.48, -14.93],
        [x, 0.48, -15.73],
        [x, 0, -15.73],
        [x, 0, -14.93],
      ],
      [651, 737, 690, 771],
    );
  }
  // Cap and return the flower bed behind the brass inscription.
  const x0 = court(641, 773, 14.93)[0],
    x1 = court(1080, 773, 14.93)[0];
  front.face(
    [
      [x0, 0.48, -15.73],
      [x1, 0.48, -15.73],
      [x1, 0.48, -14.93],
      [x0, 0.48, -14.93],
    ],
    [343, 671, 636, 729],
  );
  front.wall(x0, 0, -15.73, x1 - x0, 0.48, [343, 671, 636, 729]);
  const pavingD = (y: number) => 4500 / (y - 470.5);
  const slabs = (batch: Masonry, y: number, v: number, uv: Rect) => {
    const a = pavingD(y),
      b = pavingD(v);
    batch.face([court(0, y, a), court(1672, y, a), court(1672, v, b), court(0, v, b)], uv, 1, [
      a,
      a,
      b,
      b,
    ]);
  };
  for (let row = 0; row < 12; row++)
    for (let col = -5; col < 5; col++) {
      const x = col * 7.6,
        z = -31 + row * 3;
      paving.face(
        [
          [x, -0.014, z],
          [x + 7.6, -0.014, z],
          [x + 7.6, -0.014, z + 3],
          [x, -0.014, z + 3],
        ],
        [col % 2 ? 1250 : 400, row % 2 ? 940 : 784, col % 2 ? 400 : 1250, row % 2 ? 784 : 940],
        0.97,
      );
    }
  slabs(paving, 610, 775, [395, 779, 1350, 930]);
  slabs(paving, 775, 941, [0, 775, 1672, 941]);
  slabs(palms, 941, 2370, [1, 1145, 862, 1822]);
  arcade.flush(outside, "Garden arcade");
  lanes.flush(outside, "Gallery and Al-Balad lanes");
  front.flush(outside, "Courtyard masonry, portals and planted beds");
  paving.flush(outside, "Wet paving");
  palms.flush(outside, "Date palms and garden");
  // Floor and vault share a single perspective calibration at the atrium stop.
  const wallX = 3.78,
    ceiling = hallEye + 2.917,
    far = 9.2;
  const rearL = 836 - (wallX * 1e3) / far,
    rearR = 1672 - rearL;
  const marble: Rect = [463, 565, 485, 615];
  const axis = (x: number, y: number, d: number): Pixel => [
    836 + (x * 1e3) / d,
    470.5 - ((y - hallEye) * 1e3) / d,
  ];
  function atlasPlane(batch: Masonry, pts: Face) {
    const depths = pts.map((p) => hallZ - p[2]);
    batch.patch(
      pts,
      pts.map(([x, y], i) => axis(x, y, depths[i])),
      1,
      depths,
    );
  }
  const frontEdge = (hallEye - landing) / 0.4705;
  const ceilingEdge = (ceiling - hallEye) / 0.4705;
  for (const upper of [false, true]) {
    const y = upper ? ceiling : landing,
      edge = upper ? ceilingEdge : frontEdge;
    const batch = upper ? walls : floor;
    atlasPlane(batch, [
      [-wallX, y, hallZ - far],
      [wallX, y, hallZ - far],
      [wallX, y, hallZ - edge],
      [-wallX, y, hallZ - edge],
    ]);
    const threshold = -21.49;
    for (let j = 0; j < 5; j++) {
      const z = hallZ - edge + j * 2.25;
      if (z >= threshold) break;
      const end = Math.min(z + 2.25, threshold);
      const a = upper ? 1 : 798,
        b = upper ? 154 : 940;
      batch.face(
        [
          [-wallX, y, z],
          [wallX, y, z],
          [wallX, y, end],
          [-wallX, y, end],
        ],
        [upper ? 148 : 347, j % 2 ? a : b, upper ? 1524 : 1324, j % 2 ? b : a],
      );
    }
  }
  sheet(walls, hall, [rearL, 153.42, rearR, 501], far);
  let prev = rearL;
  for (const room of ["services", "process"] as const) {
    const { x, width } = entries[room],
      l = axis(x - width / 2, 0, far)[0],
      r = axis(x + width / 2, 0, far)[0];
    sheet(walls, hall, [prev, 501, l, 782], far);
    arch(walls, hall, l, r, 501, 528, 619, 782, far, 0.31, marble);
    prev = r;
  }
  sheet(walls, hall, [prev, 501, rearR, 782], far);
  for (const room of ["about", "contact"] as const) {
    const vertical = function (d: number, y: number): Point {
        return [x, y, hallZ - d];
      },
      panel = function (u: number, v: number) {
        atlasPlane(walls, [
          vertical(u, ceiling),
          vertical(v, ceiling),
          vertical(v, landing),
          vertical(u, landing),
        ]);
      },
      reveal = function (p: Point, q: Point) {
        walls.face([p, q, inset(q), inset(p)], marble, 0.67);
      };
    const { x, z, width } = entries[room];
    const a = hallZ - z - width / 2,
      b = a + width;
    panel(4.54, a);
    panel(b, far);
    for (let j = 0; j < 4; j++) {
      const z0 = hallZ - 4.54 + j * 2.32;
      walls.face(
        [
          [x, ceiling, z0],
          [x, ceiling, Math.min(-21.5, z0 + 2.32)],
          [x, landing, Math.min(-21.5, z0 + 2.32)],
          [x, landing, z0],
        ],
        x < 0 ? [139, 2, 1, 818] : [1529, 2, 1670, 818],
      );
    }
    const profile = (u: number) =>
      vertical(
        a + u * width,
        landing + 2.13 + 0.96 * Math.sqrt(1 - Math.pow(Math.abs(2 * u - 1), 1.4)),
      );
    const inset = (p: Point): Point => [p[0] + 0.31 * Math.sign(x), p[1], p[2]];
    for (let i = 0; i < 32; i++) {
      const p = profile(i / 32),
        q = profile((i + 1) / 32);
      atlasPlane(walls, [[x, ceiling, p[2]], [x, ceiling, q[2]], q, p]);
      reveal(p, q);
    }
    reveal(profile(0), vertical(a, landing));
    reveal(profile(1), vertical(b, landing));
  }
  sheet(walls, hall, [760, 154, 912, 475], 9.196, [493, 154, 645, 475]);
  // Faceted lantern in front of the clear upper gallery.
  const lantern = new Masonry(walls.material);
  const rings = [
    [154, 9],
    [221, 13],
    [250, 26],
    [278, 45],
    [304, 65],
    [333, 77],
    [381, 77],
    [404, 63],
    [421, 40],
    [439, 16],
    [468, 3],
  ];
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < 24; i++) {
      const ring = function (k: number, n: number): Point {
        const [y, r] = rings[k],
          a = (n * Math.PI) / 12;
        return [836 + r * Math.sin(a), y, 5.72 - r * 572e-5 * Math.cos(a)];
      };
      project(
        lantern,
        hall,
        [ring(j - 1, i), ring(j - 1, i + 1), ring(j, i + 1), ring(j, i)],
        i > 6 && i < 18 ? 0.83 : 1,
      );
    }
  const suspension = hall(836, 154, 5.72);
  walls.face(
    [
      [-0.026, ceiling, hallZ - 5.72],
      [0.026, ceiling, hallZ - 5.72],
      [0.026, suspension[1], hallZ - 5.72],
      [-0.026, suspension[1], hallZ - 5.72],
    ],
    [829, 56, 842, 159],
    0.65,
  );
  lantern.flush(inside, "Suspended faceted lantern");
  walls.flush(inside, "Marble galleries and polychrome glazed vault");
  floor.flush(inside, "Inlaid marble");
  // Four separate room volumes share a single GPU atlas.
  const rooms = new Masonry(surface(suite, light), 1536, 1024);
  for (const [i, room] of houseRooms.entries()) {
    const { x, z, yaw, width } = entries[room];
    const dx = Math.sin(yaw),
      dz = -Math.cos(yaw);
    const local = (u: number, y: number, d: number): Point => [
      x - dz * u + dx * d,
      landing + y,
      z + dx * u + dz * d,
    ];
    const bx = 768 * (i % 2),
      by = i >= 2 ? 512 : 0;
    const rect = (l2: number, t2: number, r2: number, b2: number): Rect => [
      bx + l2,
      by + t2,
      bx + r2,
      by + b2,
    ];
    const box = new T.Box3();
    for (const u of [-width * 0.47, width * 0.47])
      for (const y of [0.06, 2.53]) box.expandByPoint(new T.Vector3(...local(u, y, -0.025)));
    targets[room] = box;
    const range = [1.54, 1.38, 1.68, 1.48][i],
      height = 3.32;
    const end = 4.7;
    // Join the desk to the back plane at a shared world-space seam.
    // Each atlas tile has a different horizon and crop.
    const base = [355, 325, 332, 380][i];
    const low = [0.55, 0.81, 0.82, 0.56][i];
    rooms.face(
      [
        local(-range, height, end),
        local(range, height, end),
        local(range, low, end),
        local(-range, low, end),
      ],
      rect(186, 28, 582, base),
    );
    rooms.face(
      [
        local(-range, low, end),
        local(range, low, end),
        local(range, 0, end),
        local(-range, 0, end),
      ],
      [1053, 357, 1303, 453],
      0.22,
    );
    for (const side of [-1, 1]) {
      const u = range * side,
        v = (width / 2) * side;
      rooms.face(
        [local(v, height, 0.305), local(u, height, 0.305), local(u, 0, 0.305), local(v, 0, 0.305)],
        rect(4, 20, 119, 448),
        0.76,
      );
      for (const [a, b2, l2, r2] of [
        [0.305, 2.48, 3, 181],
        [2.48, end, 18, 186],
      ]) {
        rooms.face(
          [local(u, height, a), local(u, height, b2), local(u, 0, b2), local(u, 0, a)],
          rect(side < 0 ? l2 : 768 - l2, 28, side < 0 ? r2 : 768 - r2, 419),
          0.96,
        );
      }
    }
    rooms.face(
      [local(-range, 0, end), local(range, 0, end), local(range, 0, 1e-3), local(-range, 0, 1e-3)],
      rect(
        ...(
          [
            [69, 458, 283, 509],
            [110, 468, 572, 508],
            [220, 472, 440, 508],
            [180, 424, 257, 509],
          ] as Rect[]
        )[i],
      ),
    );
    rooms.face(
      [
        local(-range, height, end),
        local(range, height, end),
        local(range, height, 0),
        local(-range, height, 0),
      ],
      rect(145, 31, 623, 3),
    );
    // Custom table top and thick apron, with a carved leg at each corner.
    const [l, t, r, b] = [
      [292, 391, 582, 424],
      [219, 342, 624, 453],
      [86, 383, 461, 406],
      [271, 411, 521, 493],
    ][i];
    const tableWidth = [1.06, 1.21, 1.32, 0.88][i],
      top = low;
    const offset = [0.22, 0.08, 0, 0][i];
    const left = offset - tableWidth,
      right = offset + tableWidth;
    const bottom = i === 1 || i === 3 ? 0.025 : top - 0.162;
    const frontD = [3.75, 4.06, 3.65, 3.86][i];
    rooms.face(
      [
        local(left, top, 4.7),
        local(right, top, 4.7),
        local(right, top, frontD),
        local(left, top, frontD),
      ],
      i === 2 ? rect(131, base, 538, t) : rect(l, base, r, t),
    );
    rooms.face(
      [
        local(left, top, frontD),
        local(right, top, frontD),
        local(right, bottom, frontD),
        local(left, bottom, frontD),
      ],
      rect(l, t, r, b),
    );
    for (const u of [left, right]) {
      rooms.face(
        [
          local(u, top, frontD),
          local(u, top, 4.7),
          local(u, bottom, 4.7),
          local(u, bottom, frontD),
        ],
        rect(l, t, l + 72, b),
        0.72,
      );
      if (bottom > 0.04)
        for (const d of [frontD + 0.055, 4.36]) {
          const v = u === left ? u + 0.089 : u - 0.19;
          rooms.face(
            [
              local(v, bottom, d),
              local(v + 0.103, bottom, d),
              local(v + 0.103, 0, d),
              local(v, 0, d),
            ],
            [311, 422, 337, 505],
            0.72,
          );
          for (const k of [v, v + 0.103])
            rooms.face(
              [
                local(k, bottom, d),
                local(k, bottom, d + 0.105),
                local(k, 0, d + 0.105),
                local(k, 0, d),
              ],
              [311, 422, 337, 505],
              0.5,
            );
        }
    }
  }
  rooms.flush(inside, "Library, design studio, atelier and majlis");
  return {
    targets,
    light,
    prewarm(renderer: T.WebGLRenderer) {
      renderer.initTexture(diwan);
      renderer.initTexture(suite);
    },
    update(s: number, house: boolean) {
      hinges.forEach((hinge, i) => {
        hinge.rotation.y = (i ? -1 : 1) * 1.56 * (house ? smooth((s - 24) / 9) : 0);
      });
      inside.visible = house && s > 21;
      outside.visible = !house || s < 38;
    },
    dispose() {
      textures.forEach((t) => t.dispose());
    },
  };
}
