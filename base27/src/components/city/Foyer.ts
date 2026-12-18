import * as T from 'three';
import type { DistrictKit } from './DistrictKit';

// The office is a separate bay of the concourse. Its origin is the centre
// of the front edge of the slab and the entrance looks towards local +Z.
export function buildFoyer(d:DistrictKit,index:number,screen:string) {
  const bronze=0x92704d, gold=0xcdad79, shadow=0x211e22, stone=0xdacbb2;
  const brass=0xb28d58, glow=0xffda99, walnut=0x66442d, onyx=0x141821;
  const b=d.box.bind(d), cyl=d.cyl.bind(d);
  // Stone floor, satin brass threshold, solid rear and return walls.
  b(0,.072,-2,10.96,.098,3.98,stone);
  b(0,.096,-.03,10.92,.044,.04,brass,'metal');
  b(0,1.88,-3.935,10.94,3.55,.126,walnut,'wood');
  for(const s of [-1,1]){
    b(5.353*s,1.825,-2.27,.16,3.44,3.42,bronze,'metal');
    for(let j=0;j<18;j++)
      b(5.457*s,1.805,-.686-j*.184,.068,3.35,.089,j%3?gold:bronze,'metal');
    b(5.356*s,1.796,-.494,.215,3.37,.188,brass,'metal');
    b(5.353*s,1.806,-.394,.05,3.28,.019,glow,'warm');
    b(5.35*s,.196,-.492,.258,.15,.24,onyx);
    d.glow(5.353*s,3.36,-.344,.86,glow);
  }
  // Faceted bronze blade canopy. Its thin floating cornice repeats the
  // stadium's triangles above an inset strip of dark smoked aluminium.
  b(0,3.487,-2,10.99,.181,3.98,bronze,'metal');
  b(0,3.915,-2.097,10.92,.727,3.76,onyx,'metal');
  b(0,4.333,-2,10.98,.214,3.98,stone);
  b(0,4.236,-.08,10.94,.067,.13,gold,'metal');
  b(0,3.566,-.075,10.93,.027,.127,glow,'warm');
  b(0,4.184,-.075,10.93,.022,.127,glow,'warm');
  for(let j=0;j<10;j++) {
    const x=-5.4+.68*j;
    d.beam([x,3.61,-.148],[x+.34,4.149,-.081],.044,gold);
    d.beam([x+.34,4.149,-.081],[x+.68,3.61,-.148],.044,brass);
    d.beam([x,4.149,-.081],[x+.34,3.61,-.148],.019,bronze);
    d.beam([x+.34,3.61,-.148],[x+.68,4.149,-.081],.019,bronze);
  }
  for(const s of [-1,1]){
    b(s*5.434,3.887,-2.03,.084,.64,3.81,bronze,'metal');
    b(s*5.482,4.16,-2.03,.018,.023,3.77,glow,'warm');
  }

  // The right-hand fascia carries one continuous Arabic wordmark. Size the
  // lettering by ink bounds so that font substitutions on phones stay legible.
  const W=1536,H=256,canvas=typeof OffscreenCanvas!=='undefined'
    ?new OffscreenCanvas(W,H):document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d') as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
  ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.font='bold 200px "Noto Sans Arabic","Geeza Pro",Arial,sans-serif';
  ctx.fillStyle='#fff0cd';
  const title='إدارة الفعاليات',m=ctx.measureText(title);
  const ascent=m.actualBoundingBoxAscent||160,descent=m.actualBoundingBoxDescent||48;
  const left=m.actualBoundingBoxLeft??m.width/2, right=m.actualBoundingBoxRight??m.width/2;
  const scale=Math.min(1420/(left+right),228/(ascent+descent));
  ctx.translate(W/2,H/2);ctx.scale(scale,scale);
  ctx.fillText(title,(left-right)/2,(ascent-descent)/2);
  const face=new T.CanvasTexture(canvas as any);
  face.colorSpace=T.SRGBColorSpace;face.anisotropy=4;
  const sign=new T.Mesh(new T.PlaneGeometry(3.3,.55),new T.MeshBasicMaterial({
    map:face,alphaTest:.19,transparent:true,toneMapped:false
  }));
  sign.position.set(3.37,3.878,-.1);
  d.root.add(sign);
  b(1.396,3.88,-.096,.024,.487,.05,gold,'metal');

  // Large, flush LED display beside the glass entrance. The light pools are
  // confined to the plinth so that they don't obscure the office next door.
  b(-2.13,1.741,-2.204,6.27,3.19,3.28,shadow);
  b(-2.13,1.745,-.507,6.173,2.825,.142,brass,'metal');
  b(-2.13,1.745,-.427,6.091,2.742,.084,onyx,'metal');
  d.panel(screen,-2.13,1.745,-.378,6.014,2.506);
  for(const y of [.302,3.194]) b(-2.13,y,-.404,6.163,.02,.039,gold,'metal');
  d.pool(-3.57,.126,-.25,3.6,1.86,0xfa1772,.45,true);
  d.pool(-.81,.126,-.25,3.28,1.68,0x2191ff,.43,true);

  // A warm, recessed lobby with a fluted counter and a luminous backdrop.
  b(3.09,1.762,-3.833,4.23,3.24,.06,0x60462d,'wood');
  for(let i=0;i<23;i++)
    b(1.06+i*.18,1.726,-3.757,.083,3.17,.101,i%3?0x937050:0xb9915d,'wood');
  for(const x of [1.36,1.72,4.42,4.78])
    b(x,1.805,-3.688,.026,2.962,.034,glow,'warm');
  b(3.067,2.105,-3.651,2.33,1.035,.086,brass,'metal');
  d.panel(screen,3.067,2.105,-3.603,2.22,.925);
  b(3.095,.598,-2.511,2.55,.94,.603,0x63432d,'wood');
  for(let i=0;i<26;i++)
    b(1.91+i*.095,.601,-2.184,.053,.827,.055,i%2?brass:gold,'metal');
  b(3.095,.198,-2.131,2.48,.019,.04,glow,'warm');
  b(3.095,1.11,-2.511,2.7,.095,.796,stone);
  b(2.364,1.279,-2.467,.062,.253,.072,shadow,'metal');
  b(2.364,1.445,-2.467,.536,.324,.052,onyx,'metal',-.18);
  for(const x of [1.86,3.09,4.32]){
    for(const z of [-.359,-1.82,-3.092]) {
      cyl(x,3.381,z,.104,.038,onyx,'metal');
      cyl(x,3.356,z,.079,.015,glow,'warm');
      d.glow(x,3.333,z,.61,glow);
    }
    d.pool(x,.129,-1.244,2,3.85,0xffb759,.48,true);
  }

  // Real transparent glazing over the interior. The brass door handles are
  // supported at both ends and a thin double stripe marks the fixed panes.
  const panes=new T.Mesh(new T.PlaneGeometry(4.17,3.22),new T.MeshStandardMaterial({
    transparent:true,opacity:.154,roughness:.145,metalness:.38,envMapIntensity:1.18,
    depthWrite:false,color:0x709caa,side:T.DoubleSide
  }));
  panes.position.set(3.104,1.755,-.735);d.root.add(panes);
  for(const x of [1.035,2.105,3.104,4.105,5.18]){
    const side=x<1.1||x>5;
    b(x,1.752,-.721,side?.141:.053,3.238,.091,side?brass:bronze,'metal');
  }
  for(const y of [.163,2.677,3.335])
    b(3.104,y,-.718,4.22,.063,.11,brass,'metal');
  for(const s of [-1,1]){
    const x=3.104+s*.116;
    for(const y of [.855,1.759]) b(x,y,-.648,.039,.044,.143,brass,'metal');
    cyl(x,1.306,-.563,.023,1.021,gold,'metal');
    for(const y of [1.073,1.111]) b(3.104+1.518*s,y,-.724,.927,.013,.027,stone);
  }
  b(1.131,1.86,-.555,.511,3.087,.288,bronze,'metal');
  b(1.134,2.597,-.392,.464,.464,.054,onyx);
  d.panel('bay'+String(index).padStart(2,'0'),1.133,2.597,-.352,.363,.363);
  b(1.134,1.314,-.399,.023,1.704,.044,glow,'warm');
}
