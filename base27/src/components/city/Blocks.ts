// The logistics pier and the event plaza have independent address books.
export const operators=[{slug:"kayan-tuwaiq",sign:"kayan",ar:"كيان طويق",en:"Kayan Tuwaiq",truck:true}];
export const venues=[{slug:"ex-events-exhibitions",screen:"exscreen",ar:"EX Events",en:"EX Events"}];
export const berth=274,bayPitch=28;
export const morePort=(operators.length-1)*bayPitch;
export const plazaStart=333+morePort;
export const moreStage=(venues.length-1)*14;
export const extension=132+morePort+moreStage;
export const stops=[
 ...operators.map((e,i)=>({...e,center:berth+i*bayPitch,focus:282+i*bayPitch,zone:'port' as const,motif:'freight'})),
 ...venues.map((e,i)=>({...e,center:plazaStart,focus:334+morePort,zone:'events' as const,motif:'beam'}))
];
export function isStorefront(t:{slug:string|null}){return !stops.some(s=>s.slug===t.slug)}
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const angle=38*Math.PI/180;
export type Trip='port'|'arena'|'towers';
export let trip:Trip='towers';
export const fork=246, pier=256, quay=282, stadium=310+morePort, hall=334+morePort, seats=354+morePort+moreStage, towers=386+morePort+moreStage;
export const merge=378+morePort+moreStage;
const begin=251;
let previous=0;
export function selectTrip(which:Trip){trip=which}
export function restoreTrip(s:number, remembered?:Trip){
 trip='towers';previous=s;
 if(s<239||s>=merge)return;
 if(remembered){trip=remembered;return}
 const hash=typeof window!=='undefined'?window.location.hash:'';
 if(hash==='#door-events')trip='arena';
 else if(operators.some(x=>hash==='#door-'+x.slug))trip='port';
}
// The waterfront is the default road. Both detours begin and end at
// shared camera poses so walking backwards through them is continuous.
const factor=2.18;
export const toRoad=(s:number)=>s<=begin?s:s+Math.min((merge-begin)/factor,s-begin)*(factor-1);
export const fromRoad=(s:number)=>s<=begin?s:s-Math.min(merge-begin,s-begin)*(1-1/factor);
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
  [227,-41,0,1.9,.03,.115],
  [238,-23,1.6,2.45,-.126,.064],
  [242,-15,3.6,2.6,-.395,.046],
  [246,-7.72,5.4,2.76,-.866,.012],
  [251,-1.94,9.7,3.01,-1.331,.019],
  [256,-.12,10.1,3.21,-1.441,.008],
  [260,0,9.94,3.2,-1.448,.006],
 ];
 const plaza=(at:number,x:number,z:number,y:number,heading:number,pitch:number)=>nodes.push([at+a,x+A,z,y,heading,pitch]);
 if(way==='port'){
  nodes.push(
   [264,0,-7,5.45,-half,-.062],
   [268,-.32,-26+4*m,6.35,-1.601,-.061],
   [272,-.8,-40,10,-1.612,-.121],
   [275,-1.2,-51,13.6,-1.61,-.225],
   [278,1,-60+6*m,6.81,-1.378,-.135],
   ...operators.map((_,i)=>[282+i*bayPitch,4.8+i*bayPitch,-68.4+5.83*m,2.28+.56*m,-1.551,.116-.078*m] as Key),
   [285+a,5+a,-68.45+5.95*m,2.28+.56*m,-half,.116-.078*m],
   [289+a,4+a,-58+5*m,5.3,-1.417,-.12],
   [293+a,0,-41,8,-.735,-.101],
   [297+a,4.25,-20,8.2,.29,-.035],
   [300+a,20+a,-6-10*m,8.84,.881,-.042]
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
 if(way==='arena'){
  plaza(324,0,14.8,2.33,half,.023);
  plaza(329,0,24.65,2.32,half,.026);
  plaza(334,0,30,2.35,half,.022);
  plaza(338,0,36.5-2*m,2.2,half,.01);
  plaza(340+b,0,36.3-2*m,2.22,half,.01);
  plaza(343+b,0,17,2.52,half,.026);
  plaza(345+b,2,6,12,1.625,-.165);
  plaza(349+b,8,18-9*m,53+14*m,1.787,-.885);
  plaza(352+b,.48,42-1.8*m,23,1.592,-.72);
  plaza(354+b,0,40.38-3.1*m,6.5,half,-.113);
  plaza(358+b,-1.1,40.38-3.1*m,6.3,1.532,-.119);
  plaza(364+b,5.5,45,38.3,2.013,-1.194);
  plaza(371+b,36+b,16,21,2.141,-.326);
  plaza(376+b,42+b,2,5,.34,.016);
 }else{
  plaza(329,5,3.65-6*m,2.35,1.153,.091);
  plaza(339,12,.31,2.21,.454,.092);
  plaza(352+b,23,0,2.02,.054,.101);
  plaza(365+b,34,0,1.99,.004,.109);
 }
 plaza(378+b,45+b,0,2.12,0,.115);
 plaza(384+b,51+b,0,1.79,0,.141);
 return nodes;
}
let prev=-1;
let paths:Record<Trip,Key[]>;
export function survey(p:{s:number,x:number,z:number,yaw:number,pitch:number,eye:number},w:number,h:number){
 const s=p.s;
 if(s<238.98 || s>=merge || (trip==='port' && (s>=304+morePort || (previous>260 && s<=260))) || (trip==='arena' && (s<287+morePort || (previous>320+morePort && s<=320+morePort))))trip='towers';
 previous=s;
 if(s<227||s>=252+extension)return p;
 const m=smooth((1.18-w/h)/.725);
 if(prev!==m){paths={port:itinerary(m,'port'),arena:itinerary(m,'arena'),towers:itinerary(m,'towers')};prev=m}
 (p as any).inGallery=trip==="arena"&&s>325+morePort&&s<343+morePort+moreStage;
 const [x,z,eye,yaw,pitch]=pose(paths[trip],s);
 const weight=smooth((s-227)/15)*(1-smooth((s-merge)/6));
 const dx=x+berth-s;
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
