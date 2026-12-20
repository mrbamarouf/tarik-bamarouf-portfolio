import * as THREE from "three";
import type { DistrictKit } from "./DistrictKit";

type XYZ = [number, number, number];

// Local +z faces the promenade. The stage, rows and rig share an origin so a
// second plot can be placed further down the same walk without respacing it.
export function stageSky(d:DistrictKit){
  for(const s of [-1,1])for(let n=0;n<3;n++){
    const x=s*(2.32+n*3.59),y=11.67-Math.abs(x)*.091;
    d.cone([x,y+.4,-20.12],[x+s*(3.5+n*6.67),35.6,-27.24],.109,1.13,n===1?0x9064ff:s<0?0xff168c:0x47baff,.235);
  }
}
export function buildStage(d: DistrictKit, screenKey = "exscreen") {
  const steel = 0x28303a, black = 0x10151a, slate = 0x313846;
  const champagne = 0xa48fce, trim = 0x78668b, honey = 0xff4ba8;
  const frost = 0xdcefff, ice = 0x47baff, pink = 0xff168c, violet = 0x9064ff;
  const wash=(sign:number)=>sign<0?pink:ice;
  const sides = [-1, 1] as const;

  // Continuous stone apron, dark inset carpet and bronze trims.
  d.box(0, .06, -18.90, 38.8, .16, 31.7, 0x47415b);
  d.box(0, .075, -2.96, 38.8, .08, .19, 0x827995);
  d.box(0, .156, -9.28, 25.3, .036, 11.85, 0x211433, "rubber");
  d.box(0, .186, -8.67, 2.55, .034, 11.61, slate);
  for (const s of sides) {
    d.box(1.31*s,.184,-8.67,.072,.048,11.61,trim,"metal");
    d.box(1.31*s,.214,-8.67,.037,.016,11.61,wash(s),"warm");
    d.box(12.72*s,.18,-9.25,.11,.09,11.9,trim,"metal");
    d.box(12.72*s,.23,-9.25,.058,.017,11.9,wash(s),"warm");
    // Keep both side aisles open to pedestrians coming along the street.
    for (let i=0;i<8;i++){
      const z=-3.68-i*1.53;
      d.box(15.95*s,.157,z,5.96,.018,.025,0x494646);
      d.box(18.5*s,.43,z,.16,.58,.16,steel,"metal");
      d.box(18.5*s,.755,z,.156,.08,.156,wash(s),"warm");
    }
  }
  for (let i=0;i<10;i++){
    const z=-3.65-i*1.12;
    d.box(0,.208,z,2.53,.013,.065,0x776253,"metal");
    d.box(0,.217,z,2.51,.01,.029,violet,"warm");
  }

  // Each chair is a pivoted upholstered bucket on a pedestal. Row radii
  // increase toward the rear, leaving a safety lane around the diamond thrust.
  for (let row=0;row<10;row++) {
    const radius=20+row*1.045;
    for (let col=0;col<14;col++) for(const s of sides){
      const angle=s*(1.84+col*.744+(row%2)*.045)/radius;
      const sn=Math.sin(angle), cs=Math.cos(angle);
      const x=radius*sn, z=-33.16+radius*cs;
      if(Math.abs(x)+Math.abs(z+8.95)<5.54) continue;
      const cloth=(s<0?[0x672450,0x4b244a,0x71335e,0x4d1f56]:[0x243265,0x232957,0x333572,0x273b69])[(col+row*3)%4]!;
      d.box(x,.208,z,.55,.065,.56,black,"metal",angle);
      d.box(x,.385,z,.18,.32,.24,steel,"metal",angle);
      d.box(x,.587,z-.04,.607,.165,.61,cloth,"matte",angle);
      d.box(x+.254*sn,.85,z+.254*cs,.622,.745,.16,0x171b23,"rubber",angle,.108);
      d.box(x+.279*sn,.918,z+.279*cs,.598,.635,.158,cloth,"matte",angle,.108);
      d.box(x+.31*sn,1.217,z+.31*cs,.571,.044,.152,s<0?0x893668:0x3955a3,"matte",angle);
      for(const a of sides) {
        const bx=x+a*.33*cs, bz=z-a*.33*sn;
        d.box(bx,.573,bz,.052,.355,.292,steel,"metal",angle);
        d.box(bx,.79,bz,.084,.084,.588,0x554269,"wood",angle);
      }
    }
  }

  // Raised main deck, two stair flights and a narrow thrust.
  d.box(0,.628,-24.18,30,1.01,12.56,0x1c1239,"metal");
  d.box(0,1.16,-24.18,30.12,.09,12.63,0x382350,"metal");
  d.box(0,1.08,-17.835,30,.045,.05,violet,"warm");
  d.box(0,.261,-17.84,30,.041,.05,trim,"metal");
  for(let i=-14;i<=14;i++)
    d.box(i,.645,-17.858,.015,.73,.038,0x303440,"metal");
  d.box(0,.66,-16.93,4.8,1.055,2.36,black);
  d.box(0,1.17,-16.93,4.88,.08,2.4,slate,"metal");
  // The runway and diamond are solid decks with inset LED strips. Leave a
  // margin around the deck for people approaching from the outer aisles.
  d.box(0,.655,-13.33,2.24,1.06,5.84,0x140f26,"metal");
  d.box(0,1.171,-13.33,2.24,.076,5.84,0x39234c,"metal");
  for(const s of sides) {
    d.box(s*1.116,1.178,-13.765,.071,.091,4.18,wash(s),"light");
    d.box(s*.953,1.211,-13.765,.047,.017,4.17,frost,"light");
    d.box(s*1.78,1.104,-15.72,1.29,.074,.055,wash(s),"light");
    d.pool(1.98*s,1.207,-17,3.6,3.6,wash(s),.4,true);
  }
  const diaZ=-8.95;
  d.box(0,.66,diaZ,5.94,1.08,5.94,0x160d2c,"metal",Math.PI/4);
  d.box(0,1.184,diaZ,5.94,.069,5.94,0x402269,"metal",Math.PI/4);
  for(const s of sides){
    for(const v of sides){
      // Nested diamonds catch the overhead camera as well as the front row.
      for (const [r,col,w] of [[4.2,wash(s),.125],[3.95,frost,.06],[3.74,violet,.056],[2.4,pink,.042],[2.23,ice,.05],[1.25,frost,.035]] as const) {
        d.beam([s*r,1.225,diaZ],[0,1.225,diaZ+v*r],w,col,"light");
      }
      d.beam([s*4.21,.947,diaZ],[0,.947,diaZ+v*4.21],.096,wash(s),"light");
      d.beam([s*4.21,.328,diaZ],[0,.328,diaZ+v*4.21],.073,violet,"warm");
      d.pool(s*2.4,.193,diaZ+v*2.4,4.5,4.5,wash(s),.42,true);
    }
    d.glow(4.24*s,1.27,diaZ,2.18,wash(s));
    d.pool(s*1.6,1.229,diaZ,4.3,6,wash(s),.34,true);
    // A pair of follow spots cuts diagonally through the rig towards the thrust.
    d.cone([s*11.95,8.45,-19.95],[-s*.54,1.29,diaZ],.093,1.3,wash(s),.16);
    d.cone([s*6.95,8.94,-20.04],[s*2.8,1.29,diaZ-.3],.072,.624,violet,.106);
  }
  d.glow(0,1.26,diaZ+4.2,1.63,0xfd68dc);
  d.pool(0,1.238,diaZ,4.48,4.48,0xfb31cf,.61,true);
  for(const s of sides){
    for(let i=0;i<6;i++){
      const h=.177*(i+1),z=-15.935-i*.365;
      d.box(s*5.18,.14+h/2,z,5.3,h,.37,0x43404a);
      d.box(s*5.18,.14+h-.032,z+.196,5.28,.04,.03,wash(s),"light");
    }
    d.box(s*10.85,.62,-17.845,5.7,.45,.1,black,"rubber");
    for(let j=0;j<4;j++)
      d.box(s*(8.86+j*1.34),.62,-17.78,1.27,.397,.064,0x252934,"rubber");
  }

  // A single continuous display in a stepped case, flanked by separate
  // free-standing LED fins. No stage or chair imagery is used on the panels.
  d.box(0,5.91,-26.28,29.7,9.6,.62,black);
  d.box(0,4.99,-24.26,17.22,7.42,.45,steel,"metal");
  d.box(0,5,-24.022,16.94,7.14,.044,black);
  const mainScreen=d.panel(screenKey,0,5,-23.984,16.8,7,0,true);
  mainScreen.name="stadium main screen";
  for(const s of sides){
    d.box(s*8.53,5,-23.98,.056,7.24,.042,wash(s),"light");
    for(let j=0;j<3;j++){
      const angle=-s*(.23+j*.085), x=s*(9.52+j*1.68),z=-23+j*1.55;
      const h=4.82+j*.87, y=1.24+h/2;
      d.box(x,y,z,1.43,h+.14,.28,steel,"metal",angle);
      d.panel("wave",x+.151*Math.sin(angle),y,z+.151*Math.cos(angle),1.35,h,angle,true);
      d.box(x+s*.708*Math.cos(angle)+.15*Math.sin(angle),y,
        z-s*.708*Math.sin(angle)+.15*Math.cos(angle),.064,h+.08,.038,wash(s),"light",angle);
      d.box(x,y+h/2+.047,z+.15,1.44,.068,.04,wash(s),"light",angle);
    }
  }

  // Folded tension sails. Face normals are split along each fold. The edge
  // lights are separate physical rails, seen in profile from the street.
  const coords:number[]=[], colors:number[]=[];
  function facet(a:XYZ,b:XYZ,c:XYZ,color:number) {
    coords.push(...a,...b,...c);
    const {r,g,b:blue}=new THREE.Color(color);
    for(let i=0;i<3;i++)colors.push(r,g,blue);
  }
  for(const s of sides){
    const tip:XYZ=[s*18.87,12.31,-17.93];
    const foot:XYZ=[s*14.74,.28,-17.98];
    const inner:XYZ=[s*14.08,1.18,-19.74];
    const elbow:XYZ=[s*14.68,9.67,-19.25];
    const crown:XYZ=[s*7.28,10.86,-20.6];
    const rear:XYZ=[s*15.36,10.48,-28.72];
    const base:XYZ=[s*13.77,.26,-28.72];
    facet(tip,elbow,foot,s<0?0xaf2875:0x304da9);
    facet(elbow,inner,foot,0x582e71);
    facet(tip,crown,elbow,s<0?0xe64a92:0x378ff2);
    facet(tip,rear,crown,0x8357b9);
    facet(tip,foot,rear,0x592874);
    facet(rear,foot,base,0x391e53);
    for(const [a,b] of [[tip,elbow],[tip,foot],[elbow,inner],[crown,tip],[rear,tip]] as const){
      d.beam(a,b,.116,champagne,"metal");
      d.beam([a[0],a[1],a[2]+.086],[b[0],b[1],b[2]+.086],.096,wash(s),"light");
    }
    d.box(s*14.72,.359,-18,1.32,.45,1.24,steel,"metal");
    d.cone([s*14.72,.62,-17.8],[s*16.45,6.5,-18.18],.07,1.05,wash(s),.25);
    d.glow(s*14.72,.7,-17.72,1.23,wash(s));
  }
  const sailGeometry=new THREE.BufferGeometry();
  sailGeometry.setAttribute("position",new THREE.Float32BufferAttribute(coords,3));
  sailGeometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  sailGeometry.computeVertexNormals();
  const sails=new THREE.Mesh(sailGeometry,new THREE.MeshStandardMaterial({
    vertexColors:true,side:THREE.DoubleSide,roughness:.58,metalness:.22,
    emissive:0x361054,emissiveIntensity:.62
  }));
  sails.name="Folded sails";
  sails.castShadow=sails.receiveShadow=true;
  d.root.add(sails);

  // Gabled roof trusses, latticed vertical towers and suspended audio arrays.
  for (const s of sides) {
    const rise=Math.atan2(1.33,14.6);
    d.box(s*7.3,10.833,-24.45,14.79,.26,9.42,0x29234d,"metal",0,0,-s*rise);
    for(const z of [-19.84,-23.7,-28.85]){
      for(const lift of [0,-.67])
        d.beam([0,11.46+lift,z],[s*14.6,10.13+lift,z],.12,steel,"metal");
      for(let n=0;n<21;n++){
        const x=14.6*n/21, x2=14.6*(n+1)/21;
        d.beam([s*x,11.46-1.33*n/21-(n%2)*.67,z],
          [s*x2,11.46-1.33*(n+1)/21-((n+1)%2)*.67,z],.054,0x656775,"metal");
      }
    }
    for(const z of [-20.24,-26.1]){
      for(const a of sides)
        d.box(s*14.15+a*.35,5.397,z,.106,9.52,.106,steel,"metal");
      for(let j=0;j<13;j++)
        d.beam([s*14.15+(-1)**j*.35,.94+j*.714,z],
          [s*14.15-(-1)**j*.35,.94+(j+1)*.714,z],.061,0x424859,"metal");
    }
    for (const k of sides)
      d.box(s*9.91+k*.316,9.39,-19.52,.032,1.65,.032,black,"metal");
    for(let i=0;i<8;i++){
      const z=-19.52-.009*i*i, y=8.58-i*.411;
      d.box(s*9.91,y,z,1.03,.403,.75,black,"rubber",-s*.12,i*.051);
      d.box(s*9.91,y,z+.39,.91,.336,.048,0x292931,"metal",-s*.12,i*.051);
      d.box(s*9.91,y-.14,z+.425,.105,.032,.023,champagne,"metal");
    }
  }
  for(const s of sides) {
    for(const z of [-19.59,-29.15]) d.beam([0,11.69,z],[s*14.6,10.36,z],.098,wash(s),"light");
    for(let k=1;k<=5;k++){
      const x=k*2.79*s;
      d.box(x,11.088-Math.abs(x)*.091,-24.42,.067,.086,9.46,k%2?violet:wash(s),"warm");
    }
  }
  for (let j=-5;j<=5;j++){
    const x=j*2.42,y=11.23-Math.abs(x)*.091;
    d.box(x,y,-24.15,.143,.156,9.26,steel,"metal");
    d.box(x,y-.975,-20.2,.13,.6,.12,steel,"metal");
    d.box(x,y-1.26,-20.2,.52,.36,.52,black,"metal");
    d.cyl(x,y-1.56,-20.11,.19,.363,black,"metal",-.322);
    d.cyl(x,y-1.74,-20.035,.153,.046,j%2?ice:honey,"light",-.322);
    d.glow(x,y-1.72,-19.97,.76,j%2?ice:honey);
    if(j%2) d.cone([x,y-1.77,-20.06],[x*.77,1.22,-18.1],.085,.875,wash(j),.14);
  }
  for(const s of sides)for(let n=0;n<3;n++){
    const x=s*(2.32+n*3.59), y=11.67-Math.abs(x)*.091;
    d.box(x,y,-20.12,.62,.27,.51,steel,"metal");
    d.cyl(x,y+.25,-20.12,.18,.34,steel,"metal",0,-s*(.1+n*.14));
    d.glow(x,y+.47,-20.1,1.65,n===1?violet:wash(s));

  }

  // Podium and two fine gooseneck microphones supply a familiar human scale.
  d.box(-5.23,1.247,-19.63,.86,.08,.61,champagne,"metal");
  d.box(-5.23,1.842,-19.63,.64,1.13,.39,0x25303d,"metal",0,.113);
  d.box(-5.23,2.417,-19.63,.84,.083,.58,trim,"metal",0,.15);
  for(const s of sides){
    d.beam([-5.23+s*.318,1.29,-19.5],[-5.23+s*.318,2.39,-19.36],.026,honey,"light");
    d.beam([-5.23+s*.263,2.43,-19.65],[-5.23+s*.155,2.703,-19.66],.017,steel,"metal");
  }
  return mainScreen;
}
