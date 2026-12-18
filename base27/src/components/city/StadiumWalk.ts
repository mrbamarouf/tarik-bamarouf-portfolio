import type { DistrictKit } from "./DistrictKit";

// Coordinates in the stadium's own architectural frame. The same profile
// drives both the masonry and the camera, keeping the visitor above the walk.
export const STADIUM_ORIGIN = 39.35;
export const exitProfile = [
  [0, -.9, 2.34], [-2.4, -.9, 2.34], [-7, -.9, 4.18],
  [-12, -.9, 6.18], [-17, -.9, 8.18], [-22, -.9, 10.18],
  [-27, -.9, 12.05], [-31.8, -.9, 12.05], [-35, -.9, 12.05],
  [-35, 3.5, 12.05], [-35, 8.5, 9.95], [-35, 13.5, 7.85],
  [-35, 18.5, 5.75], [-35, 23.5, 3.65], [-35, 28.5, 1.55],
  [-35, 32, .18], [-39, 35.5, .18], [-45, 38.5, .18],
] as const;
export function buildStadiumWalk(d: DistrictKit) {
  const stone = 0x66586b, edge = 0xa897ad, brass = 0xbba184;
  const width = 4.85;
  // Flush threshold from the entrance canopy into the central aisle.
  d.box(0,.1,13.73,width,.2,1.0,stone);
  for(let j=0;j<26;j++){
    const z=13.2-j*.52,y=.20+j*.082;
    d.box(0,y*.5,z,width,y,.52,stone);
    d.box(0,y+.003,z+.22,width-.12,.006,.045,edge,'metal');
    for(const side of [-1,1])if(j%3===0){
      d.box(side*2.42,y+.37,z,.085,.74,.085,edge,'metal');
      d.beam([side*2.42,y+.72,z],[side*2.42,y+.966,z-1.56],.065,edge,'metal');
    }
  }
  d.box(0,1.15,-.9,width,2.3,4.55,stone);
  d.box(0,2.31,-.9,width-.12,.04,4.47,0x8e8195);
  // A continuous raised exit aisle is physically supported at each landing.
  // Treads share their adjoining edges; there are no overlapping curb ends.
  for(let i=1;i<exitProfile.length;i++) {
    const [ax,az,ay]=exitProfile[i-1], [bx,bz,by]=exitProfile[i];
    const length=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/length,uz=(bz-az)/length;
    const angle=Math.atan2(ux,uz),steps=Math.max(1,Math.ceil(length/.42));
    for(let j=0;j<steps;j++){
      const t=(j+.5)/steps,x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=ay+(by-ay)*t;
      // A shallow continuous stair slab and solid risers, never a thin floor floating above the street.
      const thickness=Math.min(.45,y+.015);
      d.box(x,y-thickness*.5,z,width,thickness,length/steps+.015,stone,'matte',angle);
      const lineY=y+.004;
      if(Math.abs(by-ay)>.01)d.box(x,lineY,z,width-.08,.008,.032,edge,'metal',angle);
    }
    for(const side of [-1,1]){
      const dx=uz*side*width*.5,dz=-ux*side*width*.5;
      const a:[number,number,number]=[ax+dx,ay+.91,az+dz],b:[number,number,number]=[bx+dx,by+.91,bz+dz];
      // The first transition opens onto the viewing platform and is not fenced across the aisle.
      d.beam(a,b,.07,brass,'metal');
      const n=Math.max(1,Math.ceil(length/1.7));
      for(let j=0;j<=n;j++){
        const t=j/n,y=ay+(by-ay)*t;
        d.box(ax+(bx-ax)*t+dx,y+.43,az+(bz-az)*t+dz,.09,.86,.09,brass,'metal');
      }
    }
    if(i>1&&Math.max(ay,by)>1.2){
      for(const t of [.3,.8]){const x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=ay+(by-ay)*t;
        if(y>1)d.box(x,(y-.35)*.5,z,.48,y-.35,.48,0x4c4356,'metal');
      }
    }
  }
  // The upper opening has structural jambs and a lintel, matching the original bronze shell.
  for(const z of [-3.85,2.05])d.box(-29.5,13.52,z,.32,3.14,.32,brass,'metal');
  d.box(-29.5,15.22,-.9,.34,.24,6.25,brass,'metal');
  d.box(-29.55,15.05,-.9,.10,.045,6.05,0xffd9a0,'warm');
  // A square landing at the exterior turn joins the two stair flights.
  d.box(-35,11.83,-.9,width,.44,width,stone);
}
