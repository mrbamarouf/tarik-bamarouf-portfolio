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

// A clear-glazed production bay is modelled as an actual shell, with
// independent interior equipment behind the facade. The existing case study
// and its branded reception remain at the original portal.
export function factory(k: Kit, m: Finishes, id: string, top: number) {
  const { box, put, beam, cylinder }=k;
  const water=id==="jorof", packaging=id==="pakman";
  const steel=0xa6b7bb, dark=0x3f5058, paper=0xc39c65;
  const accent=water?0x377b9d:packaging?0xb07c43:0x38645d;
  const w=water?17.4:packaging?19.2:16.6, d=water?13.6:packaging?14.7:13.2;
  const z=-9.7,h=water?top+1.25:packaging?top+.48:top+2.4;
  const half=w/2, wing=(half-4.25)/2, wingX=4.25+wing;
  box(0,.11,z,w+.6,.22,d+.6,0x9b9b92,m.plaster);
  box(0,h/2,z-d/2,w,h,.22,0xc2c3bc,m.metal);
  for(const side of sides){
    box(side*half,h/2,z,.2,h,d,water?0xbfcfd1:packaging?0xc9b28f:0x8b9d99,m.metal);
    box(side*half,.31,z,.26,.62,d,0x898e87,m.plaster);
    for(let f=-d/2+.25;f<d/2;f+=.37)
      box(side*(half+.13),h*.55,z+f,.07,h-.8,.085,water?0xc0cdd0:packaging?0xb8a17e:0x9faca8,m.metal);
    box(side*wingX,h-1.02,-3.08,wing*2,2.04,.19,accent,m.metal);
    box(side*wingX,4.07,-3.06,wing*2+.09,.22,.24,steel,m.metal);
    // Outer loading dock portal is open to the visible equipment.
    const px=side*wingX;
    box(px,.32,-2.43,wing*2,.64,1.55,0xb5b3a8,m.plaster);
    box(px,.652,-2.43,wing*2+.1,.035,1.62,0xd0c7b3,m.marble);
    box(px,.32,-1.64,wing*2,.18,.13,0x494e50,m.metal);
    for(const dx of [-wing+.08,wing-.08]){
      box(px+dx,2.15,-2.96,.18,3.08,.25,accent,m.metal);
      box(px+dx,.87,-1.56,.11,.9,.11,0xe0ac47,m.metal);
    }
    box(px,4.18,-2.33,wing*2+.33,.14,1.55,accent,m.metal);
    box(px,4.05,-1.61,wing*2+.14,.046,.065,0xffe5b8,m.warm);
  }
  const sphere=new T.SphereGeometry(1,28,14);
  const tank=(x:number,y:number,z:number,r:number,length:number,color:number)=>{
    put(cylinder,m.metal,color,x,y,z,r,length,r);
    for(const side of sides)put(sphere,m.metal,color,x,y+side*length/2,z,r,r*.43,r);
    for(const dy of [-length*.31,length*.31])put(cylinder,m.metal,steel,x,y+dy,z,r+.035,.07,r+.035);
  };
  // Batching each class of component keeps all equipment in the 3D scene
  // without one draw call per bottle, cardboard box, or paint tin.
  if(water){
    box(0,h+.09,z,w+.3,.18,d+.3,0xd0d6d4,m.metal);
    for(const side of sides){
      const x=side*wingX;
      // An above-ground filtration tank, with its own support and pipework.
      const tx=side*(half-.85),tz=-4.8;
      tank(tx,3.48,tz,1.08,4.58,0xc9d6da);
      for(const dx of [-.66,.66])box(tx+dx,.75,tz,.18,1.5,.18,dark,m.metal);
      beam([tx,5.9,tz],[tx,6.5,tz],.19,accent,m.metal);
      beam([tx,6.5,tz],[x,6.5,-6.9],.19,accent,m.metal);
      beam([x,6.5,-6.9],[x,1.5,-6.9],.19,accent,m.metal);
      // Stainless bottling conveyor; transparent containers and cap rails.
      box(x,1.08,-3.73,wing*2-.42,.19,2.2,steel,m.metal);
      for(const dz of [-4.6,-3.1])box(x,1.2,dz,wing*2-.44,.15,.045,accent,m.metal);
      for(let i=0;i<8;i++)for(const zz of [-3.3,-3.8,-4.3]){
        const bx=x-wing+.27+i*(wing*2-.54)/7;
        put(cylinder,m.glass,0x98bfdb,bx,1.49,zz,.11,.40,.11);
        put(cylinder,m.metal,0xe0eef3,bx,1.73,zz,.068,.075,.068);
        put(cylinder,m.metal,accent,bx,1.48,zz,.112,.1,.112);
      }
      box(x,2.49,-3.91,wing*2-.64,.16,1.42,steel,m.metal);
      for(let i=0;i<5;i++)put(cylinder,m.metal,steel,x-wing+.42+i*(wing*2-.84)/4,2.16,-3.9,.036,.55,.036);
      box(x,2.685,-3.91,wing*2-.64,.22,1.42,accent,m.metal);
      tank(side*5.2,h+1.35,-10.1,.85,2.1,0xcfdbda);
    }
    box(0,h+.44,-9.7,8.6,.66,5.4,0x70939d,m.curtain);
    for(let x=-4;x<=4;x+=.85)box(x,h+.45,-6.95,.07,.69,.12,steel,m.metal);
  }else if(packaging){
    // Three sawtooth workshops, visibly distinct from a chemical plant.
    for(let i=0;i<3;i++){
      const zz=-5.2-i*4.65;
      const g=new T.BoxGeometry(w+.42,.21,4.85);
      put(g,m.metal,0xc1b5a2,0,h+.78,zz,1,1,1,-.32);
      box(0,h+.67,zz+2.25,w,1.64,.16,0x8ea6a8,m.curtain);
      for(let x=-9;x<=9;x+=1.2)box(x,h+.67,zz+2.16,.07,1.6,.13,0x717775,m.metal);
    }
    // The left bay is a dispatch dock with corrugated shipping cases.
    const x=-wingX;
    for(let row=0;row<3;row++)for(let col=0;col<4-row;col++){
      const bx=x-1.2+col*.82,by=.95+row*.57;
      box(bx,by,-2.45,.76,.54,.78,paper,m.wood);
      box(bx,by+.273,-2.45,.075,.012,.78,0xb48754,m.wood);
      box(bx-.175,by-.06,-2.05,.23,.15,.014,0xe4dac1,m.enamel);
    }
    // Right bay contains folding and sealing equipment with guarded rollers.
    const bx=wingX;
    box(bx,1.22,-3.78,3.7,.2,1.65,0x62696a,m.metal);
    for(let i=0;i<13;i++)put(cylinder,m.metal,steel,bx-1.53+i*.255,1.38,-3.78,.072,1.5,.072,Math.PI/2);
    box(bx,2.26,-4.07,2.25,1.64,1.43,0xa8a9a4,m.metal);
    box(bx,2.26,-3.33,1.78,.91,.055,0x354345,m.glass);
    for(const dx of [-.92,.92])box(bx+dx,2.26,-3.29,.09,1.18,.09,0xe3b866,m.metal);
    box(bx+.92,1.86,-3.21,.27,.29,.15,0x212c32,m.metal);
    for(let i=0;i<3;i++)box(bx+.92,1.79+i*.075,-3.12,.07,.04,.02,i===0?0xc44439:0x5aaf65,m.warm);
    for(let i=0;i<3;i++)box(bx-1.1+i*.86,1.63,-3.78,.74,.39,.72,paper,m.wood);
  }else{
    // NOORIX has a bulk mixing annex and separate tint/batch filling line.
    box(0,h+.12,z,w+.3,.24,d+.3,0xbec5bd,m.metal);
    const pigments=[0x8f5f45,0x577e8c,0xd2b86a,0x7b9a88,0xb7b6ab];
    for(const side of sides){
      const x=side*wingX,tx=side*(half-1.05);
      tank(tx,4.0,-4.9,1.19,5.3,0xaab8ae);
      put(cylinder,m.metal,accent,tx,4.1,-4.9,1.21,.44,1.21);
      beam([tx,7.15,-4.9],[tx,7.65,-4.9],.22,dark,m.metal);
      beam([tx,7.65,-4.9],[x,7.65,-8.3],.22,accent,m.metal);
      beam([x,7.65,-8.3],[x,2.2,-8.3],.22,accent,m.metal);
      for(let i=0;i<11;i++)box(tx+side*1.35,.61+i*.58,-4.85,.082,.055,.48,steel,m.metal);
      box(x,1.03,-3.8,wing*2-.4,.21,1.9,dark,m.metal);
      for(let row=0;row<2;row++)for(let i=0;i<5;i++){
        const px=x-wing+.42+i*(wing*2-.84)/4,pz=-3.2-row*.7;
        put(cylinder,m.metal,pigments[i],px,1.48,pz,.28,.64,.28);
        put(cylinder,m.metal,0xd8d9cf,px,1.82,pz,.3,.06,.3);
        box(px,1.49,pz+.282,.24,.19,.018,0xe0d9c5,m.enamel);
      }
      box(x,2.84,-4.13,wing*2-.55,.28,1.06,accent,m.metal);
      for(let i=0;i<3;i++)put(cylinder,m.metal,steel,x+(i-1)*.86,2.3,-4.13,.08,.75,.08);
      tank(side*5.2,h+1.45,-10.1,1.04,2.45,0x9caeaa);
    }
    for(const side of sides)box(side*6.6,2.48,-2.94,1.45,2.43,.065,0x557370,m.glass);
  }
  // Roof seam, downspouts, and access markers belong to each plant.
  for(const side of sides) {
    box(side*half,h+.05,z,.24,.15,d+.3,accent,m.metal);
    beam([side*(half+.15),.38,-3.32],[side*(half+.15),h-.2,-3.32],.085,dark,m.metal);
  }
}

// A Jeddah Terminal 1-inspired travel pavilion. The copper wave roof
// sweeps over panoramic glazing and the original Giraffe reception portal.
// Reference: KAIA Terminal 1 roof system (Kalzip) and its curved copper skin.
export function aviationOffice(k: Kit, m: Finishes, top: number) {
  const { box, beam, put, cylinder } = k;
  const copper = new T.MeshStandardMaterial({
    color: 0xffffff, metalness: .62, roughness: .38, side: T.DoubleSide,
  });
  const soffit = new T.MeshStandardMaterial({
    color: 0xffffff, metalness: .23, roughness: .47, side: T.DoubleSide,
  });
  const glass = new T.MeshStandardMaterial({
    color: 0xffffff, metalness: .29, roughness: .16, transparent: true, opacity: .33, depthWrite: false,
  });
  const width = 21.6, depth = 11.2, rear = -9.9, nose = 1.3;
  const roofHeight=(x:number,z:number)=>{
    const u=x/(width/2);
    return top+.9+2.35*Math.cos(u*Math.PI*.5)+.52*Math.cos(z*.37)-.45*u*u;
  };
  // Actual continuous doubly curved skin, not a planar roof or facade image.
  const roof = new T.PlaneGeometry(width,depth,48,22);
  const vertices=roof.getAttribute("position");
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),z=rear+(vertices.getY(i)+depth/2);
    vertices.setXYZ(i,x,roofHeight(x,z),z);
  }
  roof.computeVertexNormals();
  put(roof,copper,0xb76b36,0,0,0,1,1,1);
  put(roof,soffit,0xe2a76b,0,-.19,0,1,1,1);
  // Closely spaced standing seams follow the profile in the long direction.
  for(let i=0;i<=36;i++){
    const x=-width/2+i*width/36;
    for(let j=0;j<14;j++){
      const a=rear+depth*j/14,b=rear+depth*(j+1)/14;
      beam([x,roofHeight(x,a)+.025,a],[x,roofHeight(x,b)+.025,b],.035,0xd59a66,m.metal);
    }
  }
  for(const z of [rear,nose]){
    for(let i=0;i<48;i++){
      const x=-width/2+i*width/48,x2=x+width/48;
      beam([x,roofHeight(x,z),z],[x2,roofHeight(x2,z),z],.19,0xbe7649,m.metal);
      beam([x,roofHeight(x,z)-.21,z],[x2,roofHeight(x2,z)-.21,z],.06,0xffd8a0,m.warm);
    }
  }
  const brass=0xbc9463, steel=0x8c928f, stone=0xe0ceaf;
  box(0,.095,-4.08,width-.65,.19,10.15,stone,m.marble);
  box(0,top*.5,rear+.2,width-.65,top,.24,0x7a8f96,m.curtain);
  // Continuous wings enclose real lounges behind bronze mullions. The
  // original central brand fascia and photographed interior are untouched.
  for(const side of sides) {
    const x=side*7.26;
    box(x,top*.51,-6.92,5.78,top*1.02,.17,0x394f5e,m.curtain);
    box(side*10.36,top*.51,-4.66,.17,top*1.02,9.95,0x526974,m.curtain);
    box(x,.5,-.39,5.8,.81,.2,stone,m.limestone);
    for(let i=0;i<6;i++) {
      const bx=side*(4.35+i*1.04);
      const height=roofHeight(bx,-.39)-.26;
      box(bx,height/2,-.39,.09,height,.15,steel,m.metal);
      if(i<5)box(bx+side*.52,(height+.88)/2,-.44,.96,height-.88,.049,0xc0d9de,glass);
      box(bx,3.25,-.30,.055,.1,.16,brass,m.metal);
    }
    box(x,3.28,-.42,5.85,.13,.135,brass,m.metal);
    box(x,1.04,-.42,5.85,.06,.12,brass,m.metal);
    for(const z of [-1.5,-4.7]){
      const px=side*8.95;
      const y=roofHeight(px,z)-.25;
      put(cylinder,m.metal,0xbea17e,px,y*.5,z,.16,y,.16);
      put(cylinder,m.marble,stone,px,.18,z,.48,.36,.48);
      beam([px,y-.26,z],[px-side*.82,y+.04,z],.17,brass,m.metal);
      beam([px,y-.26,z],[px+side*.82,y+.04,z],.17,brass,m.metal);
    }
    // Actual seating, planter and low warm luminaires, inside glass.
    for(const z of [-2.1,-5.2]){
      box(x,.46,z,3.44,.18,.76,0xb09b7d,m.wood);
      box(x,.79,z-.31,3.44,.51,.13,0x7e8178,m.metal);
      for(const dx of [-1.35,1.35])box(x+dx,.19,z,.12,.38,.6,steel,m.metal);
      box(x,.99,z+1.12,1.55,.1,.61,0xcd9b65,m.marble);
      box(x,.34,z+1.12,.16,.68,.16,steel,m.metal);
    }
    // Light beneath the copper lip and around the clear entrance wings.
    for(let j=0;j<12;j++){
      const bx=side*(4.4+j*.48),height=roofHeight(bx,.2);
      box(bx,height-.31,.2,.16,.038,.17,0xffe7c1,m.warm);
    }
    box(side*9.15,.14,.65,1.52,.28,1.48,0xc8b89c,m.marble);
    k.shrub(side*9.15,.65,.295,.68,side+3);
  }
  // High-level window ribbon behind the central sign.
  for(let i=0;i<10;i++){
    const x=-4.1+i*.91,y=roofHeight(x,-.27);
    box(x,(top+y-.22)/2,-.31,.84,y-top-.22,.09,0x577784,m.curtain);
    box(x-.43,(top+y-.22)/2,-.19,.06,y-top-.22,.14,0xc5a980,m.metal);
  }
  box(0,top+.045,-.22,8.38,.09,.29,0xcf9d66,m.metal);
}

export function legalOffice(k: Kit, m: Finishes, id: string, top: number) {
  const { box, beam, put, cylinder } = k;
  const classical=id==="osama-bin-mahfouz-law-firm";
  const h=classical?9.3:7.5,w=classical?10.6:10.2,stone=classical?0xd9c6ac:0xb9b8ae;
  const trim=classical?0xf1e0c7:0xd5c9b5;
  // Single monumental portico. The independent glass entrance remains at
  // grade between the two outer columns, beneath the client's real sign.
  box(0,top+h/2,-3.7,w,h,7.2,stone,m.limestone);
  for(const x of [-3.55,0,3.55])for(let y=top+1.46;y<top+h-1.2;y+=3){
    box(x,y,-.08,2.25,2.23,.07,0x536873,m.curtain);
    box(x,y-1.17,.07,2.65,.16,.34,trim,m.marble);
    if(classical){
      box(x,y+1.18,.04,2.58,.19,.35,trim,m.limestone);
      for(let i=0;i<9;i++){
        const a=i*Math.PI/9,b=(i+1)*Math.PI/9;
        beam([x+1.13*Math.cos(a),y+1.13*Math.sin(a),.14],[x+1.13*Math.cos(b),y+1.13*Math.sin(b),.14],.11,trim,m.marble);
      }
    }
  }
  for(const side of sides) {
    const x=side*(w/2-.38);
    box(x,.24,.64,1.23,.48,1.17,trim,m.marble);
    if(classical){
      put(cylinder,m.limestone,stone,x,(top+h)/2,.64,.41,top+h-.7,.41);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        put(cylinder,m.limestone,trim,x+.41*Math.sin(a),(top+h)/2,.64+.41*Math.cos(a),.042,top+h-1.18,.042);
      }
      for(const y of [.56,top+h-.29])put(cylinder,m.marble,trim,x,y,.64,.59,.19,.59);
    }else{
      box(x,(top+h)/2,.54,.64,top+h-.46,.69,stone,m.marble);
      for(const dx of [-.2,0,.2])box(x+dx,(top+h)/2,.9,.035,top+h-1.08,.05,trim,m.limestone);
      box(x,top+h-.2,.6,1.03,.4,1.04,trim,m.marble);
    }
    box(x,3.78,.75,.16,.74,.11,0x927a55,m.metal);
    box(x,3.8,.825,.085,.55,.035,0xffdeb0,m.warm);
  }
  box(0,top+h+.18,-3.16,w+.65,.36,8.3,trim,m.marble);
  box(0,top+h+.65,-3.16,w+.42,.58,8.02,stone,m.limestone);
  box(0,top+h+.99,-3.16,w+.75,.14,8.22,trim,m.marble);
  if(classical) {
    const points=new T.Shape();
    points.moveTo(-5.7,0);points.lineTo(0,1.57);points.lineTo(5.7,0);points.closePath();
    const tympanum=new T.ExtrudeGeometry(points,{depth:.7,bevelEnabled:false});
    put(tympanum,m.limestone,stone,0,top+h+1.05,-.42,1,1,1);
    for(const side of sides)beam([side*5.7,top+h+1.05,.33],[0,top+h+2.62,.33],.2,trim,m.marble);
  }else{
    box(0,top+h+1.27,-3.55,w-1.2,.45,6.7,0x827c70,m.marble);
    box(0,top+h+1.55,-3.55,w-1,.12,7.05,trim,m.marble);
  }
}
