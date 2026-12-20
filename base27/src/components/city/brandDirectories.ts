import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Zone } from "./road3";
import { textureLoader } from "./textureLoader";
import directory from "./directoryMarks.json";

export type DirectoryBrand = { slug: string; zone: Zone; panel: "light" | "dark" };

// Architectural cut lettering uses one neutral substrate and one baked alpha
// atlas. The project artwork and full-colour storefronts are left untouched.
export function createBrandDirectories(
  manager: T.LoadingManager,
  brands: DirectoryBrand[],
  wake: () => void,
) {
  const bronze = new T.MeshStandardMaterial({ color: 0x8e7956, metalness: .65, roughness: .33 });
  const backing = new T.MeshStandardMaterial({ color: 0x202b2e, roughness: .52, metalness: .31 });
  const light = new T.MeshBasicMaterial({ color: 0xffd9a2, toneMapped: false });
  const loader = textureLoader(manager);
  // All three metal passes sample coverage only. Share the original WebP
  // with the directory UI but upload just its lossless 8-bit alpha plane.
  const marks = new T.DataTexture(new Uint8Array(1),1,1,T.RedFormat);
  marks.generateMipmaps=true;
  marks.magFilter=T.LinearFilter;
  marks.minFilter=T.LinearMipmapLinearFilter;
  loader.load(directory.url,raw=>{
    const image=raw.image as HTMLImageElement | ImageBitmap;
    const {width,height}=image;
    const sheet=typeof OffscreenCanvas!=="undefined"
      ?new OffscreenCanvas(width,height):document.createElement("canvas");
    sheet.width=width;sheet.height=height;
    const ctx=sheet.getContext("2d",{willReadFrequently:true}) as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
    // createImageBitmap already flipped the source. The HTML fallback did not.
    if(typeof ImageBitmap==="undefined"||!(image instanceof ImageBitmap)){
      ctx.translate(0,height);ctx.scale(1,-1);
    }
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,width,height).data;
    const data=new Uint8Array(width*height);
    for(let i=0;i<data.length;i++)data[i]=pixels[i*4+3];
    marks.image={width,height,data};
    marks.needsUpdate=true;
    sheet.width=sheet.height=1;
    raw.dispose();
    wake();
  });
  marks.anisotropy = 8;
  const cube = new T.BoxGeometry(1, 1, 1);
  const mats = new Map<T.Texture, ReturnType<typeof letteringMaterials>>();

  function letteringMaterials(map: T.Texture) {
    const channel = map===marks?"r":"a";
    const gold = new T.MeshStandardMaterial({ color: 0xdcc097, metalness: .74, roughness: .28,
      map, alphaTest: .025, transparent: true, depthWrite: false, emissive: 0x5f4329, emissiveIntensity: .36, envMapIntensity: 1.75 });
    gold.userData.weatherProtected = true;
    gold.customProgramCacheKey = () => "directory-brushed-brass-"+channel;
    gold.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <map_fragment>", `float coverage=texture2D(map,vMapUv,-.22).${channel};diffuseColor.a*=clamp(coverage*1.24,0.,1.);`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          vec2 edge=vec2(dFdx(coverage),dFdy(coverage));
          normal=normalize(normal-vec3(edge*.65,0.));`)
        .replace("#include <opaque_fragment>", `
          float grazing=abs(dot(normalize(vViewPosition),normal));
          vec3 base=diffuseColor.rgb*(.45+.18*grazing);
          outgoingLight=base+min(outgoingLight*.72,diffuseColor.rgb*.6)+vec3(.04,.025,.009);
          #include <opaque_fragment>`);
    };
    const rim = new T.MeshStandardMaterial({map,color:0x876441,metalness:.72,roughness:.4,alphaTest:.42});
    rim.userData.weatherProtected=true;
    rim.customProgramCacheKey=()=>"directory-rim-"+channel;
    rim.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`diffuseColor.a*=texture2D(map,vMapUv).${channel};`)};
    const shadow=new T.MeshBasicMaterial({map,color:0x0a0d0c,transparent:true,depthWrite:false,opacity:.62});
    shadow.customProgramCacheKey=()=>"directory-shadow-"+channel;
    shadow.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`diffuseColor.a*=texture2D(map,vMapUv,.7).${channel};`)};
    return {gold,rim,shadow};
  }
  function materialFor(map:T.Texture) {
    let result=mats.get(map);
    if(!result){result=letteringMaterials(map);mats.set(map,result);}
    return result;
  }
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
    box(root,backing,0,0,.046,width-.055,height-.055,.025);
    // Small recessed linear illumination across the shared backing.
    box(root,light,0,height/2-.046,.069,width-.11,.012,.008);
    const cols = Math.min(projects.length, zone === "al-balad" ? 5 : width/height > 2.7 ? 4 : 2);
    const rows = Math.ceil(projects.length / cols);
    const cellW = (width-.14)/cols, cellH=(height-.14)/rows;
    const batch=new Map<T.Material,T.BufferGeometry[]>();
    projects.forEach((brand,i) => {
      const row=Math.floor(i/cols),length=Math.min(cols,projects.length-row*cols);
      const px=(i%cols-(length-1)/2)*cellW, py=height/2-.07-(row+.5)*cellH;
      const stock=directory.marks[brand.slug as keyof typeof directory.marks];
      const geometry=new T.PlaneGeometry(1,1);
      const map=stock?marks:loader.load("/district/marks/"+brand.slug+".webp",texture=>{
        const image=texture.image as ImageBitmap|HTMLImageElement;
        fit(image.width/image.height,1,1);wake();
      });
      const materials=materialFor(map);
      const assembly=new T.Group();assembly.name="directory-mark:"+brand.slug;
      assembly.position.set(px,py,.087);
      const contact=new T.Mesh(geometry,materials.shadow);
      contact.position.set(.012,-.015,-.016);contact.renderOrder=2;
      assembly.add(contact);
      // Raised brass faces, a dark cut edge and contact shading give the
      // lettering real stand-off depth while preserving fine counters.
      for(const z of [0,.014]){
        const edge=new T.Mesh(geometry,materials.rim);edge.position.z=z;
        assembly.add(edge);
      }
      const logo=new T.Mesh(geometry,materials.gold);logo.position.z=.024;logo.renderOrder=4;
      assembly.add(logo);
      function fit(ratio:number,u:number,v:number){
        const w=Math.min(cellW*.88,cellH*.82*ratio);
        assembly.scale.set(w*u,w/ratio*v,1);
        assembly.updateMatrixWorld(true);
      }
      if(stock){
        const r=stock.rect,uv=geometry.getAttribute("uv");
        for(let j=0;j<uv.count;j++)uv.setXY(j,r[0]+uv.getX(j)*r[2],r[1]+uv.getY(j)*r[3]);
        fit(stock.ratio,stock.uScale,stock.vScale);
      }else fit(1,1,1);
      root.add(assembly);
      if(stock){
        // Merge the mounted letter faces, edges and shadows on each common
        // backplate. Runtime directory layout remains data-driven and each
        // complete sign costs only a few draws, even with many brands.
        assembly.updateMatrix();
        for(const child of assembly.children){
          const mesh=child as T.Mesh<T.BufferGeometry,T.Material>;
          mesh.updateMatrix();
          // The local depth includes the per-layer offset before scaling.
          const matrix=new T.Matrix4().multiplyMatrices(assembly.matrix,mesh.matrix);
          const baked=mesh.geometry.clone().applyMatrix4(matrix);
          let list=batch.get(mesh.material);if(!list){list=[];batch.set(mesh.material,list);}
          list.push(baked);
        }
        assembly.clear();geometry.dispose();
      }
    });
    for(const [material,parts] of batch){
      const geometry=mergeGeometries(parts);
      parts.forEach(part=>part.dispose());
      if(!geometry)throw Error("Invalid directory geometry: "+zone);
      const mesh=new T.Mesh(geometry,material);
      if(material.transparent)mesh.renderOrder=material instanceof T.MeshBasicMaterial?2:4;
      root.add(mesh);
    }
    return root;
  }

  function addStreetDirectories(street:T.Group) {
    const entrance=street.getObjectByName("Al Balad entrance");
    if(entrance)mount(entrance,"al-balad",0,6.73,1.04,7.65,1.27);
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
