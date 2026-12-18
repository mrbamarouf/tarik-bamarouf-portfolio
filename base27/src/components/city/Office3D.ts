import * as T from 'three';
import type { DistrictKit } from "./DistrictKit";

/** A quay-side depot. +Z is the quay, +X is down the promenade.
 * The loading apron, through-view into the racks and reception are separate spaces.
 * The operator lettering and berth number belong to this tenant only.
 */
export function buildOffice(d: DistrictKit, slot: number, brand: string) {
  const steel = 0x253036, carbon = 0x11191e, seam = 0x37444b;
  const brass = 0xb09468, aluminium = 0x899397, amber = 0xffb362;
  const lamp = 0xffdea2, kerb = 0xa79c8c, black = 0x0e1315;
  const box: DistrictKit["box"] = (...a) => d.box(...a);
  const beam: DistrictKit["beam"] = (...a) => d.beam(...a);
  const cyl: DistrictKit["cyl"] = (...a) => d.cyl(...a);

  // Closed boxes behind wall-mounted trim and paper labels wasted depth
  // and shadow passes. The formed steel sections share one indexed surface.
  const vertices:number[]=[],tints:number[]=[],indices:number[]=[];
  const tint=new T.Color();
  function strip(x0:number,z0:number,x1:number,z1:number,y:number,h:number,c:number){
    const k=vertices.length/3,lo=y-h*.5,hi=y+h*.5;
    vertices.push(x0,lo,z0,x1,lo,z1,x1,hi,z1,x0,hi,z0);
    tint.setHex(c);
    for(let corner=0;corner<4;corner++)tints.push(tint.r,tint.g,tint.b);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function rib(x:number,y:number,z:number,w:number,h:number,depth:number,c:number,side=0){
    const right=side===0?1:0;
    const a=x+side*depth/2, b=z+right*depth/2;
    const x0=a-right*w/2,z0=b+side*w/2,x1=a+right*w/2,z1=b-side*w/2;
    strip(x0-side*depth,z0-right*depth,x0,z0,y,h,c);
    strip(x0,z0,x1,z1,y,h,c);
    strip(x1,z1,x1-side*depth,z1-right*depth,y,h,c);
  }

  // Continuous footing and stepped roofline. Keep both front openings free.
  box(1.5, .043, -15.04, 15, .086, 9.91, 0x777670);
  box(1.5, 2.67, -19.86, 14.94, 5.23, .25, 0x565c5c);
  box(-5.79, 2.66, -15.74, .31, 5.22, 8.42, steel, "metal");
  box(-2.5, 5.28, -15.69, 7, .28, 8.6, carbon, "metal");
  box(-2.5, 5.46, -15.69, 7, .09, 8.6, seam, "metal");
  box(-2.5, 4.98, -11.56, 6.98, .65, .22, steel, "metal");
  for (let i = 0; i < 32; i++)
    rib(-5.9 + i * .216, 4.96, -11.42, .045, .68, .065, seam);
  // Metal cladding returns along the approach, with a recessed service door.
  for (let i = 0; i < 39; i++) {
    const z = -19.9 + i * .215;
    rib(-5.961, 2.78, z, .05, 5.05, .062, i % 6 ? seam : carbon, -1);
  }
  box(-5.966, .19, -15.76, .067, .29, 8.35, kerb);
  box(-5.974, 1.19, -16.69, .05, 2.33, 1.38, black, "metal");
  box(-5.995, 1.17, -16.69, .022, 2.17, 1.19, seam);
  box(-6.009, 1.67, -16.69, .024, .46, .81, 0x476475, "glass");
  box(-6.012, 1.04, -16.25, .03, .06, .24, brass, "metal");
  box(-5.981, 3.79, -15.72, .08, 1.94, 5.62, carbon);
  d.panel(brand, -6.032, 3.81, -15.72, 4.97, 1.24, -Math.PI / 2, true);
  box(-6.01, 4.74, -15.72, .06, .035, 5.61, amber, "warm");

  // Structural steel beams and paired diagonal stays under the dock canopy.
  box(-2.51, 4.69, -10.99, 6.99, .15, 1.94, steel, "metal");
  box(-2.51, 4.58, -10.07, 6.98, .17, .12, carbon, "metal");
  box(-2.51, 4.67, -10.011, 6.98, .033, .021, brass, "metal");
  for (let i = 0; i <= 10; i++)
    box(-5.83 + .667 * i, 4.566, -11.03, .057, .12, 1.83, seam, "metal");
  for (const x of [-5.57, .62]) {
    box(x, 2.31, -11.62, .57, 4.48, .39, carbon, "metal");
    box(x, 2.26, -11.404, .345, 4.36, .054, seam, "metal");
    box(x, .44, -11.39, .4, .71, .14, 0x373836, "rubber");
    beam([x, 3.71, -11.38], [x, 4.52, -10.19], .085, seam, "metal");
    box(x, 2.68, -11.367, .076, 3.28, .025, 0x69757c, "metal");
  }
  for (const x of [-4.46, -2.51, -.56]) {
    box(x, 4.492, -10.73, .56, .07, .23, black, "metal");
    box(x, 4.449, -10.73, .47, .036, .18, lamp, "warm");
    d.glow(x, 4.41, -10.73, 1.24, amber);
  }
  for (let i = 0; i < 4; i++)
    box(-2.5, 4.38 - i * .1, -11.72, 5.62, .087, .074, 0x657273, "metal");

  // Full-depth receiving hall, recessed strips in the ceiling and pallet racks.
  box(-2.48, .088, -15.75, 6.11, .016, 8.62, 0x878075);
  for (let i = 0; i < 3; i++) {
    const z = -12.4 - 2.8 * i;
    box(-2.5, 4.74, z, 6.35, .2, .2, seam, "metal");
    box(-2.5, 4.605, z, 3.95, .062, .104, 0xffe0aa, "warm");
  }
  for (const x of [-4.79, -.035]) {
    for (let k = 0; k < 4; k++)
      box(x, 2.03, -13.09 - 2.06 * k, .09, 3.88, .08, 0x43535a, "metal");
    for (let tier = 0; tier < 3; tier++) {
      const y = .29 + tier * 1.24;
      box(x, y, -16.18, 1.42, .097, 6.36, 0xc9702e, "metal");
      for (let bay = 0; bay < 3; bay++) {
        const z = -13.98 - 2.03 * bay;
        box(x, y + .114, z, 1.23, .135, 1.75, 0x856143, "wood");
        for (let j = 0; j < 2; j++) {
          const h = [.68, .84, .94][(j + tier + bay) % 3]!;
          const xx = x + (j ? .294 : -.294);
          box(xx, y + .19 + h / 2, z, .566, h, 1.61,
            (tier+j+bay)%3 === 0 ? 0xc5ad84 : 0x9d7c54);
          strip(xx-.0235,z+.819,xx+.0235,z+.819,y+.19+h/2,h,0xd7b57b);
          strip(xx-.178,z+.8225,xx-.038,z+.8225,y+.41,.102,0xe0ddd1);
        }
      }
    }
  }
  for (const x of [-3.83, -1.19])
    box(x, .105, -15.5, .05, .016, 8.03, 0xe1b66c);

  // A taller ribbed fascia above the office, separated by a narrow shadow reveal.
  box(4.99, 6.31, -15.03, 8, .29, 9.92, steel, "metal");
  box(4.99, 6.51, -15.03, 8.02, .12, 9.93, seam, "metal");
  box(4.99, 5.224, -10.34, 7.95, 2.29, .38, carbon, "metal");
  box(.984, 3.2, -15.72, .24, 6.23, 8.47, steel);
  box(8.853, 3.25, -15.05, .219, 6.26, 9.78, steel);
  box(.982, 5.23, -10.9, .182, 2.28, 1.57, steel, "metal");
  for (let i = 0; i < 44; i++) {
    rib(1.12 + i * .179, 5.245, -10.119, .04, 2.254, .069, i%7 ? seam : steel);
    rib(8.976, 3.36, -19.78 + i * .219, .043, 6.05, .044, seam, 1);
  }
  const trim=new T.BufferGeometry();
  trim.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  trim.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  trim.setIndex(indices);trim.computeVertexNormals();
  const cladding=new T.Mesh(trim,new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.39,envMapIntensity:.55}));
  cladding.castShadow=cladding.receiveShadow=true;
  d.root.add(cladding);
  box(4.995, 4.084, -10.166, 8, .098, .3, 0x181b19, "metal");
  box(4.99, 4.039, -10.104, 7.96, .024, .106, amber, "warm");
  box(4.993, 6.402, -10.102, 8, .077, .18, brass, "metal");
  d.panel(brand, 4.934, 5.25, -10.025, 6.18, 1.545, 0, true);

  // Numbered jamb at the transition between the loading bay and reception.
  box(1.49, 2.051, -10.861, 1.076, 3.96, 1.576, 0x1d282d, "metal");
  box(1.47, 2.953, -10.062, .904, .959, .037, steel);
  d.panel("bay" + slot, 1.47, 2.956, -10.028, .763, .763, 0, true);
  for (const x of [1.049, 1.934])
    box(x, 2.074, -10.046, .018, 3.88, .024, brass, "metal");
  box(1.469, 2.358, -10.039, .81, .025, .023, amber, "warm");
  box(1.482, .235, -10.052, 1.046, .22, .08, kerb);
  for (const x of [-5.35, .4]) {
    cyl(x, .125, -10.416, .184, .084, black, "rubber");
    cyl(x, .605, -10.416, .091, .918, 0xe4951e, "metal");
    cyl(x, .904, -10.416, .095, .111, black, "rubber");
    cyl(x, 1.081, -10.416, .092, .058, lamp, "warm");
  }
  // Recessed curtain wall. Clear bays reveal real furniture as the camera turns.
  box(5.362, .134, -13.184, 6.736, .094, 6.052, 0xbda583);
  box(5.364, 2.093, -16.168, 6.74, 4.151, .19, 0x97764d, "wood");
  box(1.91, 2.078, -13.821, .15, 4.111, 4.893, 0x725033, "wood");
  box(5.339, 4.037, -13.23, 6.82, .181, 6.274, 0x6a523b, "wood");
  for(let i=0; i<23; i++)
    box(2.12+i*.292, 2.125, -16.011, .093, 3.74, .112, 0x735436, "wood");
  for (const x of [2.07, 3.524, 5.245, 6.98, 8.696]) {
    box(x, 2.021, -10.363, .079, 3.874, .145, carbon, "metal");
    box(x, 2.043, -10.283, .023, 3.778, .02, brass, "metal");
  }
  for (const y of [.187, 3.1, 3.928])
    box(5.375, y, -10.359, 6.689, .078, .114, steel, "metal");
  for(const [x,w] of [[2.806,1.353],[4.383,1.62],[6.108,1.627],[7.837,1.624]] as const)
    box(x, 3.511, -10.396, w, .729, .054, 0x203947, "glass");
  box(6.108, .439, -10.348, 5.16, .453, .119, 0x2a3e43, "glass");
  box(6.11, .677, -10.299, 5.184, .034, .123, brass, "metal");
  for (const x of [2.51, 2.97, 3.414])
    cyl(x, 1.434, -10.226, .021, .665, brass, "metal");
  box(2.765, .112, -10.152, 1.442, .12, .284, kerb);
  // Suspended amber rings and cove lighting.
  box(5.42, 3.758, -15.93, 6.461, .061, .097, 0xffc37e, "warm");
  for(const cx of [3.3, 6.56]) {
    for (const [r,y] of [[.822,3.121],[.474,3.439]] as const) {
      const pt = (n:number): [number,number,number] =>
        [cx + r * Math.cos(n * Math.PI/12), y, -12.86 + r * Math.sin(n * Math.PI/12)];
      for(let n=0;n<24;n++) beam(pt(n),pt(n+1),.047,lamp,"light");
      for(let n=0;n<24;n+=8) {
        const a=pt(n); beam(a,[a[0],3.948,a[2]],.012,steel,"metal");
      }
    }
    d.glow(cx, 3.203, -12.86, 2.177, 0xffbc73);
  }
  // Reception, screens and a work chair.
  box(5.33, .683, -13.621, 3.74, .998, .691, 0x735137, "wood");
  for (let i = 0; i<28; i++)
    box(3.553 + i * .131, .71, -13.258, .034, .927, .062, 0xa4814f, "wood");
  box(5.331, 1.218, -13.598, 3.911, .09, .91, 0xc6ae8b);
  box(5.332, 1.145, -13.187, 3.774, .031, .033, amber, "warm");
  for(const x of [4.281,6.16]){
    box(x, 1.354, -13.61, .072, .262, .077, black);
    box(x, 1.583, -13.625, .774, .439, .067, steel, "metal");
    box(x, 1.583, -13.587, .12, .025, .01, aluminium);
    box(x, 1.078, -14.401, .517, .823, .106, carbon, "rubber");
  }
  d.panel(brand, 5.338, 2.424, -15.913, 2.722, .681, 0, true);
  for (const x of [2.675,8.029]) {
    cyl(x,.449,-11.638,.232,.536,0x393831);
    cyl(x,.718,-11.638,.223,.018,0x271e19);
    for(let n=0;n<12;n++){
      const a=n*2.4, reach=.147+.14*Math.cos(n*7.6)**2;
      const b:[number,number,number]=[x, .707,-11.638];
      const tip:[number,number,number]=[x+reach*Math.sin(a), 1.48+.32*Math.cos(n*3.27),-11.638+reach*Math.cos(a)];
      beam(b,tip,.051,n%2?0x497040:0x61773c);
    }
  }
  box(8.824, 2.096, -10.278, .318, 3.855, .397, steel, "metal");
  box(8.82, 2.098, -10.064, .042, 3.756, .037, 0xf0b468, "warm");
}
