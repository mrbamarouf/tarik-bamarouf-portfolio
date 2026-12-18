import * as T from "three";
import type { DistrictKit } from "./DistrictKit";
type V=[number,number,number];
type UV=[number,number];

// The gold screen is a folded, perforated frieze. The crown is an open ring
// of radial trusses with translucent white triangular fabric between the ribs.
export function buildJewel(d:DistrictKit){
 const mid=-14.65, n=24, step=2*Math.PI/n;
 const polar=(a:number,r:number,y:number):V=>[Math.sin(a)*r,y,mid+Math.cos(a)*(r+2.5)];
 const mesh=(mat:T.Material)=>{
  const pos:number[]=[],uv:number[]=[],c:number[]=[],tint=new T.Color();
  function point(p:V,k:UV,col:number){pos.push(...p);uv.push(...k);tint.setHex(col);c.push(tint.r,tint.g,tint.b)}
  return {
   tri:(a:V,b:V,e:V,col:number,ax:UV=[0,0],bx:UV=[1,0],ex:UV=[.5,1])=>{point(a,ax,col);point(b,bx,col);point(e,ex,col)},
   finish:()=>{
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    geo.computeVertexNormals();
    const m=new T.Mesh(geo,mat);m.receiveShadow=false;d.root.add(m);
   }
  }
 };
 const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(624,832):document.createElement("canvas");
 canvas.width=624;canvas.height=832;
 const g=canvas.getContext("2d") as any;
 const base=g.createLinearGradient(0,0,0,832);
 base.addColorStop(0,'#f8dfad');base.addColorStop(.15,'#aa7e53');base.addColorStop(.62,'#e0b270');base.addColorStop(1,'#ffde98');
 g.fillStyle=base;g.fillRect(0,0,624,832);
 let seed=3251;const rand=()=>{seed=(seed*48271)%2147483647;return seed/2147483647};
 for(let i=0;i<35;i++)for(let j=0;j<26;j++){
   const x=(j+.5)*24,y=12+i*24,r=3.6+Math.pow(i/36,.78)*7.8;
   const ink=rand();
   g.fillStyle=ink<.08?'#ffedb2':ink<.23?'#785440':'#342938';
   g.beginPath();
   for(let k=0;k<8;k++){
     const f=k%2?.67:1;
     g.lineTo(x+Math.cos(k*Math.PI/4)*r*f,y+Math.sin(k*Math.PI/4)*r*f);
   }
   g.closePath();g.fill();
   if(ink>.18){g.fillStyle=ink>.42?'#201d2b':'#ffd080';g.fillRect(x-1.8,y-1.8,3.6,3.6)}
 }
 const tx=new T.CanvasTexture(canvas as any);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
 const gold=new T.MeshStandardMaterial({map:tx,emissiveMap:tx,emissive:0xffbf6f,emissiveIntensity:.36,side:T.DoubleSide,metalness:.27,roughness:.47,vertexColors:true});
 const crown=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.18,roughness:.57,emissive:0x3e352a,emissiveIntensity:.21});
 const sails=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.04,roughness:.68,emissive:0xa8bcd2,emissiveIntensity:.45});
 const lattice=mesh(gold),roof=mesh(crown),cloth=mesh(sails);
 const goldRib=0xc29968, structure=0x77664f;
 for(let i=0;i<n;i++){
  const a=i*step,b=a+step,h=a+step*.5;
  const gate=i===0||i===n-1;
  const upperExit=i===19||i===20;
  const low=(f:number)=>gate?polar(f,26.85,5.09):polar(f,25.4,1.38);
  const lo=low(a),hi=low(b);
  const tip=polar(h,29.4,11.48),tipNext=polar(h+step,29.4,11.48);
  const top=polar(a,29.55,13.22),end=polar(b,29.55,13.22);
  const foot=polar(a,25.45,.28),foot1=polar(b,25.45,.28);
  lattice.tri(lo,hi,tip,i%2?0xeed6ad:0xffefd2);
  lattice.tri(tip,hi,tipNext,0xc3a68a,[0,1],[.5,0],[1,1]);
  if(!upperExit)roof.tri(tip,end,tipNext,0xb79870);
  if(!gate){roof.tri(lo,foot,hi,0x584335);roof.tri(hi,foot,foot1,0x584335);
  d.beam(foot,foot1,.16,structure,'metal');}
  d.beam(lo,hi,.16,goldRib,'metal');
  d.beam(lo,tip,.22,structure,'metal');d.beam(hi,tip,.22,structure,'metal');
  d.beam(gate?lo:polar(a,25.58,1.42),polar(h,29.59,11.46),.065,0xffdd96,'warm');
  d.beam(gate?hi:polar(b,25.58,1.42),polar(h,29.59,11.46),.065,0xffcf80,'warm');
  if(!upperExit){d.beam(top,tip,.145,structure,'metal');d.beam(tip,end,.145,structure,'metal');}
  const left=polar(a,26.8,14.8),right=polar(b,26.8,14.8);
  const peak=polar(h,27.65,15.24),valley=polar(h,22.7,15.87);
  const inner=polar(a,17.25,16.9),next=polar(b,17.25,16.9);
  const crest=polar(a,22.2,16.16),crest1=polar(b,22.2,16.16);
  if(!upperExit){
  roof.tri(top,tip,left,0xb89f79);roof.tri(left,tip,peak,0xe2ceaa);
  roof.tri(tip,end,right,0xe8d1a6);roof.tri(peak,tip,right,0xc4af8f);
  roof.tri(left,peak,crest,0xc7b68e);roof.tri(right,crest1,peak,0xead9bc);
  roof.tri(crest,peak,inner,0xd6c39b);roof.tri(crest1,next,peak,0xa4977a);
  // A slightly convex tensioned fabric panel above each section of seating.
  cloth.tri(inner,peak,valley,0xe1efff);cloth.tri(next,valley,peak,0xbacde5);
  cloth.tri(inner,valley,next,0xf8f9f2);
  }
  if(!upperExit){
  d.beam(top,left,.108,structure,'metal');d.beam(peak,tip,.095,structure,'metal');
  d.beam(peak,inner,.13,structure,'metal');d.beam(peak,next,.13,structure,'metal');
  d.beam(inner,next,.27,0xfff5da,'warm');
  const support=polar(a,23.77,11.55);
  d.beam(support,inner,.16,0x51464a,'metal');
  d.beam(support,peak,.132,0x92877b,'metal');
  d.beam(polar(a,17.4,16.35),polar(b,17.4,16.35),.085,0xffeac0,'warm');
  d.glow(...polar(a,17.6,16.42),2.1,0xffebcd);
  }
  if(i===0)continue;
  d.glow(...polar(a,25.8,1.35),3.3,0xffb058);
  d.pool(...polar(a,26.5,.194),6,6,0xf7ab57,.86,true);
  for(let j=-1;j<=1;j++){
    const f=a+j*.059;
    d.box(...polar(f,25.55,.755),.88,.945,.091,0x1d232b,'glass',f);
    d.box(...polar(f,25.64,1.175),.82,.051,.052,0xffdd93,'warm',f);
  }
 }
 // Structural facade base and illuminated pedestrian stair approaches.
 for(let i=0;i<n;i++){
  const a=i*step,b=(i+1)*step;
  if(i!==0&&i!==n-1){
   d.beam(polar(a,26.2,.38),polar(b,26.2,.38),.24,0x927b62,'metal');
   d.beam(polar(a,26.6,.17),polar(b,26.6,.17),.14,0x746658,'matte');
   for(const h of [.42,.86])d.beam(polar(a,26.87,h),polar(b,26.87,h),.046,0x9b8974,'metal');
   d.beam(polar(a,26.87,.16),polar(a,26.87,.98),.075,0x6c6155,'metal');
  }
 }
 lattice.finish();roof.finish();cloth.finish();
 return (night:boolean)=>{
  gold.emissiveIntensity=night?1.18:.18;
  crown.emissiveIntensity=night?.84:.12;
  sails.emissiveIntensity=night?.67:.095;
 };
}
