import * as T from "three";
import { rooms } from "./exposures5";

// Project the rectilinear exposure into a real, open-fronted room. A ray
// reaches the floor, ceiling, side or rear wall. Each texel is used
// once. The entrance, reveals, glass and lighting sit forward of this volume.
export function dressRoom(
  id: string,
  map: T.Texture,
  h: number,
  sea: boolean,
  night: { value: number },
) {
  const [name, start, end, lens, depth] = rooms[id] ?? ["", 0, 1254, 6, 2.4];
  const venue = name === "auditorium";
  const pixels = venue ? 941 : 1254;
  const focal = lens * 1.38;
  const half = 4.01,
    base = 0.144,
    rise = h - base - 0.025,
    y0 = base + rise * 0.5;
  const opening = sea ? 0.89 : 0.17;
  // A rectilinear camera projects the exposure onto four returns and
  // a back wall. Interpolate homogeneous coordinates, then divide in the
  // fragment shader. The corners stay sharp from either approach angle.
  const geometry = new T.BufferGeometry();
  const positions: number[] = [],
    uv: number[] = [],
    projector: number[] = [],
    indices: number[] = [];
  const ratio = venue ? 1 : Math.min(1, (2 * half) / rise / 2.9);
  const mid = venue ? 0.5 : 1 - ((start + end) * 0.5) / pixels;
  const span = venue ? 0.715 : (end - start - 14) / pixels;
  const back = depth * 0.78;
  for (const z of [0, 0.48, back]) {
    const scale = 1 + z / focal;
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(u * half, y0 + v * rise * 0.5, -z - opening);
      uv.push(0.5 * scale + u * 0.5 * ratio, mid * scale + v * 0.5 * span);
      projector.push(scale, Math.min(1, z / 0.48));
    }
  }
  for (let i = 0; i < 8; i++) {
    const j = i % 4 === 3 ? i - 3 : i + 1;
    indices.push(i, j, i + 4, i + 4, j, j + 4);
  }
  indices.push(8, 9, 10, 8, 10, 11);
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("projector", new T.Float32BufferAttribute(projector, 2));
  geometry.computeVertexNormals();
  const surface = new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide });
  surface.customProgramCacheKey = () => "real-room-5";
  surface.onBeforeCompile = (program) => {
    program.uniforms.uNight = night;
    program.vertexShader =
      "attribute vec2 projector; varying vec2 vProjection;\n" +
      program.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vProjection=projector;",
      );
    program.fragmentShader =
      "uniform float uNight; varying vec2 vProjection;\n" +
      program.fragmentShader.replace(
        "#include <map_fragment>",
        `
        vec2 projected=vMapUv/vProjection.x;
        vec3 exposure=detailSample(projected,-.16).rgb;
        float light=smoothstep(.14,.85,max(max(exposure.r,exposure.g),exposure.b));
        vec3 ambient = mix(vec3(1.0),vec3(.84,.80,.79),uNight);
        diffuseColor.rgb *= exposure*mix(ambient,vec3(1.07,1.01,.98),light)
             * (.74+.26*vProjection.y);
        // Occlusion in the returns under the lintel and along the floor.
        vec2 sidewall=min(projected,1.-projected);
        diffuseColor.rgb*=.84+.16*smoothstep(.0,.085,sidewall.x);
      `,
      );
  };
  const shell = new T.Mesh(geometry, surface);
  shell.name = "recess:" + id;
  return shell;
}
