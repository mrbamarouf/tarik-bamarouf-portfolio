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
  const geometry = new T.PlaneGeometry(1, 1, 92, 38);
  const xyz = geometry.getAttribute("position"),
    tex = geometry.getAttribute("uv");
  const edge = new Float32Array(xyz.count);
  for (let i = 0; i < xyz.count; i++) {
    const u = tex.getX(i),
      v = tex.getY(i);

    const z = Math.min(
      depth * 0.78,
      focal * (1 / Math.max(Math.abs(2 * u - 1), Math.abs(2 * v - 1), 0.04) - 1),
    );
    const scale = 1 + z / focal,
      x = (u - 0.5) * 2 * half * scale;
    xyz.setXYZ(i, x, y0 + (v - 0.5) * rise * scale, -z - opening);
    // Leave a guard band on each atlas row to eliminate mip bleed.
    const ratio = venue ? 1 : Math.min(1, (2 * half) / rise / 2.9);
    const y = venue
      ? 0.5 + (v - 0.5) * 0.715
      : 1 - (start + 7 + (1 - v) * (end - start - 14)) / pixels;
    tex.setXY(i, 0.5 + (u - 0.5) * ratio, y);
    edge[i] = Math.min(1, Math.max(0, z / 0.48));
  }
  geometry.setAttribute("reveal", new T.BufferAttribute(edge, 1));
  geometry.computeVertexNormals();
  const surface = new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide });
  surface.customProgramCacheKey = () => "real-room-5";
  surface.onBeforeCompile = (program) => {
    program.uniforms.uNight = night;
    program.vertexShader =
      "attribute float reveal; varying float vRecess;\n" +
      program.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n vRecess=reveal;",
      );
    program.fragmentShader =
      "uniform float uNight; varying float vRecess;\n" +
      program.fragmentShader.replace(
        "#include <map_fragment>",
        `
        vec3 exposure=texture2D(map,vMapUv,-.4).rgb;
        float light=smoothstep(.14,.85,max(max(exposure.r,exposure.g),exposure.b));
        vec3 ambient = mix(vec3(1.0),vec3(.84,.80,.79),uNight);
        diffuseColor.rgb *= exposure*mix(ambient,vec3(1.07,1.01,.98),light)
             * (.78+.22*vRecess);
      `,
      );
  };
  const shell = new T.Mesh(geometry, surface);
  shell.name = "recess:" + id;
  shell.visible = false;
  return shell;
}
