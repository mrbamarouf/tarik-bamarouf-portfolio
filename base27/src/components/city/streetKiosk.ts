import * as T from "three";
import { brushed } from "./surfaces";
import { panel, kioskPose } from "./kioskPose";

export function streetKiosk(scene: T.Scene, limestone: T.MeshStandardMaterial) {
  const root = new T.Group();
  root.name = "Al Balad · city directory";
  scene.add(root);
  const metal = (color: number, roughness: number, emissive: number) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.82,
      envMapIntensity: 1.55,
      emissive,
    });
  const brass = brushed(metal(0xbd935f, 0.35, 0x2c1e0f));
  const bronze = brushed(metal(0x49392f, 0.4, 0x110f0b));
  const rebate = metal(0x221a16, 0.37, 0x0a0806);
  const stone = limestone.clone();
  stone.color.setHex(0xedd5bb);
  const warm = new T.MeshBasicMaterial({ color: 0xffda91, toneMapped: false });
  const glass = new T.MeshStandardMaterial({
    color: 0x081613,
    emissive: 0x06120f,
    metalness: 0.25,
    roughness: 0.16,
  });
  function slab(
    mat: T.Material,
    w: number,
    h: number,
    y: number,
    z: number,
    depth: number,
    r: number,
    b: number,
  ) {
    const path = new T.Shape(),
      x = w / 2,
      t = h / 2;
    path.moveTo(-x + r, -t);
    path.lineTo(x - r, -t);
    path.quadraticCurveTo(x, -t, x, -t + r);
    path.lineTo(x, t - r);
    path.quadraticCurveTo(x, t, x - r, t);
    path.lineTo(-x + r, t);
    path.quadraticCurveTo(-x, t, -x, t - r);
    path.lineTo(-x, -t + r);
    path.quadraticCurveTo(-x, -t, -x + r, -t);
    const geo = new T.ExtrudeGeometry(path, {
      depth,
      curveSegments: 7,
      bevelSize: b,
      bevelThickness: b,
      bevelSegments: 4,
    });
    const obj = new T.Mesh(geo, mat);
    obj.position.set(0, y, z - depth * 0.5);
    obj.receiveShadow = true;
    obj.castShadow = mat === bronze || mat === stone;
    root.add(obj);
  }
  slab(rebate, 1.176, 0.022, 0.011, 0, 0.4, 0.009, 0.003);
  slab(warm, 1.242, 0.04, 0.042, 0, 0.487, 0.005, 0.002);
  slab(stone, 1.27, 0.25, 0.196, 0, 0.5, 0.012, 0.011);
  slab(brass, 1.144, 0.061, 0.359, 0, 0.275, 0.01, 0.006);
  slab(bronze, 1.092, 2.37, 1.558, 0, 0.158, 0.101, 0.022);
  slab(brass, 1.055, 1.71, panel.y, 0.108, 0.035, 0.087, 0.011);
  slab(rebate, 0.991, 1.645, panel.y, 0.132, 0.013, 0.057, 0.005);
  slab(glass, panel.width, panel.height, panel.y, 0.142, 0.006, 0.044, 0.001);
  // Soft indirect light over the actual pavers, no additional shadow map.
  const spill = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: 1 } },
    vertexShader:
      "varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec2 tex;uniform float power;void main(){vec2 d=max(abs(tex-.5)*vec2(2.64,1.85)-vec2(.56,.19),vec2(0.));gl_FragColor=vec4(1.,.56,.16,power*exp(-7.5*length(d)));}",
  });
  const light = new T.Mesh(new T.PlaneGeometry(2.64, 1.85), spill);
  light.rotation.x = -Math.PI / 2;
  light.position.y = 0.026;
  root.add(light);
  return (s: number, w: number, h: number, night: boolean) => {
    root.visible = s < -19;
    if (!root.visible) return;
    const pose = kioskPose(w, h);
    root.position.set(pose.x, 0, pose.z);
    root.rotation.y = pose.yaw;
    spill.uniforms.power.value = night ? 1.8 : 0.62;
  };
}
