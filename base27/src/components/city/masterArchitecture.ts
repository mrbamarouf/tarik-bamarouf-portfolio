import * as T from "three";
import type { kit } from "./architecture";
import type { Finishes } from "./finishes4";

type Kit = ReturnType<typeof kit>;
const sides = [-1, 1];

// All dimensions are in metres in the same local coordinate system as the
// original storefront. The ground-floor sign, door and camera stay intact.
export function seasideRoof(k: Kit, m: Finishes, id: string, top: number) {
  const { box, put, beam } = k;
  const disc = new T.CylinderGeometry(1, 1, 1, 64);
  const shell = new T.CylinderGeometry(1, 1, 1, 64, 1, true);
  if (id === "circle-section") {
    put(disc, m.metal, 0xaf3526, 0, top + .21, -3.1, 4.65, .42, 3.65);
    put(shell, m.curtain, 0x9b7660, 0, top + 1.67, -3.1, 3.95, 2.48, 2.7);
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const x = 4.02 * Math.sin(a), z = -3.1 + 2.76 * Math.cos(a);
      box(x, top + 1.65, z, .084, 2.56, .12, 0x57433a, m.metal, a);
    }
    put(disc, m.metal, 0xc9412d, 0, top + 3.02, -3.1, 4.59, .46, 3.44);
    put(disc, m.warm, 0xffce8e, 0, top + 2.77, -3.1, 4.63, .028, 3.48);
    put(disc, m.limestone, 0xd6c8b3, 0, top + 3.28, -3.1, 4.12, .12, 3.04);
    for (const x of [-2.6, 2.6]) {
      box(x, top + 3.61, -3.8, 1.03, .53, 1.45, 0x91999b, m.metal);
      for (let i = 0; i < 7; i++) box(x, top + 3.89, -4.4 + i * .18, .9, .03, .055, 0x4e5558, m.metal);
    }
  } else if (id === "tarta-de-amor") {
    // A sculpted copper ribbon canopy wraps a low, cream stone dessert atelier.
    box(0, top + 1.1, -3.17, 7.5, 2.2, 5.8, 0xe7c5a5, m.limestone);
    box(0, top + 1.21, -.23, 6.77, 1.57, .06, 0x92684c, m.curtain);
    for (let i = -9; i <= 9; i++) box(i * .36, top + 1.2, -.16, .05, 1.66, .09, 0x794a34, m.wood);
    const roof = new T.PlaneGeometry(9.22, 7.1, 48, 8);
    const p = roof.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getY(i);
      p.setZ(i, .51 * Math.cos(x * .51) + .28 * Math.sin(z * .68 + x * .19));
    }
    roof.rotateX(-Math.PI / 2); roof.computeVertexNormals();
    put(roof, m.linen, 0xd7a77c, 0, top + 2.53, -2.77, 1, 1, 1);
    for (let i = -23; i < 23; i++) {
      const x = i * .2, x2 = x + .2;
      const h = (u: number) => top + 2.53 + .51 * Math.cos(u * .51) - .28 * Math.sin(3.55 * .68 - u * .19);
      beam([x, h(x), .78], [x2, h(x2), .78], .13, 0xb17b54, m.metal);
      beam([x, h(x) - .12, .78], [x2, h(x2) - .12, .78], .035, 0xffd9a1, m.warm);
    }
    for (const x of sides) {
      box(x * 3.95, top + 1.2, -2.9, .21, 2.45, 5.5, 0xb78457, m.wood);
      k.shrub(x * 3.64, -.48, top + .18, .65, x + 3);
    }
  } else {
    // A beverage-can inspired upper volume, with a rolled aluminium seam,
    // recessed lid, tab and real radial window louvers below.
    const profile = [[0,0],[3.12,0],[3.65,.22],[3.78,.45],[3.78,3.92],[3.63,4.17],[3.34,4.32],[3.23,4.51],[0,4.51]];
    const body = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 72);
    put(body, m.metal, 0x282119, 0, top, -3.25, 1, 1, .87);
    for (const h of [.22, 4.3]) {
      const seam = new T.TorusGeometry(3.32, .1, 10, 72);
      put(seam, m.metal, 0xd5d9d5, 0, top + h, -3.25, 1, .87, 1, Math.PI / 2);
    }
    put(shell, m.metal, 0xd48a32, 0, top + 1.01, -3.25, 3.798, .32, 3.31);
    put(disc, m.metal, 0xbec5c6, 0, top + 4.49, -3.25, 3.22, .12, 2.8);
    put(disc, m.metal, 0x707b80, 0, top + 4.58, -3.25, 2.89, .035, 2.51);
    const tab = new T.TorusGeometry(.81,.17,10,40);
    put(tab, m.metal, 0xd9dedb, 0, top + 4.68, -2.92, 1, 1.42, 1, Math.PI / 2);
    for (let i = 0; i < 23; i++) {
      const a = (i - 11) * .102;
      box(Math.sin(a)*3.8, top + 2.76, -3.25 + Math.cos(a)*3.33, .065, 1.67, .11, 0xb78d64, m.metal, a);
    }
  }
}

export function factory(k: Kit, m: Finishes, id: string, top: number) {
  const { box, put, beam, cylinder } = k;
  const jorof = id === "jorof", pakman = id === "pakman";
  const color = jorof ? 0xb8cbd0 : pakman ? 0xc5ad86 : 0x8c9c9c;
  const accent = jorof ? 0x277d9d : pakman ? 0x9b652d : 0x295b57;
  // The administration entrance fronts a genuine deep industrial hall.
  const w = 18, d = 13, z = -9.1, h = top + (pakman ? .7 : 1.2);
  box(0, .12, z, w + .5, .24, d + .5, 0xb5b2a8, m.limestone);
  box(0, h / 2, z, w, h, d, color, m.metal);
  for (const x of sides) {
    const px = x * (w/2+.055);
    for (let i = 0; i < 37; i++) box(px, h/2, z-d/2+.18+i*.35, .08, h-.35, .105, color, m.metal);
    box(px, .82, z, .15, 1.64, d, 0x8b8e88, m.plaster);
    box(px, h-.47, z, .15, .45, d, accent, m.metal);
    for (const zz of [-5.5,-10.2,-14]) {
      box(px, h-1.35, zz, .11, 1.16, 2.9, 0x91afb7, m.curtain);
      box(px+x*.07, h-1.35, zz, .06, 1.22, .07, 0x50636a, m.metal);
    }
  }
  // The front wings are service bays and factory machinery, not more projects.
  for (const x of [-6.3,6.3]) {
    box(x, 2.1, -2.52, 3.8, 4.2, .14, accent, m.metal);
    if (pakman) {
      box(x, 1.88, -2.4, 3.25, 3.7, .07, 0x687271, m.metal);
      for (let i=0;i<24;i++) box(x,.13+i*.15,-2.34,3.25,.035,.06,0x9fa5a1,m.metal);
      box(x,.36,-1.67,3.75,.72,1.44,0x9c9b92,m.plaster);
      for (let i=0;i<4;i++) for(let j=0;j<3-i*.5;j++)
        box(x-.87+j*.61,.78+i*.43,-1.6,.56,.42,.54,0xc5a276,m.wood);
    } else {
      box(x, 2.36, -2.43, 3.55, 2.75, .095, 0x67808a, m.curtain);
      for(let i=-2;i<=2;i++) box(x+i*.7,2.36,-2.34,.064,2.8,.11,0x53636a,m.metal);
      for(let i=0;i<4;i++) {
        const px=x-1.15+i*.76;
        put(cylinder,m.metal,jorof?0xb6d9e7:0xb1a593,px,1.02,-1.42,.29,1.48,.29);
        put(cylinder,m.metal,accent,px,1.77,-1.42,.31,.075,.31);
      }
    }
    box(x,4.36,-2.05,4.04,.19,1.45,accent,m.metal);
    box(x,4.21,-1.37,3.45,.045,.047,0xffe4bd,m.warm);
  }
  if (pakman) {
    // Sawtooth clerestories and corrugated roof sheets.
    for(let i=0;i<3;i++){
      const zz=z-5.3+i*4.1;
      const roof = new T.BoxGeometry(w+.4,.19,4.4);
      put(roof,m.metal,0xb6aa95,0,h+.65,zz,1,1,1,-.32);
      box(0,h+.49,zz+1.95,w,.98,.14,0x87a5aa,m.curtain);
      for(let x=-8.4;x<9;x+=1.2) box(x,h+.49,zz+1.85,.07,1.03,.12,0x6f7374,m.metal);
    }
  } else {
    box(0,h+.09,z,w+.3,.18,d+.3,0xc9cdca,m.metal);
    for(const x of [-6,0,6]){
      box(x,h+.33,z,2.2,.48,6.6,accent,m.metal);
      for(let i=0;i<9;i++) box(x,h+.58,z-2.7+i*.66,1.9,.06,.29,0x8ca9b0,m.curtain);
    }
    // Stainless water treatment vessels and pigment/mixing silos respectively.
    for(const x of [-6.45,6.45]) {
      const sy = h + (jorof ? 1.78 : 2.35);
      const r = jorof ? .72 : 1.02;
      put(cylinder,m.metal,jorof?0xc0d4d9:0x8a9a94,x,sy,z-4,r,jorof?2.8:3.95,r);
      put(new T.SphereGeometry(1,24,12),m.metal,0xc7d1ce,x,sy+(jorof?1.4:1.98),z-4,r,.33,r);
      beam([x,sy,z-3],[x,sy+.05,z-1.5],.13,accent,m.metal);
      beam([x,sy,z-1.5],[x,h+.3,z-1.5],.13,accent,m.metal);
      for(let j=0;j<7;j++) box(x+r+.12,h+.35+j*.31,z-3.8,.08,.045,.36,0x95a4a7,m.metal);
    }
  }
}

export function aviationOffice(k: Kit, m: Finishes, top: number) {
  const { box, beam } = k;
  box(0,top+1.45,-4.2,11.3,2.9,7.6,0x63909f,m.curtain);
  for(let i=-7;i<=7;i++) box(i*.75,top+1.45,-.36,.07,2.95,.12,0xadb5b7,m.metal);
  // Swept aluminium airport canopy, with twin slender supports.
  const rib = new T.PlaneGeometry(13,8.4,30,12);
  const p=rib.getAttribute("position");
  for(let i=0;i<p.count;i++) p.setZ(i,.65*Math.sin(p.getX(i)*.23)+.18*p.getY(i));
  rib.rotateX(-Math.PI/2); rib.computeVertexNormals();
  k.put(rib,m.linen,0xe0dfd8,0,top+3.24,-3.04,1,1,1);
  for(const x of sides) {
    beam([x*5.3,top,-.6],[x*4.7,top+3.24+x*.55,1.12],.23,0xa4aeb0,m.metal);
    box(x*5.3,top+.1,-.6,.54,.2,.58,0x635e55,m.limestone);
  }
}

export function legalOffice(k: Kit, m: Finishes, id: string, top: number) {
  const { box, beam } = k;
  const classical = id === "osama-bin-mahfouz-law-firm";
  const h=classical?9.6:7.6, tone=classical?0xd8cabc:0x6e7f7d;
  box(0,top+h/2,-3.4,8.25,h,6.5,tone,classical?m.limestone:m.marble);
  for(let y = top+1.47;y<top+h-1;y+=3.02){
    for(const x of [-2.72,0,2.72]){
      box(x,y,-.12,2.22,2.37,.08,0x49636c,m.curtain);
      box(x,y-1.21,.035,2.43,.12,.31,0xc3b5a1,m.marble);
      if(classical) box(x,y+1.24,.03,2.43,.15,.24,0xe7dacc,m.limestone);
      else beam([x-1.1,y-1.19,.04],[x-1.1,y+1.2,.04],.065,0x9fa7a2,m.metal);
    }
  }
  for(const x of [-4.05,-1.38,1.38,4.05]){
    box(x,top+h/2,.04,classical?.37:.15,h,.33,tone,classical?m.limestone:m.metal);
    if(classical){
      box(x,top+.2,.12,.65,.4,.62,0xd6c5b2,m.marble);
      box(x,top+h-.26,.12,.65,.52,.62,0xd6c5b2,m.marble);
    }
  }
  box(0,top+h,-3.3,8.9,.35,7.04,tone,m.marble);
  box(0,top+h+.29,-3.3,8.6,.27,6.78,0xad9f90,m.limestone);
}
