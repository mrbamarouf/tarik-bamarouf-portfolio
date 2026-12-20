import * as T from 'three';
import {gunzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {retryAsset} from './startupAssets';
import {deckMap,markerMap,palmMap} from './bayTextures';
import type {DistrictKit} from './DistrictKit';
import urls from './districtPages.json';

type Ref=[number,number,number,'Float32Array'|'Uint16Array'|'Uint32Array',boolean];
type Page={
  bytes:Uint8Array;offset:number;
  geometries:{index?:Ref;attributes:Record<string,Ref>}[];
  materials:{data:Parameters<T.MaterialLoader["parse"]>[0];panel?:string;warm:boolean;linear:number[];emission?:number[]}[];
  meshes:{g:number;m:number;matrix:number[];instances?:Ref;colors?:Ref;name:string;points?:boolean;
    cast:boolean;receive:boolean;layers:number;order:number;box?:number[];sphere?:number[]}[];
};
export type DistrictPages=Record<string,Page>;
export const pageGroups={pier:['pier'],offices:Object.keys(urls).filter(k=>k==='truck'||k.startsWith('office')),gardens:['gardens'],arena:['arena']};
export function loadPage(key:string,signal:AbortSignal){
  return retryAsset(urls[key as keyof typeof urls],async res=>{
    const input=new Uint8Array(await res.arrayBuffer());
    const bytes=typeof DecompressionStream==='function'
      ? new Uint8Array(await new Response(new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
      : gunzipSync(input);
    const n=new DataView(bytes.buffer,bytes.byteOffset).getUint32(0,true);
    return {...JSON.parse(new TextDecoder().decode(bytes.subarray(4,4+n))),bytes,offset:bytes.byteOffset+4+((n+3)&~3)} as Page;
  },signal);
}
export function* hydrate(kit:DistrictKit,page:Page){
  const attribute=([start,count,width,type,normalized]:Ref,instanced=false)=>{
    const storage=new ({Float32Array,Uint16Array,Uint32Array})[type](page.bytes.buffer as ArrayBuffer,page.offset+start,count);
    return instanced?new T.InstancedBufferAttribute(storage,width,normalized):new T.BufferAttribute(storage,width,normalized);
  };
  const geometries:T.BufferGeometry[]=[], materials:T.Material[]=[], loader=new T.MaterialLoader();
  const maps=new Map<string,T.Texture>();
  for(const {index,attributes} of page.geometries){
    const geometry=new T.BufferGeometry();
    if(index)geometry.setIndex(attribute(index));
    for(const [key,ref] of Object.entries(attributes))geometry.setAttribute(key,attribute(ref));
    geometries.push(geometry);
    yield;
  }
  for(const {data,panel,warm,linear,emission} of page.materials){
    const mat=loader.parse(data) as T.MeshStandardMaterial;
    mat.color.fromArray(linear);
    if(emission)mat.emissive.fromArray(emission);
    if(panel){
      if(!maps.has(panel))maps.set(panel,panel==='@deck'?deckMap():panel==='@palm'?palmMap():panel==='@marker'?markerMap():kit.texture(panel));
      mat.map=maps.get(panel)!;
    }
    if(warm)kit.surfaces.set('warm',mat);
    if(mat.userData.strength)kit.installBeam(mat as unknown as T.MeshBasicMaterial);
    materials.push(mat);
    yield;
  }
  for(const item of page.meshes){
    const geo=geometries[item.g], mat=materials[item.m];
    let node:T.Mesh|T.Points;
    if(item.instances){
      const mesh=new T.InstancedMesh(geo,mat,0);
      mesh.instanceMatrix=attribute(item.instances,true) as T.InstancedBufferAttribute;
      mesh.count=mesh.instanceMatrix.count;
      if(item.colors)mesh.instanceColor=attribute(item.colors,true) as T.InstancedBufferAttribute;
      if(item.box)mesh.boundingBox=new T.Box3(new T.Vector3().fromArray(item.box),new T.Vector3().fromArray(item.box,3));
      if(item.sphere)mesh.boundingSphere=new T.Sphere(new T.Vector3().fromArray(item.sphere),item.sphere[3]);
      node=mesh;
    }else if(item.points){
      if(geo.hasAttribute('glowSize'))kit.installFlares(mat as T.PointsMaterial);
      node=new T.Points(geo,mat);
    }else node=new T.Mesh(geo,mat);
    node.name=item.name;node.renderOrder=item.order;node.layers.mask=item.layers;
    node.castShadow=item.cast;node.receiveShadow=item.receive;
    node.matrix.fromArray(item.matrix).decompose(node.position,node.quaternion,node.scale);
    kit.root.add(node);
    yield;
  }
}
