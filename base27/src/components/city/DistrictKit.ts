import * as T from 'three';
import {drawSign} from './OfficeSigns';
import {drawScreen} from './StageScreen';

type Vec=[number,number,number];
type Piece={m:T.Matrix4,c:number};
type Batch={g:T.BufferGeometry,mat:T.Material,items:Piece[],radius?:number};
export class DistrictKit {
  root=new T.Group();
  cube=new T.BoxGeometry();
  drum=new T.CylinderGeometry(1,1,1,14);
  groups=new Map<string,Batch>();
  surfaces=new Map<string,T.Material>();
  private tmp=new T.Object3D();
  private flares:T.PointsMaterial[]=[];
  private lights=new Map<number,{p:number[],c:number[]}>();
  private poolGeometry=new T.PlaneGeometry(1,1);
  private panels=new Map<string,T.Texture>();
  private beams:T.MeshBasicMaterial[]=[];
  private cones=[{xyz:[] as number[],rgba:[] as number[]},{xyz:[] as number[],rgba:[] as number[]}];
  private style(tag:string){
    if(!this.surfaces.has(tag)){
      const m=tag==='warm'||tag==='light'?new T.MeshBasicMaterial({toneMapped:false}):
        new T.MeshStandardMaterial({
          roughness:tag==='glass'?.17:tag==='metal'?.42:tag==='wood'?.65:.86,
          metalness:tag==='glass'?.45:tag==='metal'?.39:.015,
          envMapIntensity:tag==='glass'?1.25:.55,
          emissive:tag==='glass'?0x101a21:0,
        });
      this.surfaces.set(tag,m);
    }
    return this.surfaces.get(tag)!;
  }
  private put(obj:T.Object3D,color:number,tag:string,drum=false){
    // Rubber and matte share the exact same roughness, tint and reflectance.
    if(tag==='rubber')tag='matte';
    const k=tag+(drum?"c":"b");
    let b=this.groups.get(k);
    if(!b){b={g:drum?this.drum:this.cube,mat:this.style(tag),items:[]};this.groups.set(k,b)}
    if(drum)b.radius=Math.max(b.radius??0,obj.scale.x);
    obj.updateMatrix();
    b.items.push({m:obj.matrix.clone(),c:color});
  }
  box(x:number,y:number,z:number,w:number,h:number,len:number,col:number,t='matte',yaw=0,rx=0,rz=0){
    let o=this.tmp;o.position.set(x,y,z);o.scale.set(w,h,len);o.rotation.set(rx,yaw,rz,"YXZ");
    this.put(o,col,t);
  }
  cyl(x:number,y:number,z:number,r:number,h:number,col:number,t='matte',rx=0,rz=0){
    const o=this.tmp;o.position.set(x,y,z);o.scale.set(r,h,r);o.rotation.set(rx,0,rz);
    this.put(o,col,t,true);
  }
  beam(a:Vec,b:Vec,size:number,color:number,t="metal"){
    const start=new T.Vector3(...a),v=new T.Vector3(...b).sub(start),o=this.tmp;
    o.scale.set(size,v.length(),size);o.position.copy(start).addScaledVector(v,.5);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    this.put(o,color,t);
  }
  texture(name:string) {
    if(this.panels.has(name))return this.panels.get(name)!;
    const [w,h]=name==='exscreen'?[1536,640]:name==='wave'?[512,1024]:name==='kayan'?[1024,256]:name==='livery'?[1024,460]:[256,256];
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const c=canvas.getContext("2d") as any;
    if(name==='wave'||name==='exscreen')drawScreen(c,w,h,name==='exscreen');
    else if(name==='falloff'){
      const g=c.createRadialGradient(128,128,0,128,128,128);
      ['#fff','#ffffffaa','#ffffff40','#ffffff12','#ffffff00'].forEach((x,i)=>g.addColorStop([0,.13,.34,.6,1][i],x));c.fillStyle=g;c.fillRect(0,0,256,256);
    } else drawSign(c,w,h,name);
    const texture=new T.CanvasTexture(canvas as any);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    if(name==="falloff")texture.name="district-falloff";
    texture.userData.panel=name;
    this.panels.set(name,texture);
    return texture;
  }
  panel(key:string,x:number,y:number,z:number,w:number,h:number,yaw=0,lit=true) {
    const params={map:this.texture(key),transparent:true,depthWrite:true,alphaTest:.15,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2};
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),lit?new T.MeshBasicMaterial({...params,toneMapped:false}):new T.MeshStandardMaterial(params));
    plane.position.set(x,y,z);plane.rotation.y=yaw;this.root.add(plane);
    return plane;
  }
  glow(x:number,y:number,z:number,size:number,color:number){
    const r=Math.max(.2,Math.round(size*3)/3);
    if(!this.lights.has(r))this.lights.set(r,{p:[],c:[]});
    const b=this.lights.get(r)!;
    b.p.push(x,y,z);
    b.c.push(...new T.Color(color).toArray());
  }
  cone(a:Vec,b:Vec,r1:number,r2:number,color:number,opacity:number) {
    const p=new T.Vector3(...a),delta=new T.Vector3(...b).sub(p);
    const geo=new T.CylinderGeometry(r2,r1,delta.length(),12,1,true);
    const pos=geo.getAttribute('position'),idx=geo.getIndex()!;
    const buf=this.cones[Math.max(a[1],b[1])>16?1:0];
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());
    p.addScaledVector(delta,.5);
    const v=new T.Vector3(),rgb=new T.Color(color);
    for(let i=0;i<idx.count;i++){
      v.fromBufferAttribute(pos,idx.getX(i)).applyQuaternion(q).add(p);
      buf.xyz.push(v.x,v.y,v.z);buf.rgba.push(rgb.r,rgb.g,rgb.b,opacity);
    }
    geo.dispose();
  }
  private assembleLights(){
    for(let i=0;i<this.cones.length;i++){
      const {xyz,rgba}=this.cones[i];
      if(!xyz.length)continue;
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      geom.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
      const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending});
      const m=new T.Mesh(geom,mat);m.name=i?'sky beams':'stage beams';m.layers.set(1);this.root.add(m);
      mat.userData.strength=1;this.beams.push(mat);
    }
    this.cones.length=0;
  }
  pool(x:number,y:number,z:number,w:number,h:number,color:number,opacity:number,illuminated=false) {
    const k=illuminated?"poolGlow":"poolDark"+opacity;
    if(!this.groups.has(k)){
      const mat=new T.MeshBasicMaterial({map:this.texture('falloff'),transparent:true,blending:illuminated?T.AdditiveBlending:T.NormalBlending,opacity:illuminated?1:opacity,depthWrite:false});
      this.groups.set(k,{g:this.poolGeometry,mat,items:[]});
      if(illuminated){mat.userData.strength=1;this.beams.push(mat)}
    }
    const o=this.tmp;o.position.set(x,y,z);o.rotation.set(-Math.PI/2,0,0);o.scale.set(w,h,1);o.updateMatrix();
    const c=illuminated?new T.Color(color).multiplyScalar(opacity).getHex():color;
    this.groups.get(k)!.items.push({m:o.matrix.clone(),c});
  }
  finish(){
    this.assembleLights();
    // A single additive point cloud per kit. Size stays in world units,
    // with Three still supplying the perspective and display-density factors.
    if(this.lights.size){
      const radii:number[]=[],positions:number[]=[],tints:number[]=[];
      for(const [size,{p,c}] of this.lights){
        positions.push(...p);tints.push(...c);
        for(let i=0;i<p.length;i+=3)radii.push(size);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
      geo.setAttribute('glowSize',new T.Float32BufferAttribute(radii,1));
      const mat=new T.PointsMaterial({size:1.47,map:this.texture('falloff'),vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});
      this.installFlares(mat);
      const flares=new T.Points(geo,mat);
      flares.layers.set(1);this.root.add(flares);
    }
    this.lights.clear();
    const color=new T.Color();
    // Select the profile once for the whole batch. No distance LOD switches.
    let narrow:T.CylinderGeometry|undefined;
    for(const {g,mat,items,radius} of this.groups.values()){
      const shape=radius && radius<.22 ? (narrow??=new T.CylinderGeometry(1,1,1,8)):g;
      const m=new T.InstancedMesh(shape,mat,items.length);
      items.forEach(({c,m:mx},i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,color.setHex(c))});
      m.receiveShadow=m.castShadow=!(mat instanceof T.MeshBasicMaterial);
      if(mat.transparent)m.layers.set(1);
      m.computeBoundingSphere();this.root.add(m);
    }
    this.groups.clear();
    return this.root;
  }
  installFlares(mat:T.PointsMaterial){
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='attribute float glowSize;\n'+shader.vertexShader.replace(
          /gl_PointSize\s*=\s*size\s*;/,'gl_PointSize = size * glowSize;'
        );
      };
      this.flares.push(mat);
  }
  installBeam(mat:T.MeshBasicMaterial){this.beams.push(mat)}
  light(night:boolean){
    const warm=this.surfaces.get('warm') as T.MeshBasicMaterial;
    if(warm)warm.color.setScalar(night?1.45:.7);
    for(const m of this.flares)m.opacity=night?.75:.13;
    for(const m of this.beams)m.opacity=m.userData.strength*(night?1:.045);
  }
}
