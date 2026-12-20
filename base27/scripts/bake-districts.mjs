import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

// Compile the exact Three buffers. No quantization, matrix decomposition or
// baked text. Canvas maps remain live and are recreated by their original keys.
export async function compileKits(load){
 const old=globalThis.OffscreenCanvas,path=globalThis.Path2D;globalThis.Path2D=class{};
 globalThis.OffscreenCanvas=class {
   constructor(w,h){this.width=w;this.height=h}
   getContext(){return new Proxy({}, {get:(_,key)=>key==='measureText'?()=>({width:400}):
     key==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):
     ()=>({addColorStop(){}})})}
 };
 try {
   const {kits}=await load('districtGeometry');
   const paths={};
   for(const [key,d] of Object.entries(kits())){
     const parts=[], geometries=[], materials=[], meshes=[], seen=new Map();
     let size=0;
     const attr=a=>{
       if(!a)return;
       if(a.isInterleavedBufferAttribute || !['Float32Array','Uint16Array','Uint32Array'].includes(a.array.constructor.name))throw Error('Unknown format');
       const ref=[size,a.array.length,a.itemSize,a.array.constructor.name,a.normalized];
       const buf=Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength);
       const pad=(4-buf.length%4)%4;
       size+=buf.length+pad;parts.push(buf,Buffer.alloc(pad));
       return ref;
     };
     for(const obj of d.finish().children){
       if(obj.children.length || !obj.geometry || Array.isArray(obj.material))throw Error('Nested mesh in '+key);
       const {geometry:g,material:m}=obj;
       if(!seen.has(g)){
         seen.set(g,geometries.length);
         geometries.push({index:attr(g.index),attributes:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,attr(v)]))});
       }
       if(!seen.has(m)){
         seen.set(m,materials.length);
         const map=m.map, panel=map?.userData.panel;
         if(map && !panel)throw Error('Unregistered panel '+key);
         m.map=null;
         const data=m.toJSON();m.map=map;
         delete data.uuid;delete data.metadata;
         materials.push({data,panel,warm:d.surfaces.get('warm')===m,linear:m.color.toArray(),emission:m.emissive?.toArray()});
       }
       obj.updateMatrix();
       if(!obj.boundingBox)obj.computeBoundingBox?.();
       if(!obj.boundingSphere)obj.computeBoundingSphere?.();
       const box=obj.boundingBox,sphere=obj.boundingSphere;
       meshes.push({g:seen.get(g),m:seen.get(m),matrix:obj.matrix.toArray(),points:obj.isPoints,
         name:obj.name,layers:obj.layers.mask,order:obj.renderOrder,cast:obj.castShadow,receive:obj.receiveShadow,
         instances:attr(obj.instanceMatrix),colors:attr(obj.instanceColor),box:box&&[...box.min,...box.max],
         sphere:sphere&&[...sphere.center,sphere.radius]});
     }
     const header=Buffer.from(JSON.stringify({meshes,geometries,materials}));
     const prefix=Buffer.alloc(4);prefix.writeUInt32LE(header.length);
     const payload=gzipSync(Buffer.concat([prefix,header,Buffer.alloc((4-header.length%4)%4),...parts]),{level:9});
     const url='/walk/baked/'+key+'-'+createHash('sha256').update(payload).digest('hex').slice(0,16)+'.bin';
     writeFileSync('public'+url,payload);
     paths[key]=url;
     console.log('Baked',key,meshes.length,size,payload.length);
   }
   writeFileSync('src/components/city/districtPages.json',JSON.stringify(paths,null,2)+'\n');
 } finally {globalThis.OffscreenCanvas=old;globalThis.Path2D=path}
}
