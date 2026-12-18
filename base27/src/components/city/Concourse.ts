import * as T from "three";
import type {DistrictKit} from "./DistrictKit";
import {venues} from "./Blocks";

// Entrance faces local +Z. The gallery is one instanced room with seven
// addressable fronts. A registered tenant replaces its own roller shutter.
export function buildConcourse(d:DistrictKit) {
  const b=d.box.bind(d), edge=d.beam.bind(d), sides=[-1,1];
  const brass=0xae824c, champagne=0xe7c58e, pearl=0xffedc6, led=0xffcd82;
  const black=0x12141e, wood=0x6c493d, stone=0x534647, rib=0x392e30;
  type Pos=[number,number,number];
  function sheet(w:number,h:number,paint:(g:any)=>void) {
    const el=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
    el.width=w;el.height=h;paint(el.getContext('2d'));
    const tex=new T.CanvasTexture(el as any);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return new T.MeshBasicMaterial({map:tex,toneMapped:false});
  }
  // Light from the suspended sign and screen falls on book-matched stone.
  // Bake the glints so they do not require another reflection pass.
  const paving=sheet(768,1152,g=>{
    g.fillStyle='#292735';g.fillRect(0,0,768,1152);
    let n=51;
    const rnd=()=>{n=n*16807%2147483647;return n};
    for(let i=0;i<12;i++)for(let j=0;j<18;j++){
      const v=31+rnd()%9;
      g.fillStyle='rgb('+v+','+(v-1)+','+(v+6)+')';g.fillRect(i*64,j*64,63.5,63.5);
      g.fillStyle='#ffffe116';g.fillRect(i*64+1,j*64,62,.6);
    }
    g.globalCompositeOperation='lighter';
    for(const s of sides){
      for(let j=0;j<6;j++){
        const x=384+s*(j===0?125:282),z=255+j*145;
        const glow=g.createRadialGradient(x,z,1,x,z,115);
        glow.addColorStop(0,'#bea37672');glow.addColorStop(1,'#87593900');
        g.fillStyle=glow;g.fillRect(x-115,z-115,230,230);
      }
      for(let j=0;j<1800;j++){
        const y=250+rnd()%760,x=384+s*((rnd()%107)+(rnd()%58)-24);
        g.fillStyle=s<0?'#cd51dd08':'#35a9e508';g.fillRect(x,y,7+rnd()%30,rnd()%6);
      }
      for(let j=0;j<2100;j++) {
        const x=384+s*(116+rnd()%15+rnd()%13);
        g.fillStyle='#ffbf8633';g.fillRect(x,245+rnd()%907,rnd()%6,1);
      }
    }
  });
  const floor=new T.Mesh(new T.PlaneGeometry(16,24),paving);
  floor.rotation.x=-Math.PI/2;floor.position.set(0,.142,-12);d.root.add(floor);
  b(0,.035,-12,16,.2,24,black);
  b(0,3.7,-23.85,16,7.4,.25,rib);
  b(0,7.18,-12,16,.25,24,black);
  b(0,5.55,-19.32,16,3.62,.4,rib);
  for(const s of sides) {
    b(s*7.88,3.67,-12,.22,7.34,24,wood);
    b(6*s,3.57,-.1,4,7.1,.2,rib);
    for(let k=0;k<2;k++)b((2.31+.14*k)*s,.148,-9.36,k?.018:.074,.008,18.7,k?champagne:brass,'metal');
    b(2.368*s,.148,-9.36,.018,.009,18.7,0xad8056,'light');
    b(5.88*s,5.75,-9.43,2.5,2.35,18.8,stone);
    for(let j=0;j<60;j++){
      const z=-.25-j*.31;
      b(4.624*s,5.68,z,.16,2.17,.076,j%4?wood:brass,'wood');
    }
    b(4.5*s,4.735,-9.41,.26,.05,18.8,led,'light');
    b(4.5*s,6.705,-9.41,.32,.095,18.8,pearl,'warm');
    for(let i=0;i<4;i++){
      b(s*(3.97-i*.245),6.83+i*.066,-9.45,.182,.15,18.82,i%2?wood:brass);
    }
    for(let j=0;j<7;j++){
      const z=-.12-j*2.83;
      // Faceted ceiling spine echoing the stadium crown.
      edge([0,6.98,z-2.1],[s*3.61,6.87,z],.22,brass);
      edge([0,6.832,z-2.1],[s*3.61,6.736,z],.047,pearl,'light');
      edge([0,6.81,z-2.3],[s*3.61,6.72,z-.2],.019,led,'light');
      const x=s*3.73;
      d.cyl(x,6.712,z,.149,.048,black);
      d.cyl(x,6.671,z,.109,.044,pearl,'light');
      d.glow(x,6.58,z,1.34,led);
    }
  }
  b(0,6.08,-.1,8,2.12,.18,rib);
  // Illuminated exhibition plinths and bench seating, outside the aisle.
  for(const side of sides){
    for(const z of [-4.5,-12.8]){
      b(side*6.75,.34,z,1.5,.39,1.88,0x6e6565);
      b(side*6.75,.64,z,1.47,.22,1.85,0x927769,'wood');
      b(side*6.75,.18,z,1.52,.035,1.9,0xffc78b,'light');
      d.glow(side*6.75,.14,z,1.42,led);
    }
    for(const z of [-8.05,-16.45]){
      b(side*6.67,.58,z,1.22,.94,.93,black);
      b(side*6.67,1.075,z,1.26,.06,.97,champagne,'metal');
      for(const x of [-.49,.49])for(const zz of [-.36,.36])
        b(side*6.67+x,1.8,z+zz,.026,1.4,.026,brass,'metal');
      b(side*6.67,2.52,z,1.24,.07,.95,black);
      b(side*6.67,2.46,z,1.09,.037,.81,pearl,'light');
    }
  }
  // Backlit fluted headwall.
  for(let j=-20;j<=20;j++) {
    b(j*.22,5.55,-18.99,.102,3.14,.14,j%4?brass:wood,'wood');
    if(j%4===0)b(j*.22,5.58,-18.909,.022,3.2,.024,led,'light');
  }
  function bay(id:number,x:number,z:number,width:number,yaw:number) {
    const cos=Math.cos(yaw),sin=Math.sin(yaw),half=width/2;
    const p=(a:number,y:number,c:number):Pos=>[x+a*cos+c*sin,y,z-a*sin+c*cos];
    const box=(a:number,y:number,c:number,w:number,h:number,l:number,color:number,t='matte')=>
      b(...p(a,y,c),w,h,l,color,t,yaw);
    const tenant=venues[id-1];
    for(const s of sides){
      box(s*(half-.09),2.42,.018,.18,4.6,.33,brass,'metal');
      box(s*(half-.12),2.4,.193,.038,4.52,.041,tenant?pearl:0xce9a60,'warm');
      box(s*(half-.18),.27,.07,.27,.25,.33,black);
      box(s*(half-.18),.414,.075,.27,.036,.31,brass);
    }
    box(0,4.99,-.51,width,1.31,1.25,rib);
    box(0,4.26,.04,width-.12,.743,.205,black);
    box(0,4.63,.127,width,.027,.043,brass,'metal');
    box(0,3.899,.131,width,.043,.057,tenant?pearl:0xb78b5a,'light');
    d.panel('bay'+String(id).padStart(2,'0'),...p(0,4.252,.159),.54,.493,yaw);
    for(const s of sides){
      box(s*(half*.5+.16),4.258,.165,half-.645,.014,.017,0xb99961,'light');
      d.glow(...p(s*(half-.38),3.84,.18),.68,led);
    }
    if(!tenant){
      // Recessed ribbed steel, mechanical rails, latch and padlock.
      box(0,1.99,-.146,width-.32,3.75,.185,0x171c26);
      for(let i=0;i<27;i++){
        box(0,.282+i*.134,-.013,width-.39,.12,.092,0x4a4b55,'metal');
        box(0,.332+i*.134,.033,width-.4,.013,.012,0x89837f);
      }
      box(0,.221,.053,width-.36,.103,.112,black);
      box(0,1.72,.063,.41,.19,.066,0x12131a);
      box(0,1.72,.113,.284,.033,.06,brass,'metal');
      for(const s of sides)box(s*.04,1.658,.141,.014,.129,.024,champagne,'light');
      box(0,1.565,.14,.14,.126,.085,0xe0b879,'light');
      box(0,1.56,.186,.018,.044,.016,black);
      return;
    }
    // Active tenant. The gallery itself has no company branding.
    box(0,2.907,.01,width-.3,1.893,.219,black);
    d.panel(tenant.screen,...p(0,2.916,.128),width-.404,1.745,yaw);
    box(0,2.008,.132,width-.25,.038,.03,pearl,'light');
    box(0,1.11,-1.61,width,2.08,.21,wood);
    for(let k=-10;k<=10;k++){
      box(k*(width-.26)/21,1.096,-1.479,.083,1.91,.09,k%3?brass:wood,'wood');
    }
    for(const s of sides){
      box(s*(half-.17),1.03,-.8,.2,1.89,1.72,rib);
      box(s*(half-.475),1.06,-1.4,.036,1.82,.032,pearl,'light');
      box(s*.688,1.067,-.05,.043,1.84,.071,champagne,'metal');
      box(s*.092,1.067,.034,.028,.545,.035,pearl,'light');
    }
    box(0,.5,-.87,2.45,.701,.418,wood);
    box(0,.8,-.85,2.48,.102,.481,champagne);
    box(0,.727,-.646,2.43,.028,.048,led,'light');
    box(0,.405,-.66,2.412,.395,.025,black);
    d.panel(tenant.screen,...p(0,1.361,-1.393),1.676,.696,yaw);
    box(0,.19,.05,width-.414,.062,.15,champagne,'metal');
    for(const s of sides){
      d.pool(...p(s*1.11,.154,.15),2.61,4.92,s<0?0xf5279f:0x2381ef,.59,true);
      d.glow(...p(s*1.92,2,.178),1.34,s>0?0x65baff:0xff59c6);
    }
  }
  bay(1,0,-18.8,4.6,0);
  for(const side of sides){
    const gap=side===-1?0:1;
    bay(2+gap,3.882*side,-17.775,3.9,-side*.563);
    for(let j=0;j<2;j++)bay(4+gap+2*j,5.79*side,-13.58+5.99*j,6.36,-side*1.489);
    b(side*6.44,2.457,-2.5,1.4,4.82,5.1,rib);
    for(let j=0;j<3;j++){
      const z=-4.658-j*5.925,x=side*5.42;
      b(x,2.33,z,.42,4.477,.435,wood,'wood');
      b(x-.226*side,2.481,z,.031,4.175,.064,led,'light');
      b(x,.322,z,.685,.363,.701,brass,'metal');
      d.glow(x-.25*side,4.16,z,1.34,led);
    }
  }
  // Exhibitor showcases and lounge alcoves remain on the outside edges.
  // Nothing is placed in the entrance sightline or main aisle.
  for(const side of sides){
    for(const z of [-6.2,-11.9]){
      const x=side*6.92;
      b(x,.25,z,1.3,.22,1.68,0x5b5557);
      b(x,.96,z,1.21,1.15,1.53,0x8c7869,'wood');
      b(x,1.57,z,1.26,.075,1.58,0xe0c4a2,'metal');
      for(const dx of [-.49,.49])for(const dz of [-.64,.64])
        b(x+dx,2.13,z+dz,.033,1.03,.033,brass,'metal');
      b(x,2.67,z,1.25,.085,1.58,black);
      b(x,2.62,z,1.08,.027,1.4,pearl,'light');
    }
    for(const z of [-3.1,-9.3,-15.2]){
      b(side*7.7,3.18,z,.075,1.42,2.1,0x342c36,'metal');
      b(side*7.64,3.18,z,.035,1.3,1.98,0x65778e,'glass');
      for(const dz of [-.99,.99])b(side*7.6,3.18,z+dz,.04,1.43,.055,champagne,'metal');
      b(side*7.59,2.48,z,.043,.05,2.05,led,'light');
    }
  }
  // Suspended enamel sign, physically centered in the portal.
  const sign=sheet(1280,256,g=>{
    g.fillStyle='#16161b';g.fillRect(0,0,1280,256);
    g.strokeStyle='#bb884e';g.lineWidth=3;g.strokeRect(12,12,1256,232);
    g.fillStyle='#ffe4b4';g.textAlign='center';g.direction='rtl';
    g.font='bold 139px "Noto Sans Arabic", "Geeza Pro", Arial, sans-serif';
    const txt='شركات الفعاليات',m=g.measureText(txt),hh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
    g.save();g.translate(640,99);g.scale(Math.min(1.1,1150/m.width),127/(hh||139));
    g.fillText(txt,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);g.restore();
    g.direction='ltr';g.font='500 39px Arial,sans-serif';g.fillStyle='#caac79';
    g.fillText('E V E N T   C O M P A N I E S',640,219);
  });
  const board=new T.Mesh(new T.PlaneGeometry(6,1.2),sign);
  board.position.set(0,5.477,-14.316);d.root.add(board);
  b(0,5.477,-14.46,6.09,1.284,.245,brass,'metal');
  for(const s of sides) {
    b(s*2.39,6.421,-14.48,.036,.88,.05,champagne,'metal');
    b(s*3.02,5.473,-14.315,.026,1.26,.032,led,'light');
  }
}
