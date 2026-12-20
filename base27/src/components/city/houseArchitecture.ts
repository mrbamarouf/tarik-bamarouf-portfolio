import * as T from "three";
import { addHeritageGateway } from "./districtGateways";
import { oldTown } from "./streets3";
import { kit as streetKit } from "./architecture";
import type { Finishes } from "./finishes4";
import { START, point } from "./road3";
import { bearing } from "./lens3";
import { gateExit } from "./houseRoute";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import type { Loader } from "./textureLoader";
import { createCoast } from "./coast4";
import { workshop } from "./houseKit";
import { craft } from "./houseCraft";
import { plaza } from "./housePlaza";
import { atrium, furnish } from "./houseRooms";
import { entries, gateX, houseRooms, landing, smooth } from "./houseRoute";
import type { HouseTarget } from "./houseEngine";

export function buildHouse(scene: T.Scene, street: Loader, inner: Loader, prints: Loader) {
  const kit = workshop(scene, street, inner),
    features = craft(kit),
    court = new T.Group(),
    hall = new T.Group(),
    rooms = new T.Group();
  const { env, sky } = createCoast(scene, false);
  const light = { ...env, wet: { value: 0 } };
  court.name = "Plaza";
  hall.name = "Atrium";
  rooms.name = "Studios";
  let doors: T.Group[] = [];
  kit.zone(court, () => (doors = plaza(court, kit, features)));
  // Finalise the exterior separately. Interior geometry shares the workshop
  // and its resources, but has no shadow contribution to the plaza.
  let stage = 0;
  kit.finish();
  // Render the first street in plaza coordinates while the city worker
  // streams the rest. The same builders own both sides of the threshold.
  // Reuse resident textures without loading a second set of city maps.
  const streetOrigin = point(START);
  const approach = new T.Group();
  approach.position.set(gateX - streetOrigin.x, 0, gateExit - streetOrigin.z);
  const cityGate = new T.Group();
  const address = point(-7);
  cityGate.position.set(address.x, 0, address.z);
  cityGate.rotation.y = -bearing(-7);
  approach.add(cityGate);
  const m = (id: string) => kit.surfaces.get(id)!;
  const finishes = {
    lamp: m("bulb"),
    warm: m("bulb"),
    plaster: m("plaster"),
    metal: m("bronze"),
    limestone: m("stone"),
    marble: m("marble"),
    stucco: m("cream"),
    wood: m("wood"),
    aura: m("halo"),
    contact: m("shadow"),
    rawshan: m("carved"),
    windowTypes: Array(6).fill(0xb29d88),
    linen: m("plaster"),
    blossom: m("bloom"),
    spray: new T.PlaneGeometry(),
  } as unknown as Finishes;
  addHeritageGateway(cityGate, finishes);
  const buildings = streetKit(approach, finishes);
  oldTown(approach, buildings, finishes, true);
  buildings.finish();
  court.add(approach);
  const portal = new T.Mesh(
    new T.PlaneGeometry(5.25, 6.64),
    new T.ShaderMaterial({
      vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
      blending: T.NoBlending,
      side: T.DoubleSide,
    }),
  );
  portal.renderOrder = 8;
  portal.position.set(gateX, 3.325, -20.54);
  court.add(portal);
  const sun = new T.DirectionalLight(0xffe0bc, 2);
  sun.position.set(-14, 23, 2);
  sun.target.position.set(0, 0, -17);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -25,
    right: 25,
    top: 19,
    bottom: -19,
    near: 1,
    far: 69,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00036;
  sun.shadow.normalBias = 0.034;
  const ambient = new T.HemisphereLight(0xfff4ec, 0xb79e99, 2.31);
  scene.add(ambient, sun, sun.target);
  const chandelier = new T.PointLight(0xffdfad, 31, 16, 1.78);
  chandelier.position.set(0, 6, -30);
  const fill = new T.PointLight(0xffe9bb, 18, 12, 1.68);
  const vestibule = new T.PointLight(0xffbb6c, 14, 11, 1.69);
  vestibule.position.set(0, 4.19, -19.83);
  scene.add(chandelier, fill, vestibule);
  const mirror = new Reflector(new T.PlaneGeometry(11.73, 13.31), {
    color: 0xffffff,
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.001,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, landing + 0.002, -28.46);
  const reflection = mirror.material as T.ShaderMaterial;
  reflection.transparent = true;
  reflection.depthWrite = false;
  reflection.fragmentShader = reflection.fragmentShader.replace(
    "vec4( blendOverlay( base.rgb, color ), 1.0 )",
    "vec4(base.rgb, 0.16)",
  );
  hall.add(mirror);
  const targets = {} as Record<HouseTarget, T.Box3>;
  function target(
    name: HouseTarget,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    targets[name] = new T.Box3().setFromCenterAndSize(
      new T.Vector3(x, y, z),
      new T.Vector3(w, h, d),
    );
  }
  for (const s of [-1, 1]) {
    target(s < 0 ? "classic-sign" : "city-sign", s * gateX, 7.21, -18.72, 5.76, 1.21, 0.16);
    target(s < 0 ? "classic-building" : "city-building", s * gateX, 3.28, -18.89, 7.29, 6.56, 0.25);
  }
  target("house-sign", 0, 0.992, -13.64, 2.92, 1.39, 0.21);
  target("house-building", 0, 4.71, -21.04, 17.61, 9.3, 0.51);
  for (const r of houseRooms) {
    const { x, z, yaw } = entries[r];
    target(r, x, landing + 1.91, z, yaw ? 0.45 : 3.68, 3.82, yaw ? 3.68 : 0.45);
  }
  const moonlight = new T.Color(0x8aaaf2);
  const staged=new Set<T.Texture>();
  let nextUpload=0;
  let prior = -1;
  return {
    light,
    targets,
    prepareInterior(urgent: boolean) {
      if (stage === 2) return false;
      if (stage === 0) {
        kit.zone(hall, () => atrium(kit, features));
        kit.finish();
        stage = 1;
        if (!urgent) return true;
      }
      kit.zone(rooms, () => furnish(kit, features, prints));
      kit.finish();
      stage = 2;
      return false;
    },
    update(
      s: number,
      house: boolean,
      cityReady = false,
      pose?: { x: number; z: number },
      crossing = false,
    ) {
      const n = light.night.value;
      const indoor = house ? smooth((s - 33) / 6) : 0;
      approach.visible = !cityReady;
      portal.visible = cityReady;
      // The frustum passes the rear reveal before handover. Move the alpha
      // aperture with it at that point to avoid drawing the rear of the plaza.
      if (crossing && pose) portal.position.z = Math.min(-20.54, pose.z - 0.55);
      else portal.position.z = -20.54;
      court.visible = !house || s < 38;
      hall.visible = rooms.visible = house && s > 18;
      mirror.visible = indoor > 0.02;
      sky.visible = indoor < 1;
      sky.position.set(pose?.x ?? 0, 2, pose?.z ?? 0);
      doors.forEach((d, i) => {
        d.visible = court.visible;
        d.rotation.y = (i === 0 ? 1 : -1) * 1.58 * (house ? smooth((s - 26) / 7) : 0);
      });
      const intensity = n * (1 - indoor);
      ambient.intensity = 1.69 - 0.9 * intensity + indoor * 0.16 + light.flash.value;
      ambient.color.set(0xfffaf8).lerp(moonlight, intensity);
      sun.intensity = (1 - indoor) * (2.13 - 1.92 * n) * (1 - 0.48 * light.clouds.value);
      chandelier.intensity = 28 * indoor;
      fill.intensity = indoor * 18;
      fill.position.set((pose?.x ?? 0) * 1.27, 4.34, (pose?.z ?? 0) - 1.43);
      kit.floor.roughness = 0.84 - light.wet.value * 0.63;
      // Keep window light and facade lighting stable while moving through the vestibule.
      kit.skyLight.value = 1 - 0.66 * intensity;
      kit.skyBounce.value = indoor;
      if (prior !== n) {
        prior = n;
        sun.shadow.needsUpdate = true;
      }
    },
    warmReflection(renderer: T.WebGLRenderer, camera: T.Camera) {
      // Three chooses a different output transform for offscreen materials.
      // Prepare the mirror pass without displaying it or allocating a new target.
      const previous=renderer.getRenderTarget();
      try {
        renderer.initRenderTarget(mirror.getRenderTarget());
        renderer.setRenderTarget(mirror.getRenderTarget());
        if(renderer.extensions.has("KHR_parallel_shader_compile"))
          return renderer.compileAsync(scene,camera);
        renderer.compile(scene,camera);
      } finally {
        renderer.setRenderTarget(previous);
      }
    },
    sun,
    resetUploads(){nextUpload=0;staged.clear()},
    stageExterior(renderer:T.WebGLRenderer) {
      const deadline=performance.now()+1.5;
      let count=0;
      for(const tex of kit.textures){
        if(!tex.image||staged.has(tex))continue;
        renderer.initTexture(tex);staged.add(tex);
        if(++count>=2||performance.now()>deadline)return true;
      }
      return false;
    },
    prewarm(renderer: T.WebGLRenderer) {
      // Stage the indoor mip chains across frames after arrival.
      const end=Math.min(kit.textures.length,nextUpload+2);
      while(nextUpload<end){
        const texture=kit.textures[nextUpload++];
        if(texture.image)renderer.initTexture(texture);
      }
      return nextUpload===kit.textures.length;
    },
    dispose() {
      mirror.dispose();
      sun.shadow.dispose();
    },
  };
}
