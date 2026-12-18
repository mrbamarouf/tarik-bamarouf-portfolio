// The plaza and villa are their own residency. The city hand-off ends at its
// unchanged first camera, with both paths occupying the same world coordinates.
export const HOUSE_X = -37;
export const CLASSIC_X = -61;
export const HOUSE_Z = 8;
export type Destination = "house" | "city" | "classic";
export const ROOM_STOPS = { about: 55, services: 72, process: 89, contact: 106 } as const;
export type HouseRoom = keyof typeof ROOM_STOPS;
export type HousePose = {x:number;z:number;eye:number;yaw:number;pitch:number;focal:number;s:number};
export const HOUSE_END = 106;
export const houseRooms = Object.keys(ROOM_STOPS) as HouseRoom[];
export const roomLabels: Record<HouseRoom, [string,string]> = {
  about:["عني","About me"], services:["خدماتي","Services"],
  process:["كيف أعمل","My process"], contact:["تواصل","Contact"],
};
export function houseRoom(page:string): HouseRoom | undefined {
  return page === "/about" ? "about" : page === "/about#services" ? "services" :
    page === "/about#process" ? "process" : page === "/contact" ? "contact" : undefined;
}
export const clamp = (v:number, min=0, max=1) => Math.max(min,Math.min(max,v));
export const smooth = (v:number) => { const t=clamp(v);return t*t*(3-2*t); };
type Node = [number,number,number,number,number,number];
// Native scroll drives this continuous surveyed rail. The entrance rises along
// the original left stair, crosses the actual doorway and turns into each room.
const house: Node[] = [
  [0,-22,60,3.8,0,.045], [9,-39.8,51,2.65,0,.07], [20,-39.2,34,1.79,.025,.11],
  [28,-39.2,25,1.79,0,.10], [36,-39.2,18.5,3.02,0,.05],
  [44,-39.2,12,3.02,.19,.25], [48,-37,11.2,3.02,-.12,.27],
  [52,-37,10.1,3.02,-Math.PI/2,.01], [55,-42.6,10.1,3.02,-Math.PI/2,.01], [59,-37,10.1,3.02,-Math.PI/2,.02], [62,-37,8,3.02,0,.05],
  [68,-37,5.5,3.02,Math.PI/2,.04], [72,-31.4,5.5,3.02,Math.PI/2,.04], [76,-37,5.5,3.02,Math.PI/2,.04], [80,-37,2,3.02,0,.06],
  [85,-37,.7,3.02,-Math.PI/2,.035], [89,-42.6,.7,3.02,-Math.PI/2,.035], [93,-37,.7,3.02,-Math.PI/2,.035], [96,-37,-1,3.02,0,.04],
  [102,-37,-4,3.02,Math.PI/2,.035], [106,-31.4,-4,3.02,Math.PI/2,.035],
];
function sample(nodes:Node[], s:number): Node {
  let i=0;while(i<nodes.length-2&&s>nodes[i+1][0])i++;
  const a=nodes[i-1]??nodes[i],b=nodes[i],c=nodes[i+1],d=nodes[i+2]??c;
  const len=c[0]-b[0],t=clamp((s-b[0])/len), f=smooth(t);
  const slope=(u:number,v:number)=>u*v<=0?0:2*u*v/(u+v);
  return [s,...[1,2,3,4,5].map(j=>{
    const sec=(c[j]-b[j])/len;
    const lo=slope((b[j]-a[j])/(b[0]-a[0]||1),sec),hi=slope(sec,(d[j]-c[j])/(d[0]-c[0]||1));
    return b[j]+(c[j]-b[j])*f+len*t*(1-t)*((1-t)*lo-t*hi);
  })] as Node;
}
export function houseCamera(s:number,w:number,h:number,destination:Destination="house"):HousePose {
  const portrait=w<h;
  const fov=portrait?74:h<505?60:56;
  // Portrait composition has its own physical camera setback; the lens stays
  // constant throughout the entire route, including the city hand-off.
  const firstZ=portrait?Math.max(102, 11+48*h/w):Math.max(56, 10+72*h/w);
  const initial:Node=[0,HOUSE_X+(portrait?4:5),firstZ,portrait?5.2:4.6,0,portrait?-.035:-.042];
  const nodes:Node[]=destination==="city"?[initial,[7,-27,48,2.55,.52,.055],[14,-7,37,2.0,.30,.085],[20,0,31,1.79,0,.095]]:destination==="classic"?[initial,[8,-51,44,2.5,-.65,.035],[15,-61,28,1.9,-.10,.06],[20,-61,13.7,1.95,0,.055]]:[initial,...house.slice(1)];
  const [dist,x,z,eye,yaw,pitch]=sample(nodes,s);
  return {s:dist,x,z,eye,yaw,pitch,focal:h*.5/Math.tan(fov*Math.PI/360)};
}
export function nearestRoom(s:number):HouseRoom|undefined {
  return houseRooms.find(room=>Math.abs(s-ROOM_STOPS[room])<3.5);
}
