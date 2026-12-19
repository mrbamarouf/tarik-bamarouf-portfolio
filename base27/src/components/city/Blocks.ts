// The logistics pier and the event plaza have independent address books.
export const operators=[{slug:"kayan-tuwaiq",sign:"kayan",ar:"كيان طويق",en:"Kayan Tuwaiq",truck:true}];
export const venues=[{slug:"ex-events-exhibitions",screen:"exscreen",ar:"EX Events",en:"EX Events"}];
export const projectCount=(count:number,ar:boolean)=>ar?(count===1?"مشروع واحد":`${count} ${count>=3&&count<=10?"مشاريع":"مشروعًا"}`):`${count} ${count===1?"Project":"Projects"}`;
export const berth=274,bayPitch=28;
export const morePort=(operators.length-1)*bayPitch;
export const plazaStart=333+morePort;
export const moreStage=(venues.length-1)*14;
export const extension=132+morePort+moreStage;
export const stops=[
 ...operators.map((e,i)=>({...e,center:berth+i*bayPitch,focus:282+i*bayPitch,zone:'port' as const,motif:'freight'})),
 ...venues.map((e,i)=>({...e,center:plazaStart,focus:340+morePort+(i+.5)*(14.8+moreStage)/venues.length,zone:'events' as const,motif:'beam'}))
];
export function isStorefront(t:{slug:string|null}){return !stops.some(s=>s.slug===t.slug)}
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const angle=38*Math.PI/180;
export type Trip='port'|'arena'|'towers';
// `towers` is accepted in saved visits from earlier releases. The main route
// now always passes through the stadium.
export let trip:Trip='arena';
export const fork=246, pier=256, quay=282, stadium=310+morePort, seats=348+morePort, towers=386+morePort+moreStage;
export const showcaseStart=340+morePort, showcaseEnd=354.8+morePort+moreStage;
export function stadiumProjectAt(s:number){
 const ratio=(s-showcaseStart)/(showcaseEnd-showcaseStart);
 return venues[Math.max(0,Math.min(venues.length-1,Math.floor(ratio*venues.length)))];
}
export function stadiumScreenMix(s:number){
 const step=(showcaseEnd-showcaseStart)/venues.length;
 const i=Math.max(0,Math.min(venues.length-1,Math.floor((s-showcaseStart)/step)));
 const boundary=showcaseStart+i*step;
 const fade=i>0?Math.min(1,Math.max(0,(s-boundary)/Math.min(.8,step*.2))):1;
 return {from:venues[Math.max(0,i-1)],to:venues[i],mix:fade*fade*(3-2*fade)};
}
export function isStadiumShowcase(s:number){return s>=showcaseStart-.05&&s<=showcaseEnd+.05;}
export const merge=378+morePort+moreStage;
export const businessGateAt=369+morePort+moreStage;
export const START=-31;
export const portEntrance=263.5;
const begin=227;
let previous=0;
export function selectTrip(which:Trip){trip=which==='port'?'port':'arena'}
export function restoreTrip(s:number, remembered?:Trip){
 trip='arena';previous=s;
 if(s<239)return;
 if(remembered){selectTrip(remembered);return}
 const hash=typeof window!=='undefined'?window.location.hash:'';
 if(operators.some(x=>hash==='#door-'+x.slug))trip='port';
}
type Key=[number,number,number,number,number,number];
// Each pose in the local frame is [walk distance, along the coast, inland,
// elevation, heading, pitch]. Positive heading turns toward the stadium.
// Monotone cubic interpolation keeps velocity continuous with no overshoot.
function pose(a:Key[],s:number){
 let i=0;while(i<a.length-2&&s>a[i+1][0])i++;
 const m=a[i-1]??a[i],u=a[i],v=a[i+1],n=a[i+2]??v;
 const len=v[0]-u[0],t=Math.min(1,Math.max(0,(s-u[0])/len)),t2=t*t;
 const slope=(x:number,y:number)=>x*y<=0?0:2*x*y/(x+y);
 return [1,2,3,4,5].map(j=>{
  const sec=(v[j]-u[j])/len,lo=slope((u[j]-m[j])/(u[0]-m[0]||1),sec),hi=slope(sec,(n[j]-v[j])/(n[0]-v[0]||1));
  return u[j]+(v[j]-u[j])*t2*(3-2*t)+len*t*(1-t)*((1-t)*lo-t*hi)
 });
}
const half=Math.PI/2;
function itinerary(m:number,way:Trip){
 const a=morePort,b=moreStage, A=59+a;
 const nodes:Key[]=[
  [227,-47,0,1.9,.03,.115],
  [238,-23,1.6,2.45,-.126,.064],
  [242,-15,3.6,2.6,-.395,.046],
  [246,-7.72,5.4,2.76,-.866,.012],
  [251,-1.94,9.7,3.01,-1.331,.019],
  [256,-.48,10.2,3.21,-1.441,.008],
  [260,0,9.4,3.2,-1.448,.006],
  [261,0,8.5,3.2,-1.448,.006],
 ];
 const plaza=(at:number,x:number,z:number,y:number,heading:number,pitch:number)=>nodes.push([at+a,x+A,z,y,heading,pitch]);
 if(way==='port'){
  nodes.push(
   [264,0,-7,1.79,-half,.026],
   [268,0,-26,1.79,-half,.03],
   [272,0,-40,1.79,-half,.04],
   [275,.35,-51,1.79,-1.49,.05],
   [278,1.38,-59+3*m,1.79,-1.38,.07],
   ...operators.map((_,i)=>[282+i*bayPitch,4.8+i*bayPitch,-68.4+5.83*m,1.79+.72*m,-1.551,.17-.11*m] as Key),
   [285+a,4.4+a,-67.9+5.83*m,1.79+.72*m,-1.526,.17-.11*m],
   [289+a,1.3,-58+3*m,1.79,-1.38,.064],
   [293+a,0,-41,1.79,.14,.03],
   [296+a,0,-22,1.79,1.21,.045],
   // Stay on the centreline until clear of the rail and port marker.
   [298+a,0,-4,1.79,1.11,.075],
   [299+a,3,1.2,1.79,.42,.075],
   [300+a,20+a,1.2-2*m,1.79,.66,.09]
  );
 }else{
  nodes.push(
   [268,4.25,7,2.91,-.71,.025],
   [276,12,1.52,2.43,.113,.092],
   [284+a,20+a,-2,4.23,.686,.09],
   [293+a,33+a,-7-32*m,16.2+12*m,1.125+.163*m,-.187-.017*m],
   [298+a,41+a,-8-35*m,20.4+10*m,1.269+.119*m,-.264+.064*m]
  );
 }
 plaza(304,-6,1.7-13*m,5.67,1.357,.008);
 plaza(310,-.9,5.46-14*m,2.55,1.51,.093-.045*m);
 plaza(317,0,6.95-15*m,2.28,half,.099-.05*m);
 plaza(320,.16,7.1-15*m,2.25,half,.1-.05*m);
 {
  // Enter along the same surveyed axis, directly facing the actual EX screen.
  plaza(324,0,14.8,2.33,half,.023);
  plaza(329,0,23.5,2.34,half,.035);
  plaza(334,0,29.1,2.34,half,.057);
  plaza(338,0,33.4,2.65,half,.063);
  plaza(343,0,36.4-2*m,3.95,half,.055);
  plaza(348,-.25,39.6-3*m,4.16,half,.035);
  plaza(354+b,.05,40.25-1.0*m,4.21,half,.035);
  // Recover the original aerial reveal. Ascend inside the roof opening,
  // then pull back to frame the full bowl before banking toward the towers.
  // The portrait lens needs a higher viewpoint to fit the full diameter.
  plaza(356+b,0,45.5,13.8,half,-.15);
  plaza(359+b,0,51,35+15*m,half,-.82);
  plaza(362+b,2,35,69+47*m,1.66,-1.29);
  plaza(365+b,7,25,66+39*m,1.79,-1.19);
  // Complete the aerial turn above the open plaza, then descend on its
  // centreline with a full, ground-level approach to the business gate.
  plaza(368+b,8,9,39+15*m,1.14,-.68);
  plaza(371+b,8,0,2.55,0,.115);
  plaza(373+b,15,0,2.12,0,.115);
  plaza(375+b,26,0,2.12,0,.115);
  plaza(377+b,39,0,2.12,0,.115);
 }
 plaza(378+b,45+b,0,2.12,0,.115);
 plaza(384+b,51+b,0,1.79,0,.141);
 // The public promenade, pier and forecourt are grade-level. Keep the
 // original seated rise and aerial trajectory; land at walking height.
 for(const key of nodes){
   const s=key[0];
   if(s<324+a){
     key[3]=1.79+(key[3]-1.79)*m;
     if(s>276 && s<317+a && (way!=='port'||s>=304+a))
       key[5]=.115+(key[5]-.115)*m;
   }else if(s>=371+a+b)key[3]=1.79+(key[3]-1.79)*m;
 }
 return nodes;
}
// A route address identifies a door, not a scroll distance. Sample the
// actual curved walk once per layout. Traversing in reverse uses the very
// same length table. The optional pier adds its length only when chosen.
const resolution=16;
let aspect=0;
const tables=new Map<Trip,Float64Array>();
export function fitRoad(w:number,h:number){
 const ratio=smooth((1.18-w/h)/.725);
 if(ratio!==aspect){aspect=ratio;tables.clear()}
}
function distances(){
 const cached=tables.get(trip);
 if(cached)return cached;
 const nodes=itinerary(aspect,trip);
 const out=new Float64Array((merge-begin)*resolution+1);
 out[0]=begin-START;
 let last=[begin-berth,0,1.79,.0,.095];
 for(let i=1;i<out.length;i++){
   const s=begin+i/resolution;
   const next=pose(nodes,s);
   const weight=smooth((s-begin)/15);
   next[0]=s-berth+(next[0]+berth-s)*weight;
   next[1]*=weight;
   next[2]=1.79+(next[2]-1.79)*weight;
   const metres=Math.hypot(next[0]-last[0],next[1]-last[1],next[2]-last[2]);
   const turn=Math.hypot(next[3]-last[3],next[4]-last[4]);
   // The flight may travel faster at altitude, never on the approach
   // to the Towers. Ease the speed limit down well before touchdown.
   const flight=s>=354+morePort+moreStage && s<371+morePort+moreStage;
   const scale=flight?1+10*smooth((next[2]-2.6)/24):1;
   out[i]=out[i-1]+Math.max(metres/scale,turn*5,.09/resolution);
   last=next;
 }
 tables.set(trip,out);
 return out;
}
export function fromRoad(s:number){
 if(s<=begin)return s-START;
 const d=distances();
 if(s>=merge)return d[d.length-1]+s-merge;
 const index=(s-begin)*resolution,lo=Math.floor(index);
 return d[lo]+(index-lo)*(d[lo+1]-d[lo]);
}
export function toRoad(distance:number){
 if(distance<=begin-START)return distance+START;
 const d=distances();
 let lo=0,hi=d.length-1;
 if(distance>=d[hi])return merge+(distance-d[hi]);
 while(hi-lo>1){
   const mid=(lo+hi)>>>1;
   if(d[mid]>distance)hi=mid;else lo=mid;
 }
 return begin+(lo+(distance-d[lo])/(d[hi]-d[lo]))/resolution;
}

let prev=-1;
let paths:Record<Trip,Key[]>;
// Read-only branch geometry for the directory. Drawing the map must not
// advance the live route or reset the optional pier.
export function mapBranch(way: "port"|"arena") {
  const path=itinerary(0,way);
  return (s:number,base:{x:number,z:number})=>{
    if(s<227||s>=252+extension)return base;
    const [x,z]=pose(path,s);
    const weight=smooth((s-227)/15)*(1-smooth((s-merge)/6));
    const dx=s>=merge?0:x+berth-s;
    return {x:base.x+(dx*Math.sin(angle)+z*Math.cos(angle))*weight,z:base.z+(-dx*Math.cos(angle)+z*Math.sin(angle))*weight};
  };
}
export function survey(p:{s:number,x:number,z:number,yaw:number,pitch:number,eye:number},w:number,h:number){
 const s=p.s;
 if(s<238.98 || (trip==='port' && previous>260 && s<=260))trip='arena';
 previous=s;
 if(s<227||s>=252+extension)return p;
 const m=smooth((1.18-w/h)/.725);
 if(prev!==m){paths={port:itinerary(m,'port'),arena:itinerary(m,'arena'),towers:itinerary(m,'towers')};prev=m}
 // Only the short existing entrance canopy is covered. The bowl, seating
 // and exit route are open air, including in rain.

 const [x,z,eye,yaw,pitch]=pose(paths[trip],s);
 (p as any).inGallery=s>=304+morePort&&s<333+morePort&&z>=16.03&&z<=26.03&&Math.abs(x-(59+morePort))<4.1;
 const weight=smooth((s-227)/15)*(1-smooth((s-merge)/6));
 const dx=s>=merge?0:x+berth-s;
 p.x+=(dx*Math.sin(angle)+z*Math.cos(angle))*weight;
 p.z+=(-dx*Math.cos(angle)+z*Math.sin(angle))*weight;
 p.eye+=(eye-p.eye)*weight;p.yaw+=(angle+yaw-p.yaw)*weight;p.pitch+=(pitch-p.pitch)*weight;
 return p;
}

// Project the actual sign, doorway, or approach onto the same screen as
// the rendered frame. A single screen-fixed hotspot misses the sign when
// the walking camera starts its turn, especially on a portrait device.
export function facadeHit(s:number,w:number,h:number,kind:string,sign=false){
 if(!paths||!w||!h)return;
 const [x,z,y,yaw,pitch]=pose(paths[trip],s);
 const f=.5*h/Math.tan(Math.PI*(w<h?74:h<505?60:56)/360);
 const c=Math.cos(yaw),v=Math.sin(yaw),cc=Math.cos(pitch),vv=Math.sin(pitch);
 let x0=w,y0=h,x1=0,y1=0;
 function point(a:number,b:number,up:number){
  const front=(a-x)*c+(b-z)*v,depth=front*cc+(up-y)*vv;
  if(depth<.15)return;
  const l=w*.5+((b-z)*c-(a-x)*v)*f/depth,t=h*.5-((up-y)*cc-front*vv)*f/depth;
  x0=Math.min(x0,l);x1=Math.max(x1,l);y0=Math.min(y0,t);y1=Math.max(y1,t);
 }
 for(const d of [-1,1]){
  if(sign){
   const sx=4.94+d*1.54,sz=-5.19+d*1.63;
   point(sx,sz,1.62);point(sx,sz,3.65);
  }else if(kind==='pier'){
   point(4.55*d,-6,.12);point(4.58*d,-24,.22);point(12*d,-59,11.8);
  }else if(kind==='gate'){
   const A=plazaStart-berth;
   point(A+7*d,16.15,.1);point(A+7*d,16.15,7.38);
   point(A+28*d,52,18.5);
  }else if(kind==='port'){
   const i=Math.max(0,Math.min(operators.length-1,Math.round((s-quay)/bayPitch)));
   point(i*bayPitch+5+d*4,-76,.2);point(i*bayPitch+5+d*4,-76,6.5);
  }
 }
 if(x0>=w-1||x1<=1||y0>=h-1||y1<=1)return;
 const pad=sign?Math.max(8,(48-(y1-y0))/2):6;
 const l=Math.max(0,x0-pad),t=Math.max(0,y0-pad);
 return [l,t,Math.min(w,x1+pad)-l,Math.min(h,y1+pad)-t];
}
