import * as T from "three";

// The three districts share a single level stone surface. Reproject the last
// capture in world coordinates, so small scrolls do not require a second draw.
export function polish(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  pavement: T.MeshStandardMaterial,
  limited: boolean,
) {
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    colorSpace: T.LinearSRGBColorSpace,
    generateMipmaps: false,
  });
  const mirror = new T.PerspectiveCamera();
  // The polished stone cannot resolve minute fittings or the back of the
  // metal lettering. Omit only that layer from the reflected pass.
  const capture = new T.Matrix4();
  const floor = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const plane = new T.Plane();
  const clip = new T.Vector4();
  const corner = new T.Vector4();
  const strength = { value: 0 };
  const previousCompile = pavement.onBeforeCompile;
  const previousKey = pavement.customProgramCacheKey;
  const key = previousKey.call(pavement) + "-polish4";

  pavement.customProgramCacheKey = () => key;
  pavement.onBeforeCompile = (program, context) => {
    previousCompile.call(pavement, program, context);
    program.uniforms.stoneMatrix = { value: capture };
    program.uniforms.stoneImage = { value: target.texture };
    program.uniforms.stoneGloss = strength;
    program.vertexShader =
      `uniform mat4 stoneMatrix;
       varying vec3 vStone;
      ` +
      program.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
         vec4 localStone = vec4(transformed, 1.);
         #ifdef USE_INSTANCING
           localStone = instanceMatrix * localStone;
         #endif
         vStone = (stoneMatrix * modelMatrix * localStone).xyw;`,
      );
    program.fragmentShader =
      `uniform sampler2D stoneImage;
       uniform float stoneGloss;
       varying vec3 vStone;
      ` +
      program.fragmentShader.replace(
        "#include <opaque_fragment>",
        `if (stoneGloss > 0. && vStone.z > 0.) {
          vec2 st = .5 + .5 * vStone.xy / vStone.z;
          vec2 border = min(st, 1.-st);
          float fade = smoothstep(.01, .065, min(border.x, border.y));
          fade *= 1. - smoothstep(18., 44., length(vViewPosition));
          // Follow the local stone normal and soften reflected lights along
          // the viewing direction. Coarse joints stay comparatively matte.
          vec3 slope = normal - nonPerturbedNormal;
          float wear = smoothstep(.045, .30, diffuseColor.r);
          float gloss = wear * (1. - smoothstep(.48, .82, roughnessFactor));
          gloss=mix(gloss,1.,weatherPuddle*.72);
          st += slope.xz * vec2(.15, .68);
          vec2 smear = vec2(.001, .004 + .019 * roughnessFactor);
          vec3 image = texture2D(stoneImage, st).rgb * .44
                     + texture2D(stoneImage, st + smear).rgb * .28
                     + texture2D(stoneImage, st - smear).rgb * .28;
          float grazing = 1.-saturate(dot(normalize(vViewPosition), nonPerturbedNormal));
          float fresnel = .04 + .33 * grazing * grazing * grazing;
          outgoingLight = mix(outgoingLight, image, min(.82,fresnel * gloss * stoneGloss * fade));
        }
        #include <opaque_fragment>`,
      );
  };
  pavement.needsUpdate = true;

  const eye = new T.Vector3();
  const attitude = new T.Quaternion();
  let lastNight: boolean | undefined;
  let lastWet = -1;
  let textureCount = 0;
  let aspect = 0;
  let field = 0;
  let lastCapture = 0;

  function update(lens: T.PerspectiveCamera, night: boolean, busyMotion = false, wet=0) {
    strength.value = ((night ? 1 : .58)+wet*1.45) * (1 - T.MathUtils.smoothstep(lens.position.y, 3.4, 5));
    if (strength.value === 0) return;
    if (
      !renderer.shadowMap.needsUpdate && night === lastNight && Math.abs(lastWet-wet)<.08 &&
      aspect === lens.aspect &&
      Math.abs(field - lens.fov) < .7 &&
      eye.distanceToSquared(lens.position) < (limited ? 0.65 : 0.18) &&
      Math.abs(attitude.dot(lens.quaternion)) > (limited ? 0.9982 : 0.99945) &&
      textureCount === renderer.info.memory.textures
    )
      return;

    const now = performance.now();
    if (
      !renderer.shadowMap.needsUpdate && night === lastNight && Math.abs(lastWet-wet)<.08 &&
      aspect === lens.aspect &&
      Math.abs(field - lens.fov) < .7 &&
      now - lastCapture < (busyMotion ? (limited ? 145 : 100) : limited ? 75 : 54) &&
      eye.distanceToSquared(lens.position) < 24 &&
      Math.abs(attitude.dot(lens.quaternion)) > 0.978
    )
      return;
    lastCapture = now;
    eye.copy(lens.position);
    attitude.copy(lens.quaternion);
    aspect = lens.aspect;
    field = lens.fov;
    lastNight = night; lastWet=wet;
    allocate(lens);
    captureView(lens);
  }
  function allocate(lens:T.PerspectiveCamera){
    const aspect=lens.aspect;
    const side = limited ? 448 : 704;
    target.setSize(
      Math.max(1, Math.round(side * Math.min(aspect, 1))),
      Math.max(1, Math.round((side * 0.52) / Math.max(aspect, 1))),
    );

  }
  function captureView(lens:T.PerspectiveCamera){
    // Mirror the eye and its local Y axis across the ground. Only the upper
    // half of this virtual frame contributes, with margins for reprojection.
    mirror.position.set(eye.x, -eye.y, eye.z);
    mirror.quaternion.set(-attitude.x, attitude.y, -attitude.z, attitude.w);
    mirror.near = lens.near;
    mirror.far = lens.far;
    mirror.updateMatrixWorld();
    const projection = mirror.projectionMatrix.copy(lens.projectionMatrix);
    const e = projection.elements;
    e[0] *= 0.84;
    e[5] *= 1.68;
    e[9] += 0.89;

    // Use the pavement itself as an oblique near plane, excluding underwater
    // geometry and buried foundations without changing the scene's materials.
    plane.copy(floor).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    mirror.projectionMatrixInverse.copy(projection).invert();
    corner
      .set(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
      .applyMatrix4(mirror.projectionMatrixInverse);
    clip.multiplyScalar(2 / clip.dot(corner));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1;
    e[14] = clip.w;
    mirror.projectionMatrixInverse.copy(projection).invert();
    capture.multiplyMatrices(projection, mirror.matrixWorldInverse);

    const former = renderer.getRenderTarget();
    const shadow = renderer.shadowMap;
    const pending = shadow.needsUpdate;
    const renderDepth=shadow.render;
    const visible = pavement.visible;
    try {
      pavement.visible = false;
      // One directional depth map, identical light space for both eyes.
      // Use the complete street layer mask for depth only. Three performs
      // the pass inside render(), after updating the world and light lists.
      if(pending) shadow.render=(lights,world)=>renderDepth.call(shadow,lights,world,lens);
      renderer.setRenderTarget(target);
      renderer.state.buffers.depth.setMask(true);
      if (!renderer.autoClear) renderer.clear();
      renderer.render(scene, mirror);
      // r182 advances info.render.frame *before* its shadow pass. A caster
      // touched by that pass would otherwise skip the main-eye matrix upload.
      if(pending) renderer.info.render.frame++;
      textureCount = renderer.info.memory.textures;
    } finally {
      renderer.setRenderTarget(former);
      shadow.render=renderDepth;
      pavement.visible = visible;
    }
  }

  function dispose() {
    target.dispose();
    pavement.onBeforeCompile = previousCompile;
    pavement.customProgramCacheKey = previousKey;
    pavement.needsUpdate = true;
  }
  // Offscreen targets use linear output, so their program keys differ
  // from the display. Link the second variant while bytes are still in flight.
  function compile(camera:T.PerspectiveCamera,sector:T.Object3D) {
    allocate(camera);
    renderer.initRenderTarget(target);
    const previous=renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      return renderer.compileAsync(sector,camera,scene);
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  return { update, dispose, compile, invalidate(){lastCapture=-Infinity;textureCount=-1;aspect=0} };
}
