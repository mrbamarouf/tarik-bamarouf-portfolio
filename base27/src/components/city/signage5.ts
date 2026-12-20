import type { Tile } from "./streetDetail";
import * as T from "three";
import type { Entry } from "./collection";

type Shop = {
  group: T.Group;
  anchor: T.Vector3;
  logoWidth: number;
  logoHeight: number;
};

export function makeSign(
  shop: Shop,
  entry: Pick<Entry, "slug">,
  night: { value: number },
  tile: Tile,
  stock: {
    bold: boolean;
    count: number;
    depth: number;
    ratio: number;
    uScale: number;
    vScale: number;
    offset: number;
  },
) {
  const sign = new T.Group();
  sign.name = "lettering:" + entry.slug;
  sign.position.copy(shop.anchor);
  sign.position.z -= 0.048;
  shop.group.add(sign);
  const { ratio, uScale, vScale, bold, depth, count } = stock;
  const gilded = entry.slug === "giraffe-travel-tourism" || entry.slug === "lily-home-spa";
  const width = Math.min(shop.logoWidth, shop.logoHeight * ratio);
  const height = width / ratio;
  const texture = tile.base;
  sign.scale.set(width, height, 1);
  const steel = new T.MeshStandardMaterial({
    color: gilded ? 0xeaba68 : bold ? 0xe9e8e1 : 0xb5afa5,
    metalness: 0.86,
    roughness: 0.23,
    envMapIntensity: 1.9,
    vertexColors: true,
  });

  // The contour and its rolled metal lip are already triangulated. Reuse
  // views of the same backing store without expanding or retracing pixels.
  function relief(buffer: ArrayBuffer, offset = stock.offset) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      "position",
      new T.BufferAttribute(new Int16Array(buffer, offset, count * 3), 3),
    );
    geometry.setAttribute(
      "normal",
      new T.BufferAttribute(new Int8Array(buffer, offset + count * 6, count * 3), 3, true),
    );
    geometry.setAttribute(
      "color",
      new T.BufferAttribute(new Uint8Array(buffer, offset + count * 9, count * 3), 3, true),
    );
    geometry.setIndex(
      new T.BufferAttribute(new Uint16Array(buffer, offset + count * 12, count * 4), 1),
    );
    const edges = new T.Mesh(geometry, steel);
    edges.scale.set(1 / width, 1 / height, 1).multiplyScalar(1 / 8192);
    edges.layers.set(1);
    sign.add(edges);
  }

  const face = new T.MeshStandardMaterial({
    map: texture,
    roughness: gilded ? 0.21 : bold ? 0.26 : 0.31,
    metalness: gilded ? 0.72 : bold ? 0.66 : 0.49,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    envMapIntensity: 1.35,
  });
  face.customProgramCacheKey = () => "mounted-metal-v6";
  face.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.uniforms.uWidth = { value: width };
    shader.fragmentShader =
      "uniform float uWidth, uNight;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
          vec4 coverage = detailSample(vMapUv,-.24);
          vec3 paint = clamp(coverage.rgb / max(coverage.a,0.0001),0.,1.);
          diffuseColor.rgb = sRGBTransferEOTF(vec4(paint,1.)).rgb;
          // A small coverage correction only on the transition, without
          // clipping gradients or closing the counters of narrow letters.
          float a = coverage.a;
          diffuseColor.a = a + .33 * a * (1. - a);
        `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
          #include <normal_fragment_maps>
          // Sample across the cut edge in screen directions so the rolled
          // metal reflects the environment consistently as the camera turns.
          float roll = smoothstep(.52,.62,metalness);
          vec2 grad = vec2(dFdx(a), dFdy(a));
          if (roll > .5) {
            vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv);
            float span = clamp(.012 / max(uWidth * length(vec2(dx.x,dy.x)),.001),.88,2.4);
            grad = vec2(detailSample(vMapUv+dx*span,0.).a - detailSample(vMapUv-dx*span,0.).a,
                        detailSample(vMapUv+dy*span,0.).a - detailSample(vMapUv-dy*span,0.).a);
          }
          normal = normalize(normal - vec3(grad,0.) * mix(.21,.64,roll));
        `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
          // Retain the varnish's moving HDR reflection and the mounted
          // downlights while keeping the original pigment readable at dusk.
          float cone = cos((vMapUv.x-.5)*uWidth*3.785);
          float wash = mix(.59,.67,uNight)+vMapUv.y*(.23+.1*cone);
          // A softly brushed reflection of the eave crosses the polished
          // face. Keep it restrained on artwork with its own metal shading.
          vec3 ray = reflect(-normalize(vViewPosition), normal);
          float band = vMapUv.y + .11*(vMapUv.x-.5) + .18*ray.y + .10*ray.x;
          float d = (band-.69)*10.;
          float glint = exp(-d*d);
          float sheen = .73 + .32*smoothstep(.49,.62,band)
                       + .17*(1.-smoothstep(.04,.35,band)) + .17*glint;
          float bevel = clamp(dot(grad,vec2(-.13,.22)), -.22, .22);
          vec3 reflected = min(outgoingLight,diffuseColor.rgb*.58+vec3(.12));
          vec3 pigment = diffuseColor.rgb * wash + reflected*.63;
          outgoingLight = pigment * mix(1.,sheen + bevel,mix(.36,1.,roll))
              + roll*(.072*glint + max(0.,bevel)*.7);
          outgoingLight /= 1. + .58*max(vec3(0.),outgoingLight-.78);
          #include <opaque_fragment>
        `,
        );
  };
  const front = new T.Mesh(new T.PlaneGeometry(uScale, vScale), face);
  front.position.z = depth;
  front.renderOrder = 6;
  sign.add(front);

  // A soft shadow on the cladding follows the cutouts, even under the
  // canopy where the street's directional light never reaches the wall.
  const shade = new T.MeshBasicMaterial({
    color: 0x0d0805,
    opacity: bold ? 0.74 : 0.56,
    transparent: true,
    depthWrite: false,
    map: texture,
  });
  shade.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
        float contact = .64*detailSample(vMapUv,.72).a
                      + .36*detailSample(vMapUv,1.85).a;
        diffuseColor.a *= contact;
      `,
    );
  };
  const shadow = new T.Mesh(front.geometry, shade);
  shadow.position.set((0.24 * depth) / width, (-0.65 * depth) / height, 0.004);
  shadow.renderOrder = 3;
  shadow.layers.set(1);
  sign.add(shadow);

  tile.bind(face);
  tile.bind(shade);
  return { sign, relief };
}
