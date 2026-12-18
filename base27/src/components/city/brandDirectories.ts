import * as T from "three";
import { point, type Zone } from "./road3";
import { bearing } from "./lens3";
import { textureLoader } from "./textureLoader";
import plans from "./streetMaps.json";

export type DirectoryBrand = { slug: string; zone: Zone; panel: "light" | "dark" };

// Use the same approved baked marks already resident for the storefronts.
// Individual marks are only fetched for future addresses missing from the atlas.
export function createBrandDirectories(
  brands: DirectoryBrand[],
  marks: T.Texture,
  manager: T.LoadingManager,
  wake: () => void,
) {
  const bronze = new T.MeshStandardMaterial({ color: 0x9c7c53, metalness: .58, roughness: .38 });
  const backing = new T.MeshStandardMaterial({ color: 0x17232b, roughness: .64 });
  const light = new T.MeshBasicMaterial({ color: 0xffd9a2, toneMapped: false });
  const ivory = new T.MeshBasicMaterial({ color: 0xece3cf, toneMapped: false });
  const dark = new T.MeshBasicMaterial({ color: 0x20272c, toneMapped: false });
  const atlas = new T.MeshBasicMaterial({
    map: marks, alphaTest: .12, transparent:true, depthWrite:false, toneMapped: false,
  });
  atlas.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `#include <map_fragment>
      diffuseColor.rgb=sRGBTransferEOTF(vec4(clamp(diffuseColor.rgb/max(diffuseColor.a,.001),0.,1.),1.)).rgb;`,
    );
  };
  atlas.customProgramCacheKey = () => "directory-original-mark";
  const cube = new T.BoxGeometry(1, 1, 1);
  const loader = textureLoader(manager);
  const fallback = new Map<string, T.Material>();

  function box(root: T.Group, mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(cube,mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    root.add(mesh);
  }

  function mount(parent: T.Object3D, zone: Zone, x: number, y: number, z: number, width: number, height: number, yaw = 0) {
    const projects = brands.filter(b => b.zone === zone);
    if (!projects.length) return;
    const root = new T.Group();
    root.name = "brand-directory:" + zone;
    root.position.set(x,y,z);
    root.rotation.y = yaw;
    parent.add(root);
    box(root,bronze,0,0,0,width,height,.085);
    box(root,backing,0,0,.046,width-.07,height-.07,.025);
    box(root,light,0,height/2-.045,.063,width-.12,.013,.006);
    const cols = Math.min(projects.length, width/height > 2.7 ? 4 : 2);
    const rows = Math.ceil(projects.length / cols);
    const cellW = (width-.16)/cols, cellH=(height-.16)/rows;
    projects.forEach((brand,i) => {
      const row=Math.floor(i/cols);
      const length=Math.min(cols,projects.length-row*cols);
      const px=(i%cols-(length-1)/2)*cellW, py=height/2-.08-(row+.5)*cellH;
      box(root,brand.panel==="light"&&brand.slug!=="kayan-tuwaiq"?ivory:dark,px,py,.071,cellW-.048,cellH-.048,.018);
      const known=plans.bays[brand.slug as keyof typeof plans.bays];
      const geometry=new T.PlaneGeometry(1,1);
      const logo=new T.Mesh(geometry,atlas);
      const fit=(ratio:number)=>{
        const w=Math.min(cellW*.84,cellH*.78*ratio);
        logo.scale.set(w,w/ratio,1);
      };
      if(known){
        const r=known.rect,uv=geometry.getAttribute("uv");
        for(let j=0;j<uv.count;j++)uv.setXY(j,r[0]+uv.getX(j)*r[2],r[1]+uv.getY(j)*r[3]);
        fit(r[2]/r[3]);
      } else {
        const map=loader.load("/district/marks/"+brand.slug+".webp",texture=>{
          const image=texture.image as ImageBitmap|HTMLImageElement;
          fit(image.width/image.height);wake();
        });
        map.colorSpace=T.SRGBColorSpace;
        if(!fallback.has(brand.slug))fallback.set(brand.slug,new T.MeshBasicMaterial({map,alphaTest:.35,toneMapped:false}));
        logo.material=fallback.get(brand.slug)! as T.MeshBasicMaterial;
        fit(1);
      }
      logo.name="directory-mark:"+brand.slug;
      logo.position.set(px,py,.084);
      root.add(logo);
    });
    return root;
  }

  function addStreetDirectories(street:T.Group) {
    // A compact suspended plaque at the entrance to the old quarter.
    // Its supports are on the two forecourts, never in the central walk.
    const start=point(20),yaw=bearing(20);
    const monument=new T.Group();
    monument.position.set(start.x,0,start.z);
    monument.rotation.y=-yaw;
    street.add(monument);
    for(const side of [-1,1]){
      box(monument,bronze,side*5.15,.18,0,.42,.36,.42);
      box(monument,backing,side*5.15,2.5,0,.13,4.95,.13);
      box(monument,bronze,side*5.15,4.97,0,.23,.13,.23);
    }
    box(monument,bronze,0,4.94,0,10.5,.075,.08);
    mount(monument,"al-balad",0,4.35,.055,4.55,1.11);
    const heritage=street.getObjectByName("Al Balad / Waterfront");
    if(heritage) {
      const a=mount(heritage,"waterfront",0,6.75,1.22,5.2,1.05);
      if(a) a.position.y=7.08;
    }
    const placements: [string,Zone,number,number,number,number,number][] = [
      ["Business District","towers",0,5.05,.29,7.7,1.96],
      ["Industrial gateway","industrial",0,5.55,1.02,5.0,1.15],
      ["Aviation gateway","aviation",0,5.04,2.49,2.35,1.28],
      ["Legal gateway","legal",0,5.32,2.03,4.5,1.23],
    ];
    for(const [name,zone,x,y,z,w,h] of placements){
      const gate=street.getObjectByName(name);
      if(gate)mount(gate,zone,x,y,z,w,h);
    }
  }

  return { mount, addStreetDirectories };
}
