import * as T from 'three';
import type { DistrictKit } from "./DistrictKit";

// Kayan's two-axle insulated rigid truck. X runs cab to tail, ground is y=0.
// All parts are batched by the district kit, including the paired rear tires.
export function buildTruck(d: DistrictKit) {
  const white = 0xf4f6f6, pearl = 0xe6ebed, edge = 0xb7c1c7, rim = 0xdce1e0;
  const carbon = 0x151c24, rubber = 0x15181c, vent = 0x070a0e, steel = 0x59636c;
  const glass = 0x182f3e, turn = 0xff9b2c, lamp = 0xffefcd, stop = 0xff361d;
  const half = Math.PI / 2;
  const sides = [-1, 1];
  // These bolt heads and hub vents are flush with the wheel's end face.
  // Only their outward-facing polygons are visible at city viewing distances.
  // Keep the same footprint and colour, batched in a single indexed mesh.
  const hardware:number[]=[],tints:number[]=[],faces:number[]=[];
  const tint=new T.Color();
  function head(x:number,y:number,z:number,r:number,color:number,segments=6){
    const base=hardware.length/3,side=Math.sign(z);
    tint.setHex(color);
    for(let i=0;i<segments;i++){
      const a=i*2*Math.PI/segments;
      hardware.push(x+Math.cos(a)*r*side,y+Math.sin(a)*r,z);
      tints.push(tint.r,tint.g,tint.b);
      if(i>1)faces.push(base,base+i-1,base+i);
    }
  }
  // Ladder frame, differential, fuel tank, axle tubes and battery housing.
  d.box(0,.69,0,6.93,.245,1.03,carbon,"metal");
  d.box(.97,.927,0,5.25,.16,1.79,steel,"metal");
  d.box(-2.475,.666,0,2.05,.607,1.46,carbon,"rubber");
  d.box(-.093,.573,.719,1.305,.491,.523,steel,"metal");
  d.box(-.43,.61,-.712,1.632,.495,.49,carbon,"rubber");
  for (const x of [-.506,.346]) d.box(x,.576,.724,.067,.492,.54,edge,"metal");
  for (const axle of [-2.472,2.279]) {
    const dual = axle > 0;
    d.cyl(axle,.456,0,.108,2.04,carbon,"metal",half);
    d.cyl(axle,.456,0,.226,.453,carbon,"metal",half);
    for (const s of sides) {
      const z = dual ? 1.035 : .974;
      const wheel = (r:number,depth:number,outer:number,c:number,m:"metal"|"rubber") =>
        d.cyl(axle,.457,s*outer,r,depth,c,m,half);
      if(dual) wheel(.455,.253,z-.296,rubber,"rubber");
      wheel(.43,.288,z,rubber,"rubber");
      wheel(.457,.231,z,0x101317,"rubber");
      wheel(.404,.3,z,0x1c2024,"rubber");
      wheel(.363,.303,z,rubber,"rubber");
      wheel(.294,.312,z,carbon,"rubber");
      wheel(.278,.317,z,edge,"metal");
      wheel(.255,.32,z,steel,"metal");
      wheel(.228,.324,z,dual?0x899096:rim,"metal");
      wheel(.117,.345,z,steel,"metal");
      wheel(.082,.39,z,dual?carbon:edge,"metal");
      wheel(.063,.399,z,steel,"metal");
      for(let i=0;i<8;i++) {
        const a=Math.PI*i/4, c=Math.cos(a),f=Math.sin(a);
        head(axle+.184*c,.457+.184*f,s*(z+.169),.033,vent,10);
        head(axle+.093*c,.457+.093*f,s*(z+.1875),.013,rim);
      }
      d.box(axle+.51,.409,s*(dual?.9:.973),.043,.591,dual?.565:.32,rubber,"rubber");
      const arch = (r:number,thick:number,offset:number,c:number)=>{
        for(let i=0;i<10;i++){
          const a=(i+.5)*Math.PI/10;
          d.box(axle+r*Math.cos(a),.457+r*Math.sin(a),s*offset,r*.33,thick,.3,c,"matte",0,0,a-half);
        }
      };
      arch(.51,.05,dual?1.032:.957,carbon);
      if(!dual) arch(.565,.083,.975,pearl);
    }
  }

  // Insulation panels, aluminium extrusions, corner castings and cargo doors.
  d.box(1.046,2.254,0,5.176,2.39,2.34,white);
  d.box(1.046,1.047,0,5.22,.11,2.387,edge,"metal");
  for(const s of sides) {
    d.panel("livery",1.046,2.254,s*1.176,5.08,2.29,s>0?0:Math.PI,false);
    for(const y of [1.078,3.427]) {
      d.box(1.046,y,s*1.176,5.2,.066,.038,rim,"metal");
      d.box(1.046,y-.031,s*1.19,5.2,.013,.015,edge,"metal");
      for(const x of [-1.449,3.54]) d.box(x,y,s*1.201,.096,.052,.017,turn,"warm");
    }
    for(const x of [-1.523,3.61]){
      d.box(x,2.247,s*1.161,.072,2.395,.066,edge,"metal");
      for(let j=0;j<10;j++) head(x,1.23+j*.225,s*1.2035,.01,steel);
    }
    for(const x of [-1.37,-.73,.68,1.666,2.83,3.53]){
      d.box(x,1.001,s*1.188,.11,.064,.03,carbon,"rubber");
      d.box(x,1.001,s*1.211,.088,.038,.018,turn,"warm");
    }
    // Impact guard with alternating reflective strips.
    for(const x of [-1.18,.156,1.38]) d.box(x,.626,s*1.021,.052,.718,.047,steel,"metal");
    for(const y of [.348,.661]){
      d.box(-.007,y,s*1.074,3.09,.081,.065,rim,"metal");
      for(const x of [-1.405,.03,1.42])d.box(x,y,s*1.112,.167,.062,.012,0xefbc4e,"matte");
    }
    d.box(3.643,2.265,s*.586,.037,2.29,1.14,pearl);
    d.cyl(3.685,2.253,s*.426,.021,2.33,steel,"metal");
    for(const y of [1.226,2.11,3.22])d.box(3.681,y,s*1.05,.052,.09,.238,edge,"metal");
    d.box(3.5,.65,s*.835,.1,.208,.524,carbon,"rubber");
    d.box(3.553,.654,s*.918,.031,.134,.265,stop,"light");
    d.box(3.553,.654,s*.703,.031,.134,.119,turn,"warm");
    d.box(3.45,.602,s*.498,.098,.731,.096,steel,"metal");
  }
  d.box(3.543,.298,0,.166,.137,2.311,edge,"metal");

  const bolts=new T.BufferGeometry();
  bolts.setAttribute('position',new T.Float32BufferAttribute(hardware,3));
  bolts.setAttribute('color',new T.Float32BufferAttribute(tints,3));
  bolts.setIndex(faces);bolts.computeVertexNormals();
  const studs=new T.Mesh(bolts,new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.22,envMapIntensity:.55}));
  studs.receiveShadow=true;d.root.add(studs);

  // Cab-over nose, sloped windshield, pressed doors and roof.
  d.box(-2.638,1.319,0,1.936,.677,2.12,white);
  d.box(-3.35,.819,0,.55,.588,2.084,pearl);
  d.box(-2.528,2.093,0,1.611,.979,2.063,pearl);
  d.box(-2.593,2.611,0,1.76,.138,2.106,white);
  d.box(-2.585,2.684,0,1.605,.046,1.99,pearl);
  d.box(-3.506,2.098,0,.126,1.034,2.052,carbon,"rubber",0,0,-.157);
  d.box(-3.561,2.107,0,.037,.89,1.965,glass,"glass",0,0,-.157);
  d.box(-3.621,1.399,0,.042,.451,1.386,pearl);
  d.box(-3.64,1.014,0,.057,.353,1.346,vent,"rubber");
  for(const y of [.846,.974,1.109]) d.box(-3.68,y,0,.044,.045,1.334,pearl);
  d.box(-3.644,.688,0,.057,.154,1.29,carbon,"metal");
  d.box(-3.656,.486,0,.138,.317,2.127,pearl);
  d.box(-3.652,.329,0,.12,.057,2.037,steel,"metal");
  d.box(-3.731,.471,0,.018,.119,.432,0xe3e3d9);
  for(const s of sides){
    const z=s*1.064;
    d.box(-3.494,2.101,z,.097,1.04,.064,white,"matte",0,0,-.157);
    d.box(-2.829,2.102,z,1.256,.875,.041,carbon,"rubber");
    d.box(-2.822,2.122,s*1.093,1.207,.776,.024,glass,"glass");
    d.box(-3.193,2.117,s*1.109,.031,.793,.037,carbon,"rubber",0,0,-.152);
    d.box(-2.82,1.694,s*1.09,1.301,.117,.066,white,"matte",0,0,.065);
    d.box(-2.82,1.308,s*1.073,1.478,.526,.065,white);
    d.box(-2.048,1.75,s*1.097,.016,1.539,.021,edge,"matte");
    d.box(-2.19,1.293,s*1.117,.11,.241,.032,carbon,"rubber");
    d.box(-2.201,1.293,s*1.135,.042,.163,.026,steel,"metal");
    d.box(-1.721,1.876,s*.923,.134,1.226,.182,carbon,"rubber");
    d.box(-3.269,.474,s*.978,.429,.089,.274,carbon,"rubber");
    d.box(-3.275,.494,s*1.114,.373,.036,.024,edge,"metal");
    d.box(-3.29,.82,s*1.055,.13,.085,.021,turn,"warm");
    // Twin stalks and a second, wide-angle mirror.
    d.beam([-3.314,2.549,z],[-3.571,2.48,s*1.286],.03,carbon,"metal");
    d.beam([-3.41,1.53,z],[-3.569,1.596,s*1.286],.032,carbon,"metal");
    d.box(-3.57,2.046,s*1.286,.041,.901,.032,carbon,"metal");
    d.box(-3.56,2.197,s*1.285,.151,.398,.192,carbon,"rubber",.2*s);
    d.box(-3.56,1.89,s*1.285,.145,.158,.186,carbon,"rubber",.2*s);
    d.box(-3.481,2.197,s*1.267,.018,.344,.152,edge,"glass",.2*s);
    d.box(-3.476,2.622,s*.91,.087,.051,.098,turn,"warm");
    // Bumper and vertical headlamp stack.
    d.box(-3.637,1.064,s*.855,.094,.623,.393,edge,"metal");
    d.box(-3.692,1.061,s*.857,.031,.544,.339,steel,"metal");
    d.box(-3.709,1.247,s*.857,.015,.104,.31,turn,"warm");
    d.box(-3.711,1.08,s*.857,.016,.15,.31,rim,"glass");
    d.box(-3.714,.895,s*.857,.022,.138,.312,lamp,"warm");
    d.box(-3.732,.464,s*.461,.023,.159,.189,carbon,"rubber");
    d.box(-3.733,.461,s*.865,.025,.139,.239,steel,"metal");
    d.box(-3.746,.461,s*.865,.013,.099,.174,lamp,"warm");
    d.glow(-3.773,.89,s*.857,.43,0xffdc96);
    d.beam([-3.704,1.629,s*.734],[-3.684,1.713,s*.355],.023,vent,"rubber");
    d.beam([-3.687,1.712,s*.704],[-3.688,1.731,s*.057],.022,vent,"rubber");
  }
  // High mounted refrigeration unit, with separated grille fins and brackets.
  for(const s of sides){
    d.box(-1.605,3.036,s*.546,.195,.595,.105,steel,"metal");
    d.box(-2.004,3.078,s*.809,.62,.424,.065,pearl);
  }
  d.box(-1.999,3.082,0,.869,.526,1.622,white);
  d.box(-1.994,3.344,0,.782,.039,1.53,rim);
  d.box(-2.441,3.102,0,.043,.37,1.432,vent,"rubber");
  for(let i=0;i<5;i++)d.box(-2.469,2.92+i*.091,0,.026,.023,1.456,rim,"metal");
  for(const z of [-.727,-.363,0,.363,.727]) d.box(-2.469,3.103,z,.025,.39,.025,edge,"metal");
}
