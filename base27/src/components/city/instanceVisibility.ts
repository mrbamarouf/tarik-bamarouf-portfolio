import * as T from "three";
// Three clears updateRanges only when the upload happens. A culled batch
// may miss a draw, so union with every outstanding change in scalar units.
export function invalidateSpan(attr: T.BufferAttribute, first: number, end: number) {
  let start = first * attr.itemSize, stop = end * attr.itemSize;
  for (const range of attr.updateRanges) {
    start = Math.min(start, range.start);
    stop = Math.max(stop, range.start + range.count);
  }
  attr.clearUpdateRanges();
  attr.addUpdateRange(start, stop - start);
  attr.needsUpdate = true;
}
type Batch = {
  mesh: T.InstancedMesh;
  n: number;
  b: Float32Array;
  matrix: Float32Array;
  colors?: Float32Array;
  previous: Uint32Array;
};
// Three frustum-tests each instanced batch as one object. Here a single
// opaque batch can span the entire plaza. Retain exact geometry and order,
// submitting only the instances whose padded bounds intersect this view.
export function instanceVisibility(scene: T.Scene, camera: T.Camera) {
  const groups: Batch[] = [],
    projection = camera.projectionMatrix.clone(),
    local = projection.clone();
  const planes = new Float64Array(24);
  const shadowProjection=new T.Matrix4(),lightSpace=new T.Matrix4();
  const shadowBox=new T.Box3(),lightVolume=new T.Frustum();
  function index(root:T.Object3D){root.traverse((object) => {
    const mesh = object as T.InstancedMesh<T.BufferGeometry, T.Material>;
    if (
      !mesh.isInstancedMesh ||
      !mesh.frustumCulled ||
      mesh.count < 12 ||
      mesh.material.transparent ||
      Array.isArray(mesh.material) ||
      mesh.morphTexture ||
      "isInterleavedBufferAttribute" in mesh.instanceMatrix ||
      "isInstancedBufferGeometry" in mesh.geometry ||
      !mesh.matrixWorld ||
      mesh.geometry.attributes.skinIndex ||
      Object.values(mesh.geometry.attributes).some((a) => "isInstancedBufferAttribute" in a)
    )
      return;
    const geometry = mesh.geometry;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box || box.isEmpty()) return;
    const n = mesh.count,
      matrix = new Float32Array(mesh.instanceMatrix.array),
      colors = mesh.instanceColor ? new Float32Array(mesh.instanceColor.array) : undefined;
    const b = new Float32Array(n * 6),
      x = (box.min.x + box.max.x) * 0.5,
      y = (box.min.y + box.max.y) * 0.5,
      z = (box.min.z + box.max.z) * 0.5;
    const w = box.max.x - x,
      h = box.max.y - y,
      d = box.max.z - z;
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < 3; k++) {
        const i = j * 16 + k,
          a = matrix[i],
          c = matrix[i + 4],
          e = matrix[i + 8];
        b[j * 6 + k] = matrix[i + 12] + a * x + c * y + e * z;
        b[j * 6 + k + 3] = Math.abs(a) * w + Math.abs(c) * h + Math.abs(e) * d + 0.03;
      }
    }
    // Never let a cropped draw determine this batch's world bounds.
    if (!mesh.boundingSphere) mesh.computeBoundingSphere();
    if (!mesh.boundingBox) mesh.computeBoundingBox();
    groups.push({
      mesh,
      n,
      b,
      matrix,
      colors,
      previous: Uint32Array.from({ length: n }, (_, i) => i),
    });
  });
  }
  index(scene);
  function restore(g: Batch) {
    const { mesh, n, matrix, colors, previous } = g;
    if (mesh.count === n) return;
    mesh.instanceMatrix.array.set(matrix);
    invalidateSpan(mesh.instanceMatrix, 0, n);
    if (colors) {
      mesh.instanceColor!.array.set(colors);
      invalidateSpan(mesh.instanceColor!, 0, n);
    }
    for (let j = 0; j < n; j++) previous[j] = j;
    mesh.count = n;
  }
  function cull(renderer: T.WebGLRenderer, eye: T.Camera, light?:T.DirectionalLight) {
    projection.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse);
    const shadows =
      renderer.shadowMap.enabled &&
      (renderer.shadowMap.needsUpdate || renderer.shadowMap.autoUpdate);
    if(shadows && light) {
      light.shadow.updateMatrices(light);
      const view=light.shadow.camera;
      shadowProjection.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
    }
    for (const g of groups) {
      const { mesh, n, b, matrix, colors, previous } = g;
      const caster=shadows && mesh.castShadow;
      if(caster){
        if(!light){restore(g);continue}
        lightVolume.setFromProjectionMatrix(lightSpace.multiplyMatrices(shadowProjection,mesh.matrixWorld));
      }
      let obj: T.Object3D | null = mesh;
      while (obj && obj.visible) obj = obj.parent;
      if (obj || (!caster && !mesh.layers.test(eye.layers))) continue;
      const m = local.multiplyMatrices(projection, mesh.matrixWorld).elements;
      for (let j = 0; j < 6; j++) {
        const k = j >> 1,
          sign = j % 2 ? 1 : -1;
        for (let l = 0; l < 4; l++) planes[4 * j + l] = m[l * 4 + 3] + sign * m[l * 4 + k];
      }
      let to = 0,
        first = n, end = 0;
      for (let j = 0; j < n; j++) {
        const k = j * 6,
          x = b[k],
          y = b[k + 1],
          z = b[k + 2],
          w = b[k + 3],
          h = b[k + 4],
          d = b[k + 5];
        let t = 0;
        for (; t < 24; t += 4) {
          const a = planes[t],
            c = planes[t + 1],
            e = planes[t + 2];
          if (
            a * x +
              c * y +
              e * z +
              planes[t + 3] +
              Math.abs(a) * w +
              Math.abs(c) * h +
              Math.abs(e) * d <
            -0.01
          )
            break;
        }
        if (t < 24) {
          if(!caster)continue;
          // A depth pass uses this same instance buffer during this render.
          // Include light-visible casters even behind the mirror or camera.
          shadowBox.min.set(x-w,y-h,z-d);
          shadowBox.max.set(x+w,y+h,z+d);
          if(!lightVolume.intersectsBox(shadowBox))continue;
        }
        if (previous[to] !== j) {
          if (first === n) first = to;
          end = to + 1;
          previous[to] = j;
          for (let l = 0; l < 16; l++) mesh.instanceMatrix.array[to * 16 + l] = matrix[j * 16 + l];
          if (colors)
            for (let l = 0; l < 3; l++) mesh.instanceColor!.array[to * 3 + l] = colors[j * 3 + l];
        }
        to++;
      }
      mesh.count = to;
      if (end) {
        invalidateSpan(mesh.instanceMatrix, first, end);
        if (colors) invalidateSpan(mesh.instanceColor!, first, end);
      }
    }
  }
  return {
    index,
    cull,
    full() {
      for (const g of groups) restore(g);
    },
  };
}
