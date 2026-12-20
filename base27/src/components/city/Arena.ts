import * as T from "three";
import type { DistrictKit } from "./DistrictKit";

// Section through a raked, open-air bowl inside the stadium.
// A ring is a strip following the same elliptical plan for the entire venue.
export function arenaSky(d:DistrictKit){
 const c=new T.Color();
 const row=(a:number,r:number,y:number)=>[Math.sin(a)*r,y,-14.65+Math.cos(a)*(r+2.5)] as [number,number,number];
 for(let i=0;i<16;i+=2){
   const a=2*Math.PI*(i+.5)/16;
   const col=c.setHSL(.785+.165*Math.sin(a*3-.2),.92,.61,T.SRGBColorSpace).getHex();
   d.cone(row(a,16.9,16.88),row(a+1.62,9,34),.044,.95,col,.2);
 }
}
export function buildArena(d:DistrictKit) {
 const mid=-14.65, tau=2*Math.PI, N=144;
 let seed=5384;
 const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const pos:number[]=[],colors:number[]=[],index:number[]=[];
 const c=new T.Color();
 const rgb=(a:number,l=.53)=>c.setHSL(.785+.165*Math.sin(a*3-.2),.92,l,T.SRGBColorSpace).getHex();
 const row=(a:number,r:number,y:number)=>[Math.sin(a)*r,y,mid+Math.cos(a)*(r+2.5)] as [number,number,number];
 // Open the actual seating meshes along the entrance aisle.
 const passage=(a:number,r:number)=>{
   const [x,,z]=row(a,r,0);
   return Math.abs(x)<2.6&&z>-3.3;
 };
 function band(r:number,y:number,q:number,h:number,color:number,led=false){
  const n=pos.length/3;
  for(let j=0;j<=N;j++){
   const a=j*tau/N;
   pos.push(...row(a,r,y),...row(a,q,h));
   if(led){c.setHex(rgb(a,color/100)).multiplyScalar(j%6===0?.82:1)}
   else c.setHex(color);
   colors.push(c.r,c.g,c.b,c.r,c.g,c.b);
   const k=n+j*2;
   if(j<N && (y<=.111&&h<=.111&&r!==q || !passage(a+tau/(2*N),(r+q)/2)))index.push(k,k+1,k+2,k+1,k+3,k+2);
  }
 }
 const ground=0x272338;
 band(.01,.111,24.4,.111,ground);
 band(24.4,-1.8,24.4,.14,0x454456);
 band(23.6,.08,23.6,11.75,0x161627);
 const dots:number[]=[],tints:number[]=[];
 for(let tier=0;tier<3;tier++){
   const R=15.45+tier*2.76,H=.21+3.67*tier;
   for(let k=0;k<7;k++){
     let r=R+k*.365,y=H+k*.453;
     band(r,y,r+.375,y,k%2?0x281b4a:0x292747);
     band(r+.37,y,r+.37,y+.465,k%2?0x341d4f:0x231d44);
     const count=356+43*tier;
     for(let j=0;j<count;j++){
       const a=tau*(j+random()*.24)/count;
       if((a*20/tau)%1<.075||Math.abs(a-Math.PI)<.95||passage(a,r))continue;
       dots.push(...row(a,r+.12,y+.27+random()*.22));
       const col=random();c.setHex(col>.956?0xffeadc:rgb(a,.36+random()*.36));tints.push(c.r,c.g,c.b);
     }
   }
   const r=R+2.51, y=H+3.16;
   band(r-.16,y,r+.39,y,0x28223a);
   band(r-.17,y,r-.17,y+.45,57,true);
   band(r-.18,y+.42,r-.18,y+.47,0xb7dfff);
   for(let j=0;j<20;j++){
    const a=tau*(j+.013)/20;
    if(passage(a,R+1.2))continue;
    d.beam(row(a,R,H+.1),row(a,R+2.5,H+3.3),.17,0x574674,'metal');
    d.beam(row(a,R,H+.25),row(a,R+2.5,H+3.42),.04,rgb(a,.74),'light');
   }
 }
 band(23,11.37,23,11.78,0x372640);
 band(23,11.78,24.1,11.78,0x362c46);
 band(23,11.78,23.11,11.78,0xffd2ff);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.setIndex(index);
 geometry.computeVertexNormals();
 const arenaSurface=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
 arenaSurface.name="open arena surface";d.root.add(arenaSurface);
 const points=new T.BufferGeometry();
 points.setAttribute('position',new T.Float32BufferAttribute(dots,3));
 points.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 // Continuous lighting on the underside of the two balcony rims.
 for(let j=0;j<36;j++){
   const a=j*tau/36;
   for(const level of [0,1])d.glow(...row(a,17.62+level*2.76,3.62+level*3.67),2.35,rgb(a,.59));
 }
 d.root.add(new T.Points(points,new T.PointsMaterial({vertexColors:true,size:.51,map:d.texture('falloff'),transparent:true,alphaTest:.03,blending:T.AdditiveBlending,toneMapped:false,depthWrite:false})));
 for(let i=0;i<16;i++){
   const a=tau*(i+.5)/16, col=rgb(a,.61);
   d.glow(...row(a,22.87,11.72),3,col);

 }
}
