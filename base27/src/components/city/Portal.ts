import * as T from 'three';
import type {DistrictKit} from './DistrictKit';

// Front threshold at z=0. The gallery continues through the full 8 m aperture at -9.
export function buildPortal(d:DistrictKit){
  const box=d.box.bind(d),beam=d.beam.bind(d);
  const brass=0xc6a16b,brushed=0x987147,graphite=0x23232b,stone=0xb9a58a;
  const glow=0xffd28e,ivory=0xffe2b5;
  // Limestone floor and continuous ceiling, including the canopy overhang.
  box(0,.09,-4.03,13.96,.10,9.94,stone);
  // Continuous recessed stone apron at both ends of the canopy.
  box(0,.101,-9.37,8.0,.08,.8,stone);
  box(0,.141,.906,13.96,.003,.077,brass,'metal');
  for(let i=0;i<8;i++)box(0,.142,-.2-i*1.2,8,.004,.016,0x756654,'metal');
  for(const x of [-2.4,-1.2,0,1.2,2.4])box(x,.142,-4.03,.015,.004,9.94,0x756654,'metal');
  box(0,5.945,-4.07,13.98,1.69,9.86,graphite);
  box(0,6.84,-4.04,14.18,.112,9.91,brushed,'metal');
  box(0,6.801,.901,14.2,.059,.055,glow,'warm');
  box(0,5.136,.914,14.2,.11,.151,brass,'metal');
  box(0,5.145,.994,14.11,.036,.022,ivory,'warm');
  box(0,6.757,.931,14.2,.022,.039,brass,'metal');
  // Pleated bronze roof and edge trusses echo the stadium ribs.
  const vertices:number[]=[],colors:number[]=[];
  const c=new T.Color();
  type V=[number,number,number];
  const facet=(a:V,b:V,e:V,hex:number)=>{
    vertices.push(...a,...b,...e);c.setHex(hex);
    for(let i=0;i<3;i++)colors.push(c.r,c.g,c.b);
  };
  for(let i=0;i<8;i++) {
    const x=(i-4)*1.765;
    const a:V=[x,6.895,.82],b:V=[x+1.765,6.895,.82];
    const e:V=[x,6.895,-8.73],f:V=[x+1.765,6.895,-8.73];
    const peak:V=[x+.8825,7.57,-6.5];
    facet(a,b,peak,0xba9965);facet(e,a,peak,0x877252);
    facet(b,f,peak,0xe0ba7f);facet(f,e,peak,0x907c63);
    beam(a,peak,.039,brass);beam(b,peak,.039,brass);
  }
  const canopy=new T.BufferGeometry();
  canopy.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  canopy.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  canopy.computeVertexNormals();
  d.root.add(new T.Mesh(canopy,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.27,roughness:.49})));

  for(const s of [-1,1]){
    // Pair of bronze gatehouses. The jambs, soffit and floor stay continuous.
    box(5.48*s,2.595,-4.505,2.78,5.014,9.01,graphite);
    box(4.14*s,2.595,-4.505,.10,4.99,9.01,0x715342,'metal');
    box(5.45*s,2.566,.025,2.77,4.91,.08,0x765339,'warm');
    box(5.45*s,.375,.118,2.97,.47,.255,0x403533);
    box(5.45*s,.634,.206,2.91,.038,.122,glow,'warm');
    box(4.12*s,2.586,.142,.211,5,.218,brass,'metal');
    box(4.09*s,2.646,.261,.052,4.83,.02,ivory,'warm');
    box(6.854*s,2.586,.142,.208,5,.218,brass,'metal');
    for(const side of [-1,1]){
      const x=5.46+1.29*side;
      beam([s*x,.61,.255],[5.46*s,5.14,.81],.131,brass);
      beam([s*x,.65,.329],[5.46*s,5.13,.887],.032,glow,'warm');
      beam([s*x,5.09,.233],[5.46*s,.61,.21],.068,brushed);
    }
    for(let j=0;j<9;j++)box(s*6.975,2.602,-.45-j*.98,.142,4.89,.086,brass,'metal');
    for(let j=0;j<3;j++){
      const x=3.26+j*1.212;
      beam([x*s,5.302,.96],[(x+.606)*s,6.61,.96],.064,brass);
      beam([(x+.606)*s,6.61,.96],[(x+1.212)*s,5.302,.96],.064,brass);
    }
    // Recessed wayfinding light on each side of the entry walk.
    for(const x of [2.9,3.06]){
      box(x*s,.143,-4.04,.061,.014,9.884,brass,'metal');
      if(x===2.9)box(x*s,.152,-4.04,.023,.008,9.884,ivory,'warm');
    }
    box(4.051*s,.36,-4.5,.082,.443,9,brushed,'metal');
    box(4.006*s,.395,-4.5,.012,.046,9,glow,'warm');
    box(s*3.04,5.058,-4.028,.123,.09,9.93,glow,'warm');
    for(let j=0;j<6;j++){
      const z=-.36-j*1.64;
      box(4.048*s,2.83,z,.077,4.52,.161,brass,'metal');
      box(4.002*s,2.823,z,.011,4.495,.048,ivory,'warm');
      d.glow(3.834*s,4.895,z,1.27,glow);
      d.pool(3.44*s,.169,z,3.41,2.86,0xffb757,.52,true);
      if(j<5){
        box(4.075*s,2.702,z-.827,.036,3.724,1.298,0x312830);
        beam([4.028*s,.84,z-.193],[4.028*s,4.61,z-1.444],.055,brass);
        beam([4.028*s,4.61,z-.193],[4.028*s,.84,z-1.444],.055,brushed);
      }
    }
    for(let j=0;j<3;j++){
      const x=s*(4.53+j*.934);
      box(x,.612,1.51,.173,1.01,.173,graphite,'metal');
      box(x,1.068,1.51,.181,.131,.181,glow,'warm');
      box(x,1.169,1.51,.199,.073,.199,brass,'metal');
      d.glow(x,1.103,1.51,1.26,glow);
      d.pool(x,.127,1.51,2.19,2.24,0xffb857,.49,true);
    }
  }
  for(let j=0;j<6;j++){
    const z=-.36-j*1.64;
    box(0,5.079,z,8.06,.094,.16,brass,'metal');
    box(0,5.025,z,6.05,.018,.047,ivory,'warm');
    d.pool(0,.159,z,7.98,2.47,0xffcb86,.215,true);
  }
  // Backlit lettering and matching pierced bronze grilles share one atlas.
  const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1536,768):document.createElement('canvas');
  canvas.width=1536;canvas.height=768;
  const g=canvas.getContext('2d') as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
  g.textAlign='center';g.direction='rtl';g.textBaseline='alphabetic';
  g.font='bold 225px "Noto Sans Arabic","Geeza Pro",Arial,sans-serif';
  const txt='بوابة الفعاليات',metrics=g.measureText(txt);
  const ascent=metrics.actualBoundingBoxAscent||178,descent=metrics.actualBoundingBoxDescent||46;
  const left=metrics.actualBoundingBoxLeft||metrics.width*.5,right=metrics.actualBoundingBoxRight||metrics.width*.5;
  g.save();g.translate(768,124);
  const fit=Math.min(1410/(left+right),218/(ascent+descent));
  g.scale(fit,fit);g.fillStyle='#fff0ca';
  g.fillText(txt,(left-right)*.5,(ascent-descent)*.5);g.restore();
  g.direction='ltr';g.font='600 68px Arial,sans-serif';g.fillStyle='#f4bf7c';
  g.fillText('E V E N T S    G A T E',768,327);
  g.fillRect(157,299,176,3);g.fillRect(1203,299,176,3);
  const gradient=g.createLinearGradient(0,368,0,768);
  gradient.addColorStop(0,'#6a4e33');gradient.addColorStop(.45,'#ac7843');
  gradient.addColorStop(1,'#443323');g.fillStyle=gradient;
  g.fillRect(0,368,230,400);
  for(let y=378;y<768;y+=18)for(let x=9;x<230;x+=18){
    const r=(.52+.48*Math.sin((y-368)*Math.PI/400))*7;
    g.beginPath();
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4,rr=j%2?r*.55:r;
      g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);
    }
    g.closePath();g.fillStyle=(x+y)%7===0?'#513719':'#ffcd7d';g.fill();
  }
  const tx=new T.CanvasTexture(canvas as any);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  const positions:number[]=[],tex:number[]=[];
  function plate(x:number,y:number,z:number,w:number,h:number,u:number,v:number,U:number,V:number){
    for(const i of [0,1,2,0,2,3]){
      const r=i===1||i===2,t=i>1;
      positions.push(x+(r?.5:-.5)*w,y+(t?.5:-.5)*h,z);
      tex.push((r?U:u)/1536,1-(t?v:V)/768);
    }
  }
  plate(0,5.947,.937,6.35,1.488,0,0,1536,360);
  for(const side of [-1,1])plate(side*5.463,2.84,.095,2.58,4.39,1,369,228,767);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  d.root.add(new T.Mesh(geo,new T.MeshBasicMaterial({map:tx,alphaTest:.26,toneMapped:false})));
}
