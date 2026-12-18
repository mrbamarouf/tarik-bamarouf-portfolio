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

// Each independent private law office has its own monumental stone portico.
export function legalOffice(k: Kit, m: Finishes, id: string, top: number) {
  const { box, beam, put, cylinder, shadow, glow } = k;
  const classical = id === "osama-bin-mahfouz-law-firm";
  const w = classical ? 12.9 : 12.3;
  const crown = classical ? 12.5 : 11.85;
  const stone = classical ? 0xe7d6bc : 0xd5cbb7;
  const trim = classical ? 0xffeacb : 0xece5d3;
  const brass = 0xb39460, bronze = 0x77634a, wall = m.stucco;
  // A deep masonry building and wings around the existing brand entrance.
  box(0,crown/2,-8.05,w,crown,3.1,stone,wall);
  box(0,(top+crown)/2,-3.35,w,crown-top,6.7,stone,wall);
  box(0,.10,-4.65,w+.65,.20,10,trim,m.marble);
  for(const side of sides){
    const x=side*(w/2-1.05);
    box(x,top/2,-3.16,2.1,top,6.35,stone,wall);
    box(x,.43,-3.12,2.32,.65,6.67,trim,m.marble);
    box(x,top-.29,-3.13,2.30,.46,6.62,trim,m.marble);
    for(let y=1.03;y<top-.5;y+=.58){
      box(x,y,.035,1.99,.024,.042,0x9a8a72,m.stucco);
      box(side*(w/2+.017),y,-3.17,.035,.024,6.3,0x9a8a72,m.stucco);
    }
    box(x,2.43,.073,1.4,2.61,.11,0x9e8a69,m.marble);
    box(x,2.43,.143,1.13,2.35,.075,0x293737,m.mirror);
    for(const dx of [-.38,0,.38])box(x+dx,2.44,.19,.039,2.34,.08,bronze,m.metal);
    for(const y of [1.34,2.44,3.54])box(x,y,.20,1.12,.045,.08,bronze,m.metal);
    box(x,1.15,.26,1.66,.16,.45,trim,m.marble);
    // Fluted columns, stone bases and stepped capitals.
    for(const a of [4.55,w/2-.42]){
      const cx=side*a,cz=.79;
      box(cx,.20,cz,1.02,.4,1.02,trim,m.marble);
      put(cylinder,m.marble,trim,cx,.48,cz,.48,.18,.48);
      put(cylinder,wall,stone,cx,(crown-.41)/2,cz,.35,crown-1.45,.35);
      for(let j=0;j<12;j++){
        const angle=j*Math.PI/6;
        put(cylinder,wall,trim,cx+.35*Math.cos(angle),(crown-.41)/2,cz+.35*Math.sin(angle),.032,crown-1.67,.032);
      }
      for(const [dy,r,h] of [[-1.01,.39,.14],[-.87,.43,.16],[-.69,.47,.19],[-.48,.55,.25]])
        put(cylinder,m.marble,trim,cx,crown+dy,cz,r,h,r);
      box(cx,crown-.28,cz,1.18,.25,1.18,trim,m.marble);
      box(cx,.06,cz+.40,.26,.12,.26,bronze,m.metal);
      box(cx,.13,cz+.4,.18,.038,.18,0xffdab0,m.warm);
      glow(cx,1.1,cz+.35,.8,2.6);
    }
    for(const z of [-2.1,-5,-7.8])for(const y of [7.8,10.1]){
      if(y>crown-1.15)continue;
      box(side*(w/2+.03),y,z,.07,1.75,1.32,0x6d6a58,m.marble);
      box(side*(w/2+.085),y,z,.045,1.54,1.1,0x415662,m.mirror);
      box(side*(w/2+.14),y-.92,z,.34,.12,1.65,trim,m.marble);
    }
    // Stone door surround, with solid timber panels beside the active door.
    const jamb=side*1.23;
    box(jamb,1.81,.20,.31,3.62,.42,trim,m.marble);
    box(jamb,.22,.25,.45,.44,.48,trim,m.marble);
    box(jamb,3.51,.26,.47,.21,.58,trim,m.marble);
    const panel=side*2.63;
    box(panel,1.84,.078,1.9,3.3,.18,bronze,m.wood);
    for(const v of [.83,1.78,2.73]){
      box(panel,v,.19,1.62,.76,.065,0xb18b61,m.wood);
      box(panel,v,.24,1.42,.61,.06,0x594634,m.wood);
    }
    box(panel-side*.69,1.7,.27,.065,.49,.081,brass,m.metal);
  }
  box(0,3.57,.26,2.91,.21,.55,trim,m.marble);
  box(0,3.72,.30,3.07,.09,.52,stone,m.limestone);
  // Arched upper windows with masonry voussoirs and bronze mullions.
  const shape=new T.Shape();
  shape.moveTo(-.84,-1.02);shape.lineTo(.84,-1.02);shape.lineTo(.84,.38);
  shape.absarc(0,.38,.84,0,Math.PI,false);shape.lineTo(-.84,-1.02);
  const arch=new T.ShapeGeometry(shape,20);
  const windowY=top+2.1;
  for(const x of [-3.05,0,3.05]){
    put(arch,m.mirror,0x394d54,x,windowY,.11,1,1,1);
    for(const sign of sides){
      box(x+sign*.92,windowY-.30,.14,.16,1.44,.26,trim,m.marble);
      for(let j=0;j<12;j++){
        const a=j*Math.PI/24,b=(j+1)*Math.PI/24;
        beam([x+sign*.92*Math.cos(a),windowY+.38+.92*Math.sin(a),.16],[x+sign*.92*Math.cos(b),windowY+.38+.92*Math.sin(b),.16],.16,trim,m.marble);
      }
    }
    box(x,windowY-1.06,.23,2.17,.18,.48,trim,m.marble);
    for(const dx of [-.42,0,.42])box(x+dx,windowY-.28,.15,.047,1.48,.06,bronze,m.metal);
    box(x,windowY+.39,.16,1.67,.07,.09,bronze,m.metal);
  }
  // Dentil course, deep entablature, classical pediment or stepped parapet.
  box(0,crown+.05,-3.4,w+.6,.36,9.4,trim,m.marble);
  box(0,crown+.45,-3.4,w+.36,.45,9.14,stone,wall);
  box(0,crown+.76,-3.4,w+.72,.19,9.54,trim,m.marble);
  for(let x=-w/2+.3;x<w/2;x+=.39)box(x,crown+.11,1.33,.19,.15,.19,brass,m.marble);
  const roof=crown+.86;
  if(classical){
    const pediment=new T.Shape();
    pediment.moveTo(-w/2-.24,0);pediment.lineTo(0,1.78);pediment.lineTo(w/2+.24,0);pediment.closePath();
    put(new T.ExtrudeGeometry(pediment,{depth:.6,bevelEnabled:false}),wall,stone,0,roof,.61,1,1,1);
    for(const side of sides)beam([side*(w/2+.27),roof,1.26],[0,roof+1.78,1.26],.18,trim,m.marble);
  }else{
    box(0,roof+.59,-2.87,w-1.22,1.16,8.12,stone,wall);
    box(0,roof+1.2,-2.87,w-1,.18,8.34,trim,m.marble);
    box(0,roof+.53,1.26,4.1,.85,.18,0xbda98a,m.marble);
  }
  // Raised scales of justice in the cornice; no state seal or official title.
  const cy=classical?roof+.82:roof+.54,cz=classical?1.29:1.41;
  const scale=classical?1.13:.85, y=(v:number)=>cy+v*scale;
  box(0,y(-.28),cz,1.08*scale,.065,.1,brass,m.metal);
  box(0,cy,cz,.096*scale,.74*scale,.1,brass,m.metal);
  put(k.sphere,m.metal,brass,0,y(.4),cz,.09,.11,.074);
  beam([-.65*scale,y(.2),cz],[.65*scale,y(.2),cz],.053,brass,m.metal);
  const bowl=new T.LatheGeometry([[0,0],[.16,.036],[.27,.11],[.28,.14]].map(([r,v])=>new T.Vector2(r,v)),24);
  for(const side of sides){
    const x=side*.65*scale;
    for(const dx of [-.24,.24])beam([x,y(.2),cz],[x+dx*scale,y(-.2),cz],.019,bronze,m.metal);
    put(bowl,m.metal,brass,x,y(-.34),cz,scale,scale,scale);
    const px=side*(w/2-.75);
    box(px,.19,1.65,1.14,.38,1.24,trim,m.marble);
    box(px,.39,1.65,1,.045,1.08,0x6b6950,m.stucco);
    k.shrub(px,1.65,.43,.53,px);
    shadow(px,1.65,1.65,1.74);
  }
}
