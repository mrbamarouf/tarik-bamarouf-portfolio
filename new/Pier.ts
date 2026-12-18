import * as T from 'three';
import type { DistrictKit } from './DistrictKit';

// Origin at the city junction. The outer quay starts 68 m from the street.
export function buildPier(d:DistrictKit,extra:number){
  const basalt=0x354049,steel=0x1b2c30,brass=0xae8049,light=0xffd195;
  const slate=0x525b5f, cedar=0x985f40,ivory=0xe1d7c6;
  const end=-68.4, start=-5, span=start-end, mid=(start+end)/2;
  // Stone walk, teak borders and brass-set lighting channels.
  d.box(0,-.416,mid,11.8,.88,span,basalt);
  const pitch=span/44;
  promenade(d,mid,span);
  for(const side of [-1,1]){
    const x=5.32*side;
    d.box(3*side,.047,mid,.066,.035,span,brass,'metal');
    d.box(3.12*side,.044,mid,.12,.034,span,0x413c38);
    d.box(x,.106,mid,1.11,.157,span,slate);
    d.box(5.82*side,.134,mid,.16,.205,span,brass,'metal');
    for(let i=0;i<22;i++){
      const z=start-(i+.5)*pitch*2;
      d.box(3.12*side,.062,z,.055,.015,2.42,light,'warm');
      if(i%2===0)d.pool(3.12*side,.072,z,1.3,4,0xffbd72,.25,true);
    }
    // Marine rail with three wire ropes and a lit wood cap.
    d.box(x,1.094,mid,.146,.094,span,cedar,'wood');
    d.box(x-.036*side,1.033,mid,.048,.023,span,light,'warm');
    for(const y of [.4,.614,.828])d.box(x,y,mid,.026,.026,span,0x9c9d97,'metal');
    for(let i=0;i<=28;i++){
      const z=start-i*span/28;
      if(i%4!==0){
        d.box(x,.617,z,.102,.89,.105,steel,'metal');
        d.box(x,.225,z,.23,.095,.23,steel,'metal');
      }else{
        d.box(x,.64,z,.26,1,.26,steel,'metal');
        d.box(x,1.158,z,.27,.055,.27,brass,'metal');
        d.box(x,1.254,z,.174,.164,.174,light,'warm');
        d.box(x,1.356,z,.249,.045,.249,steel,'metal');
        d.glow(x,1.257,z,1.35,light);
        d.pool(4.34*side,.074,z,4.45,4.35,0xffad61,.35,true);
      }
      if(i>=10&&i%2===0){
        d.box(x,-1.1,z,.74,2.23,.74,basalt);
        d.cyl(5.98*side,-.41,z,.225,1.21,0x1e272d,'rubber');
        d.cyl(5.98*side,.047,z,.23,.074,0xe59440);
        d.box(5.62*side,.238,z,.295,.092,.633,steel,'metal');
        for(const q of [-.155,.155])d.box(5.62*side,.339,z+q,.116,.155,.116,steel,'metal');
        d.box(5.62*side,.42,z,.142,.082,.646,brass,'metal');
      }
    }
    for(const z of [-13,-29,-45,-61]) {
      const u=side*5.03;
      d.cyl(u,.34,z,.161,.597,steel,'metal');
      d.cyl(u,2.33,z,.071,4.42,steel,'metal');
      d.cyl(u,.633,z,.17,.057,brass,'metal');
      d.cyl(u,4.422,z,.104,.174,brass,'metal');
      d.beam([u,4.408,z],[u-side*.93,4.73,z],.105,steel);
      d.box(u-side*1.33,4.74,z,.88,.145,.3,steel,'metal');
      d.box(u-side*1.33,4.658,z,.82,.034,.278,light,'warm');
      // Hood and diffuser. A small hot core and a broader, softer halo
      // share the existing light atlas on the same night/day circuit.
      for(const r of [-1,1])d.box(u-side*1.33,4.655,z+.149*r,.907,.066,.019,steel,'metal');
      d.glow(u-side*1.33,4.621,z,.696,0xffefce);
      d.glow(u-side*1.33,4.543,z,2.54,0xb48b57);
      d.pool(u-side*1.62,.082,z,3.8,4.5,0xffd398,.25,true);
      d.pool(u+side*1.88,-.648,z,4.16,1.137,0xffb369,.14,true);
      d.pool(u-side*1.7,.085,z,7.6,8.2,0xffc886,.44,true);
    }
    // Safety rings face the pedestrian lane.
    for (const z of [-22,-54]) {
      const x=4.984*side;
      d.box(x,.989,z,.159,.146,.38,0xe5d4b7);
      d.box(x+side*.164,.959,z,.307,.083,.28,steel,'metal');
      const p=(i:number):[number,number,number]=>[x-.105*side,.683+.284*Math.cos(i*Math.PI/8),z+.284*Math.sin(i*Math.PI/8)];
      for(let j=0;j<16;j++)d.beam(p(j),p(j+1),.116,j%4===0?ivory:0xf0551e,'matte');
    }
    // Raised stern markers and channel-edge dolphins.
    for(let j=0;j<4;j++){
      const u=side*(12+j*4.2),z=-66.9+j%2*.29;
      d.cyl(u,-.5,z,.43,2.75,0x293036,'rubber');
      d.cyl(u,.653,z,.44,.29,0xdc9a37);
      d.cyl(u,.983,z,.17,.3,side<0?0xff6040:0x38ffc1,'light');
      d.glow(u,.993,z,2,side<0?0xff6040:0x38ffc1);
    }
  }
  boats(d);
  // Protect exposed quay faces as additional office bays are added.
  for(let i=0;i<8+Math.round(extra/3);i++){
    const x=i<4?-8-i*5:8+(i-4)*3;
    d.box(x,-.246,-67.96,.58,1.006,.44,0x272a2a,'rubber');
    d.box(x,.015,-67.943,.59,.15,.455,0xf3ac49);
  }
  marker(d);
}

type Point3=[number,number,number];

// A single indexed mesh carries both sets of plating, pinstripes, gunwales,
// decking and glazing. The real sea plane meets each hull at -0.66 m.
function boats(d:DistrictKit){
  const vertices:number[]=[], colours:number[]=[], indices:number[]=[];
  const rgb=new T.Color(), white=0xf6eee0,navy=0x142d42,black=0x121b20;
  const orange=0xec6721,brass=0xd49348,chrome=0xc4d0d1;
  function strip(a:Point3[],b:Point3[],colour:number,lower=1,upper=1) {
    const start=vertices.length/3;
    rgb.setHex(colour);
    for(let i=0;i<a.length;i++) {
      vertices.push(...a[i],...b[i]);
      for(const v of [lower,upper])colours.push(rgb.r*v,rgb.g*v,rgb.b*v);
      if(i){
        const n=start+i*2;
        indices.push(n-2,n-1,n,n,n-1,n+1);
      }
    }
  }
  // Interpolate the sheer and half-breadths independently, keeping a
  // narrow deep V at the launch's bow and a full rounded tug bow.
  function plate(x:number,z:number,tug:boolean){
    const half=tug?2.38:1.53, n=24;
    const curve=(u:number)=>{
      const bow=Math.max(0,(u-(tug?.66:.49))/(tug?.34:.51));
      const stern=Math.max(0,1-u*4);
      const w=half*(1-(tug?.25:.098)*stern**3)*Math.pow(Math.max(0,1-bow**2.25),tug?.46:.83);
      const y=(tug?1.22:.29)+(tug?.66:.42)*bow**2+.105*stern**2;
      return {w,y,l:z+(tug?-6+12.31*u:-4.57+9.72*u)};
    };
    const sections=Array.from({length:n+1},(_,i)=>curve(i/n));
    const outline=[...sections.map(p=>({...p,w:-p.w})),...sections.slice(0,-1).reverse(),{...sections[0],w:-sections[0].w}];
    const contour=(scale:number,rise:number,deck=true):Point3[]=>outline.map(({l,w,y})=>[x+w*scale,(deck?y:0)+rise,l]);
    let rim=contour(.62,-1.47,false);
    function band(next:Point3[],colour:number,a=1,b=1){strip(rim,next,colour,a,b);rim=next}
    band(contour(.895,-.61,false),tug?0x923621:navy,.36,.8);
    band(contour(.918,-.544,false),0x5d6b66,.6,.44);
    band(contour(.927,-.475,false),tug?0xc8422d:brass,.77,.98);
    band(contour(.972,tug?-.58:-.34),tug?0x155687:white,.49,.95);
    band(contour(.989,tug?-.39:-.25),tug?white:navy,.92,1);
    band(contour(1,tug?-.32:-.21),tug?orange:brass);
    band(contour(1.037,tug?-.29:-.18),black,.35,.81);
    band(contour(1.037,-.076),black,.81,1);
    band(contour(1,-.05),0x44535b);
    band(contour(1,.01),white);
    band(contour(.924,.01),tug?0x929c93:0xd4b388);
    const deck=(s:number):Point3[]=>sections.map(({w,y,l})=>[x+s*w*.924,y+.01,l]);
    strip(deck(-1),deck(1),tug?0x58686b:0xb4926c);
    for(const side of [-1,1]){
      // Stanchions follow the sheer, including around the curve of the bow.
      let previous:Point3|undefined;
      for(let j=0;j<=10;j++){
        const {w,y,l}=curve(j/10),u=x+side*w*.93;
        const head:Point3=[u,y+(tug?.73:.52),l];
        d.beam([u,y,l],head,.034,chrome);
        if(previous)d.beam(previous,head,.039,chrome);
        previous=head;
      }
      for(const j of [.09,.8]){
        const {w,y,l}=curve(j);
        d.cyl(x+side*w*.77,y+.105,l,.074,.198,navy,'metal');
        d.box(x+side*w*.77,y+.205,l,.146,.065,.35,chrome,'metal');
      }
    }
    d.pool(x,-.649,z,half*4.36,tug?16:12.3,0x010911,.69);
    for(const s of [-1,1]){
      for(let j=0;j<12;j++){
        const {w,l}=curve(.08+j*.072);
        const x0=x+s*(w*.966+.087*Math.sin(j*21.2));
        d.pool(x0,-.646,l,.37+.15*Math.sin(j*7),1.14,0x7dbbaa,.128,true);
      }
    }
  }
  // Chamfered pilot houses. Angled windows and mullions wrap around the
  // corners, with a brow above and a blue reflection along the top edge.
  function cabin(x:number,z:number,tug:boolean){
    const half=tug?1.58:1.114, len=tug?1.71:1.98,base=tug?2.96:.275;
    const sill=tug?3.31:.961,top=tug?4.39:1.883;
    const ring=(y:number,w:number,l:number,off:number):Point3[]=>{
      const a=w*.67,b=l*.74;
      return [[-a,l],[0,l],[a,l],[w,b],[w,b/3],[w,-b/3],[w,-b],[a,-l],[0,-l],[-a,-l],[-w,-b],[-w,-b/3],[-w,b/3],[-w,b],[-a,l]]
        .map(([dx,dz])=>[x+dx,y,z+dz+off]);
    };
    const row=(y:number,k=0,e=0)=>ring(y,half*(1+k*(tug?.037:-.09))+e,len+k*(tug?.067:-.26)+e,k*(tug?.058:-.19));
    strip(row(base),row(sill-.1),white,.62,1);
    strip(row(sill-.1),row(sill-.04),tug?navy:orange);
    strip(row(sill-.04),row(sill),black);
    const a=row(sill),b=row(top,1);
    strip(a,row(top-.156,.86),0x3c718b,.16,1.25);
    strip(row(top-.156,.86),b,0x284355,.9,.13);
    for(let i=1;i<a.length;i++){
      d.beam(a[i],b[i],.071,white);
      if(i===1||i===4||i===8||i===12){
        const p=a[i],q=a[i-1];
        d.beam([p[0],sill+.076,p[2]],[q[0],sill+.076,q[2]],.03,0xffb764,'warm');
      }
    }
    strip(b,row(top,1,.18),black);
    strip(row(top,1,.18),row(top+.115,1,.18),tug?white:orange);
    strip(row(top+.115,1,.18),row(top+.174,1,.06),white);
    strip(row(top+.174,1,.06),row(top+.174,1,.06).map(()=>[x,top+.196,z]),tug?navy:white);
    for(const side of [-1,1]){
      const lampX=x+side*(tug?1.61:1.014), lampZ=z+(tug?1.1:.64),nav=side>0?0xff4130:0x39ffd6;
      d.box(lampX,top+.216,lampZ,.151,.154,.32,black);
      d.box(lampX,top+.246,lampZ+.02,.167,.08,.32,nav,'light');
      d.glow(lampX,top+.279,lampZ+.158,.748,nav);
      d.pool(x+side*(half+.253),base+.045,z,1.12,3.7,0xffb463,.23,true);
    }
  }
  function line(a:Point3,b:Point3){
    const mid:Point3=[(a[0]+b[0])/2,(a[1]+b[1])/2-.19,(a[2]+b[2])/2];
    d.beam(a,mid,.048,0xab8861,'wood');d.beam(mid,b,.048,0xab8861,'wood');
  }
  const x=-8.55,z=-41;
  plate(x,z,false);cabin(x,z-.38,false);
  d.box(x,2.147,z-.15,.91,.23,.674,white);
  d.box(x,2.27,z-.15,.887,.035,.653,navy);
  d.cyl(x,2.67,z-1.22,.056,1.37,chrome,'metal');
  d.cyl(x,3.43,z-1.22,.074,.172,0xffce91,'warm');
  d.box(x,2.944,z-1.22,1.277,.114,.161,white);
  d.glow(x,3.44,z-1.22,1.27,0xffddaa);
  d.beam([x-.54,1.002,z+1.681],[x-.031,1.764,z+1.297],.029,black);
  d.beam([x+.54,1.002,z+1.681],[x+.044,1.764,z+1.297],.029,black);
  d.box(x,.537,z+2.41,.98,.173,.781,white);
  d.box(x,.635,z+2.41,.82,.032,.664,0x243c4b,'glass');
  for(const side of [-1,1]){
    d.beam([x+.72*side,2.02,z-1.62],[x+.841*side,3.1,z-1.84],.026,black);
    d.box(x+.49*side,.103,z-4.73,.74,.86,.618,navy,'metal');
    d.box(x+.49*side,.35,z-4.74,.756,.092,.642,orange);
    for(let j=0;j<3;j++){
      d.beam([x+side*1.424,.826,z-2.494+j*1.97],[x+side*1.576,.322,z-2.494+j*1.97],.028,navy);
      d.cyl(x+side*1.576,.036,z-2.494+j*1.97,.117,.612,white);
      d.cyl(x+side*1.576,.235,z-2.494+j*1.97,.121,.094,navy);
    }
  }
  line([-5.62,.42,-36.70],[x+.95,.63,z+3.23]);
  line([-5.62,.42,-45.757],[x+1.17,.51,z-3.7]);
  const tx=9.6,tz=-54;
  plate(tx,tz,true);cabin(tx,tz+1.06,true);
  harborTug(d,tx,tz);
  line([5.62,.42,-50.285],[tx-1.76,1.54,tz+3.852]);
  line([5.62,.42,-59.335],[tx-1.831,1.47,tz-4.89]);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const skins=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.42,metalness:.21}));
  skins.castShadow=skins.receiveShadow=true;
  d.root.add(skins);
}

// Harbor tug, bow to shore (+Z). Sectional hull, stern tow winch and
// wheelhouse share the pier's existing instance batches and light atlas.
function harborTug(d:DistrictKit,x:number,z:number){
  const blue=0x1a5282,ivory=0xf3e6c9,boot=0xa4402b,rubber=0x141c22;
  const rail=0xbabebc,amber=0xffcc7d,safety=0xe87520;
  d.box(x,1.36,z+.42,3.16,.39,5.84,blue);
  d.box(x,2.09,z+.59,2.99,1.42,4.63,ivory);
  d.box(x,2.87,z+.83,3.87,.21,4.32,blue);
  // Foredeck tow bitt with capstan, forward hatches and work lamps.
  d.cyl(x,1.782,z+4.32,.217,.74,rubber,'rubber');
  d.cyl(x,2.194,z+4.32,.268,.093,safety);
  d.box(x,2.057,z+4.32,.99,.132,.183,rail,'metal');
  d.box(x,2.71,z+2.931,2.94,.09,.098,blue);
  for(const side of [-1,1]){
    d.box(x+side*.702,2.265,z+2.911,.944,.535,.07,0x142434,'glass');
    d.box(x+side*.702,2.539,z+2.949,.963,.04,.066,amber,'warm');
    d.box(x+side*1.716,2.942,z+3.033,.265,.143,.104,0xffedcf,'warm');
    d.glow(x+side*1.716,2.942,z+3.123,1.263,0xffda95);
    d.pool(x+side*.779,1.578,z+3.664,1.395,1.714,0xffbc60,.25,true);
    d.beam([x+side*.815,3.368,z+2.809],[x+side*.206,4.119,z+2.893],.044,rubber);
    d.beam([x+side*.95,4.561,z+.419],[x+side*1.03,6.607,z+.219],.032,rail);
    for(let j=0;j<3;j++){
      d.box(x+side*1.51,2.25,z+.11+j*.91,.046,.48,.66,0x263e50,'glass');
      d.box(x+side*1.541,2.48,z+.11+j*.91,.04,.041,.63,amber,'warm');
    }
    // Round side fenders, restrained by short chains.
    for(let j=0;j<6;j++){
      const at=z-4.41+j*1.45;
      d.cyl(x+side*2.397,.57,at,.434,.25,rubber,'rubber',0,Math.PI/2);
      d.cyl(x+side*2.532,.57,at,.22,.025,0x071118,'matte',0,Math.PI/2);
      d.box(x+side*2.437,1.11,at,.044,.52,.046,rail,'metal');
    }
    const sx=x+side*1.123;
    d.cyl(sx,2.68,z-2.17,.364,2.85,blue);
    d.cyl(sx,3.743,z-2.17,.377,.35,safety);
    d.cyl(sx,4.081,z-2.17,.402,.36,rubber);
    d.cyl(sx,1.554,z+4.33,.145,.581,rail,'metal');
    d.cyl(sx,1.864,z+4.33,.214,.094,rubber);
    d.beam([sx,4.284,z-2.17],[sx,4.53,z-2.405],.352,rubber);
    const ring=(k:number):Point3=>[x+side*2.24,1.659+.265*Math.cos(k*Math.PI/6),z+1.102+.265*Math.sin(k*Math.PI/6)];
    for(let k=0;k<12;k++)d.beam(ring(k),ring(k+1),.102,k%3?safety:ivory,'matte');
    d.box(x+side*1.52,2.262,z-1.072,.075,1.132,.577,blue,'metal');
    d.box(x+side*1.56,2.503,z-1.072,.021,.411,.445,0x293c45,'glass');
    d.box(x+side*1.56,2.176,z-1.137,.032,.059,.22,rail,'metal');
    d.box(x+side*1.92,2.861,z+.829,.059,.09,3.848,amber,'warm');
    d.glow(x+side*1.847,2.76,z+2.766,1.23,0xffc17a);
    d.box(x+side*.96,1.72,z-4.27,.2,.915,.944,safety);
  }
  d.cyl(x,1.827,z-4.27,.525,1.77,rubber,'rubber',0,Math.PI/2);
  d.cyl(x,5.83,z+.82,.081,2.52,rail,'metal');
  d.box(x,5.488,z+.82,1.99,.088,.116,ivory);
  d.box(x,6.17,z+.82,1.41,.17,.257,ivory);
  d.cyl(x,7.16,z+.82,.123,.157,amber,'warm');
  d.glow(x,7.21,z+.82,1.333,amber);
  d.cyl(x,1.173,z+6.087,.384,1.88,rubber,'rubber',0,Math.PI/2);
}

// Wayfinding fixed to the right post, angled to meet the approaching visitor.
function marker(d:DistrictKit){
  const angle=-.82,steel=0x132429,bronze=0xac7f45;
  const locate=(u:number,y:number,v:number):[number,number,number]=>[4.94+u*Math.cos(angle)+v*Math.sin(angle),y,-5.19-u*Math.sin(angle)+v*Math.cos(angle)];
  for(const u of [-1.63,1.63]){
    d.box(...locate(u,1.45,0),.112,2.84,.151,steel,'metal',angle);
    d.box(...locate(u,.16,0),.35,.238,.37,steel,'metal',angle);
    d.box(...locate(u,.283,0),.362,.053,.382,bronze,'metal',angle);
  }
  d.box(...locate(0,2.612,0),4.42,1.69,.204,bronze,'metal',angle);
  d.box(...locate(0,2.612,.115),4.354,1.63,.053,steel,'metal',angle);
  d.box(...locate(0,3.451,.12),4.254,.027,.046,0xffdb94,'warm',angle);
  const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1200,440):document.createElement('canvas');
  canvas.width=1200;canvas.height=440;
  const g=canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if(!g)return;
  g.fillStyle='#0d2128';g.fillRect(0,0,1200,440);
  g.strokeStyle='#d6ae76';g.lineCap='round';g.lineWidth=14;
  // Anchor and bent turn arrow.
  g.beginPath();g.arc(999,122,34,0,Math.PI*2);g.moveTo(999,156);g.lineTo(999,333);
  g.moveTo(935,193);g.lineTo(1063,193);g.moveTo(879,251);g.quadraticCurveTo(999,412,1119,251);
  g.moveTo(879,289);g.lineTo(879,250);g.lineTo(917,253);g.moveTo(1081,253);g.lineTo(1119,250);g.lineTo(1119,289);g.stroke();
  g.beginPath();g.moveTo(227,293);g.lineTo(227,234);g.quadraticCurveTo(227,189,181,189);g.lineTo(71,189);
  g.moveTo(127,133);g.lineTo(71,189);g.lineTo(127,245);g.stroke();
  g.fillStyle='#fff0ca';g.font='bold 198px "Noto Sans Arabic", "Geeza Pro", Arial, sans-serif';
  g.direction='rtl';g.textAlign='center';g.fillText('الميناء',551,248,514);
  g.direction='ltr';g.fillStyle='#ddb783';g.font='500 46px Arial,sans-serif';g.fillText('P  O  R  T',555,351);
  const texture=new T.CanvasTexture(canvas as any);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const panel=new T.Mesh(new T.PlaneGeometry(4.31,1.588),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  panel.position.set(...locate(0,2.612,.149));panel.rotation.y=angle;d.root.add(panel);
}

// Limestone, drainage and teak occupy one UV strip. The grain and tool
// marks are baked once, so there are no repeated ribs or per-frame updates.
function promenade(d:DistrictKit,mid:number,span:number){
  const make=(w:number,h:number)=>{
    const c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
    c.width=w;c.height=h;return c;
  };
  const map=make(1024,768),c=map.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if(!c){d.box(0,.042,mid,9.56,.032,span,0xbda98f);return}
  let seed=9983;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  // Reuse the same fine aggregate stamp for the grain and the stone's
  // larger mineral patches, sampling a different area for each slab.
  const stamp=make(160,128),ink=stamp.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const speckle=ink.createImageData(160,128);
  for(let i=0;i<speckle.data.length;i+=4){
    const gr=rand(),v=gr<.58?21:255;
    speckle.data[i]=speckle.data[i+1]=speckle.data[i+2]=v;
    speckle.data[i+3]=gr<.02?98:rand()*32;
  }
  ink.putImageData(speckle,0,0);
  c.fillStyle='#4e453b';c.fillRect(0,0,1024,768);
  const limestone=['#baae9c','#b6ab9b','#c0b09c','#b8a991','#baad9a','#b5a694','#b0a596'];
  for(let row=0;row<12;row++){
    const y=row*64;
    for(let x=208-(row%2)*76;x<816;x+=152){
      const left=Math.max(x,208),w=Math.min(816,x+152)-left-1.5;
      c.fillStyle=limestone[Math.floor(rand()*limestone.length)];
      c.fillRect(left+1,y+1,w,62.5);
      c.globalAlpha=.55;c.drawImage(stamp,rand()*120,rand()*92,24,11,left+1,y+1,w,62);
      c.globalAlpha=.81;c.drawImage(stamp,rand()*8,rand()*64,w,63,left+1,y+1,w,62);
      c.globalAlpha=1;
      c.fillStyle='#ffedc794';c.fillRect(left+1,y+1,w,1.3);c.fillRect(left+1,y+1,1,62);
      c.fillStyle='#37291d4a';c.fillRect(left+w,y+1,1,62);c.fillRect(left+1,y+62,w,1.5);
    }
  }
  for(let s=0;s<2;s++){
    c.save();if(s){c.translate(1024,0);c.scale(-1,1)}
    // Recessed drain between the linear luminaires and the walking lane.
    c.fillStyle='#625e54';c.fillRect(195,0,13,768);
    c.fillStyle='#292624';
    for(let j=0;j<192;j++)c.fillRect(197,j*4,8,2.2);
    c.fillStyle='#c89654';c.fillRect(206,0,1.5,768);
    c.fillStyle='#281e18';c.fillRect(0,0,173,768);
    const wood=['#9f653e','#985e39','#ab7149','#a56742','#af7755','#915638'];
    for(let j=0;j<32;j++){
      const y=j*24;
      c.fillStyle=wood[Math.floor(rand()*wood.length)];c.fillRect(0,y+1,173,22.7);
      c.drawImage(stamp,rand()*124,rand()*96,24,23,0,y+1,173,22.5);
      c.fillStyle='#ffe2b25c';c.fillRect(0,y+1,173,1);
      c.fillStyle='#170b0470';c.fillRect(0,y+22,173,1.5);
      for(const x of [12,159])for(const dy of [6,17]){
        c.fillStyle='#351e13';c.fillRect(x,y+dy,2.5,2.5);
        c.fillStyle='#bfaa8a';c.fillRect(x+.4,y+dy,1.5,1.4);
      }
    }
    const shade=c.createLinearGradient(0,0,262,0);
    for(const [t,col] of [[0,'#1e1813ad'],[.15,'#38291e17'],[.51,'#32221600'],[.665,'#2a191467'],[.77,'#33281f55'],[1,'#32221600']] as const)shade.addColorStop(t,col);
    c.fillStyle=shade;c.fillRect(0,0,262,768);c.restore();
  }
  const tex=new T.CanvasTexture(map as any);
  tex.wrapT=T.RepeatWrapping;tex.repeat.y=8;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const deck=new T.Mesh(new T.PlaneGeometry(9.56,span),new T.MeshStandardMaterial({map:tex,roughness:.78,metalness:.025}));
  deck.rotation.x=-Math.PI/2;deck.position.set(0,.058,mid);deck.receiveShadow=true;
  d.root.add(deck);
}
