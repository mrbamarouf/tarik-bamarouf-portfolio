import * as T from "three";

// Three's sphere test is intentionally broad for long, narrow batches. The
// street is rigid. Cache world bounds once after all transforms are frozen,
// then test those bounds separately for the eye and the mirrored camera.
export function cullStaticBatches(scene: T.Scene, groups: T.Group[]) {
  const bounds: { mesh: T.Mesh; box: T.Box3; limit: number }[] = [];
  function index(group:T.Group) {
    group.traverse((object) => {
      if (!(object instanceof T.Mesh) || !object.frustumCulled || object.children.length || object instanceof T.SkinnedMesh || object.morphTargetInfluences)
        return;
      const shape=object instanceof T.InstancedMesh?object:object.geometry;
      if(!shape.boundingBox)shape.computeBoundingBox();
      const box=shape.boundingBox!.clone().applyMatrix4(object.matrixWorld);
      if (box.isEmpty()) return;
      // Leave the horizon and tall landmarks intact. At street level
      // skip only distant low batches behind the market walls or fog.
      const limit=box.max.y<13?185:box.max.y<24?315:440;
      bounds.push({ mesh: object, box: box.expandByScalar(0.005), limit });
    });
  }
  groups.forEach(index);
  const frustum = new T.Frustum();
  const clip = new T.Matrix4();
  const hidden: T.Mesh[] = [];
  scene.onBeforeRender = (renderer, _, camera) => {
    // Off-camera geometry may still shade the visible pavement.
    const shadows = renderer.shadowMap;
    const updating = shadows.enabled && (shadows.autoUpdate || shadows.needsUpdate);
    frustum.setFromProjectionMatrix(
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const high=Math.abs(camera.position.y)>8;
    const opening=T.MathUtils.smoothstep(-camera.position.z,55,125);
    for (const { mesh, box, limit } of bounds) {
      if (!mesh.visible || !mesh.layers.test(camera.layers))
        continue;
      if ((!(updating && mesh.castShadow) && !frustum.intersectsBox(box)) ||
          (!high && box.distanceToPoint(camera.position)>limit+opening*Math.max(0,365-limit))) {
        mesh.visible = false;
        hidden.push(mesh);
      }
    }
  };
  scene.onAfterRender = () => {
    for (const mesh of hidden) mesh.visible = true;
    hidden.length = 0;
  };
  return index;
}
