import * as T from "three";
import type { WeatherState } from "./seasonalWeather";

// One low-frequency world-space noise tile, shared by existing opaque batches.
// Shared puddle variation, with no per-building maps or render targets.
function wetField() {
  const n = 128,
    data = new Uint8Array(n * n * 4);
  let seed = 24021;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const levels = [4, 8, 16, 32, 64].map((size) => ({
    size,
    values: Array.from({ length: size * size }, rand),
  }));
  function sample(x: number, y: number, size: number, values: number[]) {
    const u = (x * size) / n,
      v = (y * size) / n,
      ix = Math.floor(u),
      iy = Math.floor(v);
    const fx = u - ix,
      fy = v - iy,
      a = fx * fx * (3 - 2 * fx),
      b = fy * fy * (3 - 2 * fy);
    const at = (i: number, j: number) => values[(j % size) * size + (i % size)];
    return T.MathUtils.lerp(
      T.MathUtils.lerp(at(ix, iy), at(ix + 1, iy), a),
      T.MathUtils.lerp(at(ix, iy + 1), at(ix + 1, iy + 1), a),
      b,
    );
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const [lo, mid, hi, detail, grain] = levels.map(({ size, values }) =>
        sample(x, y, size, values),
      );
      data[i] = Math.round(255 * (lo * 0.48 + mid * 0.34 + hi * 0.18));
      data[i + 1] = Math.round(255 * (mid * 0.4 + hi * 0.35 + detail * 0.25));
      data[i + 2] = Math.round(255 * (detail * 0.55 + grain * 0.45));
      data[i + 3] = 255;
    }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

type Surface = T.MeshStandardMaterial | T.MeshLambertMaterial | T.MeshBasicMaterial;
type Shelter = "outdoor" | "shop" | "office" | "stage" | "portal";
export function weatherSurfaces() {
  const field = wetField();
  const wet = { value: 0 };
  const installed = new Set<T.Material>();
  const originalHooks = new Map<
    T.Material,
    { compile: T.Material["onBeforeCompile"]; key: T.Material["customProgramCacheKey"] }
  >();
  const variants = new Map<T.Material, Map<Shelter, T.Material>>();
  function apply(mat: Surface, shelter: Shelter = "outdoor", foliage = false) {
    if (installed.has(mat)) return;
    installed.add(mat);
    const hooks = { compile: mat.onBeforeCompile, key: mat.customProgramCacheKey };
    originalHooks.set(mat, hooks);
    const compile = hooks.compile,
      key = hooks.key.call(mat);
    const basic = mat instanceof T.MeshBasicMaterial,
      physical = mat instanceof T.MeshStandardMaterial;
    mat.customProgramCacheKey = () => key + `-weather-${shelter}-${foliage}`;
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer);
      Object.assign(shader.uniforms, {
        weatherWet: wet,
        weatherField: { value: field },
      });
      shader.vertexShader =
        `varying vec3 vWeatherWorld; varying vec3 vWeatherLocal; varying float vWeatherUp;\n` +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `#include <project_vertex>
        vec4 weatherLocal=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          weatherLocal=instanceMatrix*weatherLocal;
        #endif
        vWeatherLocal=weatherLocal.xyz;
        vWeatherWorld=(modelMatrix*weatherLocal).xyz;
        ${basic ? "vWeatherUp=normalize(mat3(modelMatrix)*normal).y;" : "vWeatherUp=normalize((vec4(normalize(transformedNormal),0.)*viewMatrix).xyz).y;"}`,
        );
      const sheltered =
        shelter === "shop"
          ? "vWeatherLocal.y<3.32 && abs(vWeatherLocal.x)<3.92 && vWeatherLocal.z<-.12 && vWeatherLocal.z>-6.25"
          : shelter === "office"
            ? "vWeatherLocal.y<4.2 && vWeatherLocal.z> -11.2 && vWeatherLocal.z<-.3 && abs(vWeatherLocal.x)<7.4"
            : shelter === "stage"
              ? "vWeatherLocal.y<10.4 && vWeatherLocal.z< -18.8 && vWeatherLocal.z> -30. && abs(vWeatherLocal.x)<15.2"
              : shelter === "portal"
                ? "vWeatherLocal.y<5.02 && abs(vWeatherLocal.x)<4.02 && vWeatherLocal.z<.91 && vWeatherLocal.z> -9.04"
                : "false";
      const effect = `
        float wetLayer=0.; float weatherPuddle=0.;
        if(weatherWet>0.001 && !(${sheltered})) {
          vec3 world=vWeatherWorld;
          float up=${foliage || basic ? "abs(vWeatherUp)" : "max(0.,vWeatherUp)"};
          float top=smoothstep(${foliage ? ".16" : ".34"},${foliage ? ".82" : ".84"},up);
          vec3 broad=texture2D(weatherField,world.xz*.037+world.y*.019).rgb;
          vec3 fine=texture2D(weatherField,world.xz*.31+world.y*.021).rgb;
          wetLayer=weatherWet*(.15+.85*top);
          weatherPuddle=smoothstep(.39,.57,broad.g*.72+fine.r*.28)*wetLayer*top;
          diffuseColor.rgb*=1.-wetLayer*.30-weatherPuddle*.15;
        }
      `;
      shader.fragmentShader =
        `uniform float weatherWet; uniform sampler2D weatherField;
      varying vec3 vWeatherWorld; varying vec3 vWeatherLocal; varying float vWeatherUp;\n` +
        shader.fragmentShader;
      if (physical) {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>\n${effect}
          roughnessFactor=mix(roughnessFactor,.13,weatherPuddle*.88);
          roughnessFactor=mix(roughnessFactor,.36,wetLayer*.28);`,
        );
      } else {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>\n${effect}`,
        );

      }
    };
    mat.needsUpdate = true;
  }
  function cover(root: T.Object3D, exclusions: Set<T.Material>, shelter: Shelter = "outdoor") {
    root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return;
      const original = node.material;
      if (
        Array.isArray(original) ||
        exclusions.has(original) ||
        original.transparent ||
        !original.depthWrite
      )
        return;
      const arena = original instanceof T.MeshBasicMaterial && node.name === "open arena surface";
      if (
        !(
          original instanceof T.MeshStandardMaterial ||
          original instanceof T.MeshLambertMaterial ||
          arena
        )
      )
        return;
      if (original.userData.weatherProtected) return;
      // Mapped logos, screens, emissive windows and glass remain their original colours.
      if (
        original instanceof T.MeshStandardMaterial &&
        (original.emissiveMap ||
          original.metalness > 0.66 ||
          (original.alphaTest > 0 && !original.vertexColors))
      )
        return;
      const foliage = original instanceof T.MeshLambertMaterial && original.vertexColors;
      if (shelter === "outdoor") apply(original, shelter, foliage);
      else {
        let group = variants.get(original);
        if (!group) variants.set(original, (group = new Map()));
        let variant = group.get(shelter);
        if (!variant) {
          const copy = original.clone() as Surface;
          const hooks = originalHooks.get(original);
          copy.onBeforeCompile = hooks?.compile ?? original.onBeforeCompile;
          copy.customProgramCacheKey = hooks?.key ?? original.customProgramCacheKey;
          apply(copy, shelter, foliage);
          group.set(shelter, copy);
          variant = copy;
        }
        node.material = variant;
      }
    });
  }
  return {
    cover,
    apply,
    update(state: WeatherState) {
      wet.value = state.wet;
    },
    dispose() {
      field.dispose();
    },
  };
}
