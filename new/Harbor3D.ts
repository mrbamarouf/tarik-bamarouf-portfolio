import * as T from 'three';
import type { DistrictKit } from './DistrictKit';

// One etched metal atlas and one draw call for all six faces of every box.
// Seam relief, castings, hinges and stencils are painted at load time so
// the distant stacks carry the same detail without thousands of thin meshes.
function cargoYard(d:DistrictKit, paints:number[]) {
  const atlas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,1024):document.createElement('canvas');
  atlas.width=atlas.height=1024;
  const g=atlas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  let seed=409;
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
  function fill(x:number,y:number,w:number,h:number,c:string){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  const light='#fff6de60', dark='#10182388', seam='#131924cc';
  function weather(w:number,h:number) {
    const patina=g.createLinearGradient(0,0,0,h);
    patina.addColorStop(0,'#14171fc2');patina.addColorStop(.08,'#36281912');
    patina.addColorStop(.42,'#fff2db0a');patina.addColorStop(.86,'#19293425');
    patina.addColorStop(1,'#0f151fcc');
    g.fillStyle=patina;g.fillRect(0,0,w,h);
    for(let i=0;i<w/4;i++){
      const x=rand()*w,y=rand()>.53?4+rand()*11:h-9-rand()*10;
      fill(x,y,1+rand()*3,Math.min(h-y,1+rand()*rand()*46),rand()>.34?'#73321444':'#fff7de17');
      fill(x,rand()*h,rand()*3,1.2,rand()>.55?'#35171194':'#fff4d14d');
    }
  }
  function frame(w:number,h:number){
    for(const x of [0,w-7]){
      fill(x,0,7,h,dark);fill(x+1,1,2,h-2,light);
      for(const y of [0,h-6]){
        fill(x,y,7,6,'#a49078');fill(x+1,y+1,5,4,seam);
      }
    }
    for(const y of [1,h-6]){
      fill(7,y,w-14,5,dark);fill(7,y,w-14,1,light);
    }
  }
  function stamp(num:number,lightPaint:boolean){
    g.fillStyle=lightPaint?'#162933':'#f2efdb';
    g.font='bold 9px monospace';g.fillText('22G1',0,0);
    g.font='bold 8px monospace';g.fillText('JEDU '+num,0,-10);
    fill(4,87,18,12,'#edb039');fill(7,90,12,2,seam);fill(7,94,8,2,seam);
  }
  for(let i=0;i<paints.length;i++){
    const paint='#'+paints[i].toString(16).padStart(6,'0');
    const tx=(i%2)*512,ty=Math.floor(i/2)*204;
    const num=111100+Math.floor(rand()*838899);
    g.save();g.translate(tx,ty);
    fill(0,0,512,204,paint);
    // Long corrugated panels with a rolled edge and a recessed inner web.
    for(let j=0;j<19;j++){
      const u=9+j*17.5;
      fill(u,8,8,138,'#0c1a2c36');
      fill(u,10,2.5,134,'#0d182a88');fill(u+7,10,2.5,134,light);
      fill(u+10,10,6,135,rand()>.5?'#ffe5bd12':'#0e22321f');
    }
    weather(348,154);frame(348,154);
    g.save();g.translate(285,34);stamp(num,i===2);g.restore();
    fill(10,9,39,15,dark);
    g.fillStyle='#e4e4d8';g.font='bold 10px monospace';g.fillText('20 FT',14,20);
    // Both cargo doors, weather seals, four steel rods and their hasps.
    g.translate(354,0);
    for(const x of [8,79]){
      for(let y=9;y<140;y+=27){
        fill(x,y,68,24,dark);fill(x,y+1,66,19,paint);
        fill(x,y+1,66,2,light);fill(x,y+19,66,1,seam);
      }
    }
    weather(154,154);frame(154,154);
    fill(75,5,4,144,seam);
    g.save();g.translate(91,38);stamp(num,i===2);g.restore();
    for(const x of [16,65,86,135]){
      fill(x,6,5,142,seam);fill(x,6,3,142,'#8a9b9d');fill(x,6,1,142,'#e9e3ce');
      for(const y of [12,60,131]){
        fill(x-2,y,7,6,dark);fill(x-2,y,7,2,'#aaaeb2');
      }
      const handle=x===16||x===86?x:x-14;
      fill(handle,92,18,5,dark);fill(handle,92,18,2,'#d4cabc');
    }
    for(const x of [5,144])for(const y of [19,54,89,124])fill(x,y,7,8,'#788787');
    g.restore();
    // Narrow atlas strip for roof ribbing, stretched across the short axis.
    for(let j=0;j<23;j++){
      const x=tx+7+j*15;
      fill(x,ty+162,6,34,'#19243152');fill(x+4,ty+162,2,34,light);
    }
  }
  const map=new T.CanvasTexture(atlas as any);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
  const positions:number[]=[],uv:number[]=[],color:number[]=[],indices:number[]=[];
  function unit(x:number,y:number,z:number,paint:number,mode:'end'|'side'|'ship'|'far'){
    const end=mode==='end', index=paints.indexOf(paint);
    const ox=512*(index%2),oy=204*Math.floor(index/2);
    const a=3.024,b=1.212,h=2.558;
    const shade=1.10+rand()*.16;
    function face(origin:number[],u:number[],v:number[],left:number,top:number,w:number,t:number,level:number){
      const start=positions.length/3;
      for(const [p,q] of [[0,0],[1,0],[1,1],[0,1]]){
        const ax=origin[0]+p*u[0]+q*v[0],az=origin[2]+p*u[2]+q*v[2];
        positions.push(x+(end?-az:ax),y+.01+origin[1]+p*u[1]+q*v[1],z+(end?ax:az));
        uv.push((ox+left+2+p*(w-4))/1024,1-(oy+top+2+(1-q)*(t-4))/1024);
        const k=shade*level*(q?1:.81);
        color.push(k,k,k);
      }
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
    for(const sign of [-1,1]){
      face([-sign*a,0,sign*b],[sign*2*a,0,0],[0,h,0],0,0,348,154,.99);
      face([sign*a,0,sign*b],[0,0,-sign*2*b],[0,h,0],354,0,154,154,.94);
    }
    face([-a,h,b],[2*a,0,0],[0,0,-2*b],0,160,348,38,1);
    if(y>2.6)face([-a,0,-b],[2*a,0,0],[0,0,2*b],0,160,348,38,.45);
  }
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const boxes=new T.Mesh(geo,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.60,metalness:.12}));
    boxes.name='Freight stacks';boxes.castShadow=boxes.receiveShadow=true;
    d.root.add(boxes);
  }
  return {unit,finish};
}
// Coordinates are relative to the berth, in metres. The office and the traffic
// lane remain independent of this fixed port infrastructure.
export function buildHarbor(d: DistrictKit,extra=0) {
  yardSurface(d,extra);
  const iron = 0x34444c, black = 0x17232a, steel = 0xb4bcbc;
  const ivory = 0xe2e1ce, amber = 0xffba5e, ice = 0xffefce, safety = 0xeba036;
  const colours = [0xc35229, 0x186472, 0xc1bfac, 0x293f59, 0xb3452c, 0x953621, 0x2c6d60, 0xd79331, 0x334b65];

  const {unit,finish}=cargoYard(d,[...colours,0x336a79]);

  function lamp(x:number, y:number, z:number, colour=ice, size=.9) {
    d.box(x,y,z,.26,.119,.14,colour,'warm');
    d.glow(x,y,z+.08,size,colour);
  }

  function stack(x:number,z:number,end:boolean,paints:number[]) {
    paints.forEach((c,i)=>unit(x,.012+2.58*i,z,colours[c],end?'end':'side'));
  }
  // A clear view down the central haul road separates the two stacks.
  stack(-22.32,-12.64,true,[8,0]);
  stack(-19.77,-12.64,true,[1]);
  stack(-21.02,-18.23,false,[3,4,2]);
  stack(-12.37,-11.04,false,[4]);
  stack(-12.99,-13.7,false,[6,0]);
  stack(13.72+extra,-18.14,false,[8,0,3]);
  stack(13.69+extra,-15.53,false,[0,2]);
  stack(11.46+extra,-10.99,true,[1]);
  stack(14.03+extra,-10.99,true,[5,7]);
  stack(16.6+extra,-10.99,true,[3,6]);

  // The feeder ship is built from a set of transverse sections. Taper
  // below the load line, bow flare and the stern transom all follow the
  // same stations. The deck closes the hull under the cargo stacks.
  const seaZ=-36.75, red=0xad392b;
  type Vec=[number,number,number];
  const xyz:number[]=[],rgb:number[]=[],tri:number[]=[];
  const paint=new T.Color();
  function panel(a:Vec,b:Vec,c:Vec,e:Vec,tint:number,shadow=1){
    const n=xyz.length/3;
    xyz.push(...a,...b,...c,...e);
    paint.set(tint);
    for(const k of [shadow,shadow,1,1])rgb.push(paint.r*k,paint.g*k,paint.b*k);
    tri.push(n,n+1,n+2,n,n+2,n+3);
  }
  // x at rail, beam at rail, stem rake, forecastle rise
  const stations=[
    [-50.6,0,2.01,1.09],[-49.52,1.47,1.74,.97],[-48,3.16,1.2,.83],
    [-46,4.91,.81,.62],[-44,5.92,.46,.35],[-42.6,6.28,.16,.17],
    [-41.3,6.42,0,0],[-39,6.42,0,0],[-9.4,6.42,0,0],[.9,6.42,0,0],
    [2.3,6.26,-.21,0],[3.14,5.83,-.36,0],[3.79,4.98,-.59,0],[4.16,3.85,-.81,0]
  ];
  function rib(i:number,y:number,side:number):Vec{
    const [x,w,rake,rise]=stations[i];
    const u=(2.81-y)/5.31;
    return [x+rake*u,y+Math.max(0,1-u*1.63)*rise,seaZ+side*w*(1-.056*u-.17*u**4)];
  }
  for(let i=1;i<stations.length;i++){
    for(const [lo,hi,tint] of [[-2.5,-.24,0x9c3e2d],[-.24,-.12,0x592926],[-.12,2.4,0x1e4257],[2.4,2.53,ivory],[2.53,2.81,0x173544]]){
      for(const side of [-1,1]){
        const [u,v]=side>0?[i-1,i]:[i,i-1];
        panel(rib(u,lo,side),rib(v,lo,side),rib(v,hi,side),rib(u,hi,side),tint,.71);
      }
      if(i===stations.length-1)panel(rib(i,lo,1),rib(i,lo,-1),rib(i,hi,-1),rib(i,hi,1),tint,.75);
    }
    panel(rib(i-1,2.81,1),rib(i,2.81,1),rib(i,2.81,-1),rib(i-1,2.81,-1),0x44595b);
  }
  // Low pin rails and a forecastle windlass. The ropes terminate at quay
  // bollards. Their sag is modelled with a midpoint rather than a curve.
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const [x,y,z]=rib(i,2.81,side), [u,v,w]=rib(i+1,2.81,side);
      for(const h of [.38,.85])d.beam([x,y+h,z],[u,v+h,w],.049,ivory);
      d.box(x,y+.42,z,.049,.84,.049,steel,'metal');
    }
    d.cyl(-45.1,3.57,seaZ+side*1.61,.41,.82,iron,'metal');
    d.cyl(-45.1,4.006,seaZ+side*1.61,.49,.081,safety,'metal');
  }
  for(const x of [-38,-31,-24,-17,-10,-3,1.4]){
    d.box(x,2.14,-30.36,.58,.178,.073,0x0a1219);
    lamp(x,2.51,-30.27,amber,.69);
    d.box(x,1.12,-30.4,.074,2.3,.093,0x193648);
  }
  for(const [x,b] of [[-42,-29],[2.5,7],[-.55,-11]]){
    const mid:Vec=[(x+b)/2,1.02,-27.78];
    d.beam([x,2.82,-30.52],mid,.089,0xb8a789);
    d.beam(mid,[b,.44,-25.05],.089,0xb8a789);
  }
  // Hawse pipes and stowed anchors sit against the rake of the bow.
  for(const side of [-1,1]){
    const z=seaZ+side*4.57;
    d.cyl(-46.19,1.64,z,.401,.21,iron,'metal',Math.PI/2);
    d.cyl(-46.19,1.64,z+side*.11,.264,.09,black,'metal',Math.PI/2);
    d.beam([-46.24,1.64,z+side*.16],[-45.93,.52,z+side*.06],.166,iron);
    d.beam([-46.49,.52,z-side*.23],[-45.4,.52,z+side*.36],.156,iron);
    for(const end of [-1,1])d.beam([-45.95+end*.51,.52,z+side*(.06+end*.31)],[-45.95+end*.61,.89,z+side*(.06+end*.36)],.18,iron);
  }
  // A narrow walk aft of the last bay with a fetch of mooring rail.
  for(const h of [3.25,3.68]) {
    d.box(-4.43,h,seaZ+6.33,10.9,.049,.044,ivory);
    d.beam([1.03,h,seaZ+6.33],[3.39,h,seaZ+5.11],.052,ivory);
    d.beam([3.39,h,seaZ+5.11],[4,h,seaZ+3.59],.052,ivory);
  }
  for(let i=0;i<=7;i++)d.box(-9.88+1.56*i,3.26,seaZ+6.33,.052,.895,.052,steel);
  for(const [x,z] of [[3.39,5.11],[4,3.59]]){
    d.box(x,3.26,seaZ+z,.052,.9,.052,steel);
    d.cyl(x-.73,3.11,seaZ+z-.51,.26,.6,iron,'metal');
    d.cyl(x-.73,3.43,seaZ+z-.51,.309,.074,safety,'metal');
  }
  d.cyl(-47.5,5.89,seaZ,.076,4.64,ivory,'metal');
  lamp(-47.5,8.22,seaZ,ice);
  for(const x of [-38.1,-31.94,-25.78,-19.62,-13.46]){
    const col=Math.round((x+38.1)/6.16);
    for(let lane=0;lane<5;lane++){
      const tiers=[2,3,2,2,2][col]-(lane===0&&col%2===1?1:0);
      for(let row=0;row<tiers;row++){
        unit(x,2.832+row*2.58,seaZ+4.99-lane*2.49,colours[(3*col+7*row+lane*5+2)%9],lane===0?'ship':'far');
      }
    }
  }
  // Accommodation block, recessed walkways and separately framed windows.
  const cx=-5.28;
  for(let deck=0;deck<3;deck++){
    const base=2.81+2.39*deck;
    d.box(cx,base+1.19,seaZ,6.61,2.38,7.68,0xdadfdc);
    d.box(cx,base+2.326,seaZ,7.04,.142,9.03,ivory);
    d.box(cx,base+.137,seaZ,6.64,.228,7.76,0x54636b);
    for(const side of [-1,1]){
      const z=seaZ+side*3.865,rail=seaZ+side*4.44;
      for(let j=-3;j<=2;j++){
        const lit=(j+deck*3)%4===1||j+deck===-2;
        d.box(cx+j*.86,base+1.46,z,.58,.674,.083,lit?0xffca86:0x263d4b,lit?'warm':'glass');
      }
      d.box(cx+2.58,base+1.03,z,.75,1.93,.078,0x6a787b);
      d.box(cx+2.58,base+1.38,z+side*.055,.4,.48,.065,0x223747,'glass');
      d.box(cx,base+2.19,rail,6.89,.106,.124,0x40515a,'metal');
      if(deck){
        d.box(cx,base+.89,rail,6.86,.058,.058,ivory);
        d.box(cx,base+.48,rail,6.86,.04,.04,steel);
        for(let j=-2;j<=2;j++)d.box(cx+1.7*j,base+.455,rail,.047,.91,.047,ivory);
      }
      if(side>0)lamp(cx+2.55,base+2.134,rail+.032,ice,1.19);
    }
  }
  // Projecting bridge wings, dark visor, tilted glass and navigation lights.
  const wing=10.04;
  d.box(cx,wing,seaZ,7.35,.28,12.88,ivory);
  d.box(cx,wing+.55,seaZ,6.78,.95,12.1,0xeae8d9);
  d.box(cx,wing+1.56,seaZ,6.75,1.18,12.03,0x11232d);
  d.box(cx,wing+2.2,seaZ,7.78,.169,12.96,ivory);
  d.box(cx,wing+2.058,seaZ,7.68,.129,12.88,iron);
  for(const side of [-1,1]){
    const z=seaZ+side*6.14;
    for(let i=-3;i<=3;i++){
      const lit=side===1&&(i===-2||i===1||i===2);
      d.box(cx+i*.949,wing+1.553,z,.86,.91,.066,lit?0xffd19a:0x486980,lit?'warm':'glass',0,side*.19);
    }
    for(let i=-5;i<=5;i++)
      d.box(cx+side*3.49,wing+1.553,seaZ+i*1.071,.076,.913,.978,0x385365,'glass',0,0,-side*.19);
    // Recessed bridge nameplate and horizontal wiper rail under the glazing.
    d.box(cx,wing+.74,seaZ+side*6.069,6.78,.066,.069,steel,'metal');
    d.box(cx,wing+.453,seaZ+side*6.086,1.9,.418,.078,0x294250);
    for(let j=-3;j<=3;j++)d.box(cx+.217*j,wing+.45,seaZ+side*6.135,.136,.181,.024,steel);
    d.beam([cx-2,wing-1.82,seaZ+side*3.78],[cx-2,wing-.1,z],.19,ivory);
    d.beam([cx+2,wing-1.82,seaZ+side*3.78],[cx+2,wing-.1,z],.19,ivory);
    lamp(cx-3.39,wing+.48,seaZ+side*6.134,side>0?0xff3528:0x28ffac,1.83);
    lamp(cx+3.44,wing+.024,seaZ+side*6.39,ice,1.59);
    d.box(cx,wing+2.51,z,7.51,.055,.059,steel);
    for(const a of [-3.61,0,3.61])d.box(cx+a,wing+2.394,z,.06,.36,.056,ivory);
  }
  // Enclosed orange rescue launch in its davits. Lofted in the same mesh
  // as the freighter so the two shells need just one material and draw.
  const lifeboat=[[-2.86,0],[-2.38,.62],[-1.74,.94],[-1.26,.94],[-.63,.94],[-.45,.94],[.18,.94],[.36,.94],[.99,.94],[1.83,.94],[2.54,.56],[2.73,0]];
  const outline=[[-.8,0],[-.17,.98],[.23,.98],[.64,.66],[.79,0],[.64,-.66],[.23,-.98],[-.17,-.98]];
  function boatPoint(i:number,j:number):Vec{
    const [x,r]=lifeboat[i], [y,z]=outline[j%8];
    return [cx+x,5.11+y*r,seaZ+5.45+z*r];
  }
  for(let i=1;i<lifeboat.length;i++)for(let j=0;j<8;j++){
    const colour=j===1||j===6?0xf3741f:j===2&&(i===4||i===6||i===8)?0x203442:j===7||j===0?0xb63b12:0xff8f2a;
    panel(boatPoint(i-1,j),boatPoint(i,j),boatPoint(i,j+1),boatPoint(i-1,j+1),colour,.81);
  }
  d.box(cx,5.034,seaZ+6.375,3.68,.063,.062,0x492f26);
  d.box(cx,5.137,seaZ+6.375,3.51,.058,.061,ivory);
  for(const x of [cx-1.97,cx+1.97]){
    d.beam([x,5.06,seaZ+4.42],[x,6.67,seaZ+5.19],.142,ivory);
    d.box(x,6.68,seaZ+5.41,.14,.173,.68,ivory);
    d.box(x,6.14,seaZ+5.52,.063,1.02,.061,black);
    d.box(x,5.133,seaZ+6.24,.118,.34,.05,ivory);
  }
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  shell.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  shell.setIndex(tri);shell.computeVertexNormals();
  const ship=new T.Mesh(shell,new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.21}));
  ship.name='Feeder and rescue craft';ship.castShadow=ship.receiveShadow=true;
  d.root.add(ship);
  // Engine casing, exhaust cowls, radar arrays, stays and the masthead.
  d.box(.023,7.06,seaZ,2.8,8.5,4.3,red);
  d.box(.023,10.17,seaZ,2.84,.37,4.35,ivory);
  d.box(.023,11.19,seaZ,2.86,1.49,4.35,black);
  for(const dz of [-1,1])d.cyl(.023,12.29,seaZ+dz,.5,1.54,iron,'metal');
  for(let i=0;i<6;i++)d.box(0,8.22+i*.227,seaZ+2.167,1.92,.123,.073,iron,'metal');
  d.cyl(cx,15.27,seaZ,.124,6.22,ivory,'metal');
  for(const y of [13.84,15.61,17.01])d.box(cx,y,seaZ,.184,.134,19.41-y,steel,'metal');
  for(const side of [-1,1]){
    d.beam([cx,16.98,seaZ],[cx+side*2.83,12.28,seaZ+side*4.93],.044,steel);
    d.cyl(cx+2.01,12.77,seaZ+side*4.11,.258,1.04,ivory,'metal');
    d.cyl(cx+2.01,13.38,seaZ+side*4.11,.461,.708,ivory);
    d.cyl(cx-2.62,13.84,seaZ+side*4.15,.049,3.15,ivory,'metal');
  }
  d.cyl(cx,16.01,seaZ+1.37,.28,.71,ivory,'metal');
  d.box(cx,16.42,seaZ+1.37,2.69,.2,.347,ivory,'metal',.6);
  // Warm deck spill fades into the hull. These are baked light footprints
  // using the existing light atlas and following the scene daylight cycle.
  for(const x of [cx-2.5,cx+2.5]){
    d.pool(x,2.835,seaZ+5.16,3.66,2.27,0xffbc74,.43,true);
    lamp(x,10.04,seaZ+6.446,0xffdfa9,1.23);
  }
  lamp(cx,18.45,seaZ,0xff4635,1.327);
  lamp(cx,17.13,seaZ+1.16,ice,1.48);

  // Quayside container cranes. All four wheel assemblies run on the same two
  // rails; the stays meet the head of each A-frame above a twin box boom.
  for(const z of [-16.39,-24.21]){
    d.box(-16,.059,z,27.78,.117,.218,iron,'metal');
    d.box(-16,.128,z,27.78,.053,.122,steel,'metal');
  }
  function gantry(x:number,h:number,cargo:boolean){
    const paint=cargo?0xc86031:0xa6482a, shade=cargo?0x9c4624:0x75372c;
    const height=h+7.84;
    // Floodlights along the inner walkway and downstage service platform.
    for(const side of [-1,1]){
      const px=x+side*1.66;
      d.box(px,7.4,-15.86,.84,.332,.42,iron,'metal');
      d.box(px,7.32,-15.637,.727,.199,.054,ice,'warm');
      d.glow(px,7.3,-15.57,1.667,ice);
      d.box(px,h+.29,-10.23,.59,.425,.24,amber,'warm');
      d.glow(px,h+.29,-10.02,1.33,amber);
    }
    d.box(x,h-.216,-10.18,3.66,.784,.15,iron,'metal');
    for(let j=-4;j<=4;j++)d.box(x+j*.38,h-.216,-10.095,.162,.729,.026,safety,'matte',0,0,-.37);
    for(const side of [-1,1]){
      const leg=x+side*2.18, head=x+side*1.46;
      for(const z of [-16.39,-24.21]){
        for(const offset of [-.649,0,.649])
          d.cyl(leg+offset,.46,z,.309,.38,black,'rubber',Math.PI/2);
        d.box(leg,.831,z,2.23,.687,.685,safety,'metal');
        for(let n=-2;n<=2;n++)d.box(leg+.431*n,.831,z+.347,.182,.673,.031,black,'rubber',0,0,-.334);
        d.beam([leg,1.06,z],[head,h-.59,z+.35],.693,paint,'metal');
        d.beam([leg,5.08,z],[head,8.757,-20.44],.314,shade,'metal');
      }
      d.box(leg,.951,-20.27,.53,.54,7.2,iron,'metal');
      d.box(x+side*1.876,7.68,-20.07,.559,.687,8.59,paint,'metal');
      d.beam([leg,7.92,-16.385],[head,h-1.1,-24.08],.192,paint,'metal');
      d.beam([leg,7.92,-24.08],[head,h-1.1,-16.385],.192,paint,'metal');
      d.beam([head,h+.29,-16.1],[head,height,-23.2],.453,paint,'metal');
      d.beam([head,h+.29,-24.04],[head,height,-23.2],.569,shade,'metal');
      for(const z of [-46.35,-38.51,-30.1,-10.83])
        d.beam([head,height,-23.17],[head,h+.541,z],.088,iron,'metal');
      d.box(head,h,-28.47,.486,1.07,36.31,paint,'metal');
      d.box(head,h-.611,-28.47,.65,.166,36.36,shade,'metal');
      d.box(head,h+.623,-28.47,.76,.142,36.36,steel,'metal');
      d.box(head+side*.355,h+1.337,-28.47,.051,.055,36.36,iron,'metal');
      for(let j=0;j<=20;j++)d.box(head+side*.355,h+.96,-46.56+j*1.809,.052,.822,.052,iron,'metal');
      for(let j=0;j<4;j++)d.box(head,h,-46.42+j*.7,.497,1.09,.365,ivory,'metal');
      // Steel access ladder along the landward pier.
      for(const dx of [-.231,.231])
        d.beam([leg+dx,1,-15.946],[head+dx,h-.61,-15.63],.044,steel,'metal');
      for(let y=1.14;y<h-.65;y+=.456){
        const f=(y-1)/(h-1.6);
        d.box(leg+(head-leg)*f,y,-15.939+.316*f,.484,.044,.044,steel,'metal');
      }
      for(const z of [-12.6,-21.3,-31.64,-44.5])
        lamp(head+side*.19,h-.79,z,ice,1.25);
    }
    for(const z of [-16.138,-23.929]){
      d.box(x,7.738,z,4.045,.761,.632,paint,'metal');
      d.box(x,h-.959,z,3.69,.808,.621,paint,'metal');
    }
    d.box(x,height,-23.188,3.565,.508,.542,paint,'metal');
    for(const s of [-1,1]){
      lamp(x+s*1.481,height+.374,-23.187,0xff4723,.83);
      d.beam([x+s*1.445,h+1,-23.96],[x-s*1.445,height-.24,-23.2],.133,iron,'metal');
    }
    for(let j=0;j<=17;j++)
      d.box(x,h,-46.41+j*2.096,3.1,.281,.177,iron,'metal');
    // Machinery house, maintenance catwalk and operator cabin.
    d.box(x,h+1.68,-13.746,3.274,1.957,4.816,ivory);
    d.box(x,h+2.716,-13.746,3.512,.166,5.074,iron,'metal');
    for(let j=0;j<7;j++)d.box(x-.616,h+1.08+j*.16,-11.304,1.434,.071,.084,iron,'metal');
    d.box(x+.873,h+1.77,-11.284,.938,.698,.105,0x315369,'glass');
    lamp(x,h+2.49,-11.104,amber,1.45);
    const trolley=cargo?-29.32:-33.6;
    d.box(x,h-.843,trolley,3.711,.476,4.052,iron,'metal');
    d.box(x+1.306,h-1.971,trolley,1.331,1.826,1.911,safety,'metal');
    d.box(x+1.306,h-1.849,trolley,1.351,1.035,1.961,0x2c4652,'glass');
    lamp(x+1.306,h-2.95,trolley,ice,1.632);
    const hook=h-(cargo?4.34:3.036);
    for(const a of [-1,1])for(const b of [-1,1])
      d.beam([x+a*.895,h-.95,trolley+b*1.537],[x+a*2.36,hook,trolley+b*.921],.053,black,'metal');
    d.box(x,hook,trolley,5.56,.318,1.982,safety,'metal');
    for(let j=0;j<11;j++)d.box(x-2.5+.5*j,hook,trolley+1,.263,.318,.03,black);
    if(cargo)unit(x,hook-2.735,trolley,0x336a79,'side');
  }
  gantry(-13.6,16.9,true);
  gantry(-26.4,15.2,false);
  finish();
}

// The dock is level with the pier entrance. Bake joints, drain grates,
// tyre scuffs and loading-bay paint into one surface at world-space scale.
function yardSurface(d:DistrictKit,extra:number){
  const width=50+extra, length=23.8;
  const page=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,512):document.createElement('canvas');
  page.width=1024;page.height=512;
  const c=page.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  c.scale(1024/width,512/length);c.translate(30,26);
  let seed=131;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
  function fill(x:number,z:number,w:number,l:number,color:string){
    c.fillStyle=color;c.fillRect(x,z,w,l);
  }
  fill(-30,-26,width,length,'#676969');
  for(let i=-30;i<width-30;i+=4.8)for(let j=-26;j<-2.2;j+=4){
    const m=100+Math.floor(rand()*20);
    fill(i+.037,j+.037,4.748,3.95,'rgb('+m+','+(m+1)+','+(m+1)+')');
    fill(i,j,.037,4,'#283338b3');fill(i,j,4.8,.047,'#2b333aab');
    fill(i+.046,j+.064,4.72,.031,'#c0c1b582');
  }
  for(const z of [-6.74,-6.43,-4.89,-4.56]){
    fill(-30,z,width,.202,'#141e281c');
    fill(-30,z+.065,width,.052,'#10182715');
  }
  for(let i=0;i<width*48;i++){
    const x=rand()*width-30,z=rand()*length-26;
    fill(x,z,.04+rand()*.16,.078,rand()>.49?'#351b1257':'#ffeed948');
  }
  for(let j=0;j<75;j++){
    const x=rand()*width-30,z=rand()*length-26;
    c.fillStyle='#15171b22';c.beginPath();c.ellipse(x,z,.1+.5*rand(),.045+rand()*.27,rand(),0,Math.PI*2);c.fill();
  }
  for(let x=-29.7;x<width-30;x+=4.8){
    fill(x,-3.36,1.26,.4,'#313239');
    for(let i=0;i<16;i++)fill(x+.02+.078*i,-3.32,.03,.32,'#8b8a78');
  }
  for(const i of [-27,-18.7,10.25+extra,18+extra]){
    fill(i,-14.6,.093,6.98,'#f2d8a3');fill(i-.31,-7.72,.73,.12,'#ecd09e');
    for(let j=0;j<3;j++)fill(i-.29+j*.26,-7.21,.13,.11,'#d69f49');
  }
  for(const i of [-24.8,-12.62,14.3+extra]){
    const z=i<-20?-12.5:-11.44;
    const ao=c.createRadialGradient(i,z,1.9,i,z,5.9);
    ao.addColorStop(0,'#070916c7');ao.addColorStop(.5,'#0d132076');ao.addColorStop(1,'#0b112000');
    c.fillStyle=ao;c.fillRect(i-6,z-6,12,12);
  }
  const map=new T.CanvasTexture(page as any);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const floor=new T.Mesh(new T.PlaneGeometry(width,length),new T.MeshStandardMaterial({map,roughness:.86}));
  floor.rotation.x=-Math.PI/2;floor.position.set(width/2-30,.020,-14.1);floor.receiveShadow=true;
  d.root.add(floor);
}
