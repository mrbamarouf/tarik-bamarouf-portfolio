import * as T from "three";

// All architectural boxes are unit meshes. Give the three physical maps the
// same metric coordinates after instancing, independent of facade dimensions.
export function metric(material: T.MeshStandardMaterial, meters: number, street: boolean) {
  material.customProgramCacheKey = () => `metric-${meters}-${street}`;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 n=abs(normal);
        vec2 span=n.z>.999?size.xy:(n.x>.999?size.zy:size.xz);
        vec2 offset=fract(instanceMatrix[3].xz*vec2(.733,.416)+instanceMatrix[3].y*.62);
        vec2 tile=uv*span/${meters.toFixed(3)}+offset;
        if(max(n.x,max(n.y,n.z))<.999) tile=uv+offset;
        ${street ? "tile=(modelMatrix*instanceMatrix*vec4(position,1.)).xz/3.8;" : ""}
        vMapUv=tile;
        vNormalMapUv=tile;
        vRoughnessMapUv=tile;
      #endif
    `,
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
      vec3 arm=texture2D(roughnessMap,vRoughnessMapUv).rgb;
      diffuseColor.rgb *= mix(.43,1.,arm.r);
      float roughnessFactor=roughness*max(.36,arm.g);
      ${
        street
          ? `
        float mottle=texture2D(map,vMapUv*.16).r;
        diffuseColor.rgb*=.77+.46*mottle;
        float grout=1.-smoothstep(.46,.72,arm.r);
        roughnessFactor=mix(roughnessFactor*(.54+mottle*.33),.86,grout*.71);
        diffuseColor.rgb*=1.-.14*grout;
      `
          : ""
      }
    `,
    );
  };
  return material;
}

// A very fine brushed finish on folded metal. Use derivatives to attenuate
// detail on distant rails and avoid shimmering highlights.
export function brushed(material: T.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
     #include <roughnessmap_fragment>
     vec3 p=(vec4(vViewPosition,0.)*viewMatrix).xyz-cameraPosition;
     float grain=dot(p,vec3(13.,377.,11.));
     float lines=(sin(grain)+sin(1.71*grain))*(1.-smoothstep(.1,2.,fwidth(grain)));
     roughnessFactor+=.032*lines+.034*sin(dot(p,vec3(4.,6.2,3.8)));
    `,
    );
  };
  return material;
}

export function enamelPlate() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.37, metalness: 0.19, fog: false });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
    // A low diffuse fill keeps the paint visible in shade and limits glare.
    outgoingLight=diffuseColor.rgb*.49 + min(outgoingLight*.39,diffuseColor.rgb*.52+vec3(.028));
    #include <opaque_fragment>
  `,
    );
  };
  return mat;
}
