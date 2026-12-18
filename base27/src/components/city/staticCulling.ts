import * as T from "three";

// Three's sphere test is intentionally broad for long, narrow batches. The
// street is rigid. Cache world bounds once after all transforms are frozen,
// then test those bounds separately for the eye and the mirrored camera.
export function cullStaticBatches(scene: T.Scene, groups: T.Group[]) {
  const bounds: { mesh: T.Mesh; box: T.Box3 }[] = [];
  for (const group of groups) {
    group.traverse((object) => {
      if (!(object instanceof T.InstancedMesh) || !object.frustumCulled || object.children.length)
        return;
      if (!object.boundingBox) object.computeBoundingBox();
      const box = object.boundingBox!.clone().applyMatrix4(object.matrixWorld);
      if (box.isEmpty()) return;
      bounds.push({ mesh: object, box: box.expandByScalar(0.005) });
    });
  }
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
    for (const { mesh, box } of bounds) {
      if (!mesh.visible || (updating && mesh.castShadow) || !mesh.layers.test(camera.layers))
        continue;
      if (!frustum.intersectsBox(box)) {
        mesh.visible = false;
        hidden.push(mesh);
      }
    }
  };
  scene.onAfterRender = () => {
    for (const mesh of hidden) mesh.visible = true;
    hidden.length = 0;
  };
}
