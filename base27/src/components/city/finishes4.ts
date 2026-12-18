import * as T from "three";
import { textureLoader } from "./textureLoader";
import type { Palette } from "./architecture";

// Architectural finishes shared by the shops and their neighbours. The two
// atlases are sampled in the vertex layout of the building, never in screen space.
export function detailing(
  m: Palette,
  night: { value: number },
  dirty: () => void,
  manager: T.LoadingManager,
  houseMaps = false,
) {
  const loader = textureLoader(manager);
  function map(file: string) {
    const t = loader.load((houseMaps?"/walk/house/":"/walk/v4/") + file + ".webp", dirty);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
  const lattice = map("rawashin"),
    office = map("curtain"),
    leaf = map("bougainvillea");
  office.wrapS = office.wrapT = T.RepeatWrapping;

  const linen = new T.MeshStandardMaterial({
    roughness: 0.94,
    map: m.stucco.map,
    normalMap: m.stucco.normalMap,
    normalScale: new T.Vector2(0.13, 0.13),
    side: T.DoubleSide,
  });

  // A clipped flower spray on each side of a corner, rooted in a stone bed.
  // The cards stay fixed in world space, including in the pavement reflection.
  const blossom = new T.MeshLambertMaterial({
    map: leaf,
    alphaTest: 0.38,
    side: T.DoubleSide,
    emissive: 0x71422b,
    emissiveMap: leaf,
  });
  blossom.alphaToCoverage = true;
  const spray = new T.PlaneGeometry(1, 1, 10, 2);
  const p = spray.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    p.setZ(i, 0.095 * Math.cos(p.getX(i) * 5.2) + p.getY(i) * 0.035);
  }
  spray.computeVertexNormals();

  // Window indexes are encoded with a stable choice of instance tint.
  const rawshan = new T.MeshLambertMaterial({ map: lattice });
  rawshan.customProgramCacheKey = () => "hejazi-oak-5";
  rawshan.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.vertexShader =
      "varying float vShutter;\n" +
      shader.vertexShader.replace(
        "#include <uv_vertex>",
        `
        #include <uv_vertex>
        vShutter=.75;
        #ifdef USE_INSTANCING_COLOR
          vec2 tile=floor(instanceColor.rg*2.+.5);
          vMapUv=(tile+vec2(.182,.16)+uv*vec2(.638,.774))/vec2(3.,2.);
          vec3 pivot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
          vShutter=.46+.69*fract(dot(pivot,vec3(.563,.377,.751)));
        #endif
      `,
      );
    shader.fragmentShader =
      "uniform float uNight; varying float vShutter;\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
          // Instance colour indexes the carved bay, not its paint.
          vec3 patina=diffuseColor.rgb;
          float bulbs=smoothstep(.31,.97,patina.r)*smoothstep(.07,.38,patina.r-patina.b);
          // Recess under the carved frame and its projecting top sill.
          vec2 panel=(fract(vMapUv*vec2(3.,2.))-vec2(.182,.16))/vec2(.638,.774);
          vec2 jamb=min(panel,1.-panel);
          diffuseColor.rgb *= .81*(.73+.27*smoothstep(.0,.078,min(jamb.x,jamb.y)))
                                  *(.88+.12*smoothstep(.0,.14,1.-panel.y));
        `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
          outgoingLight+=patina*mix(.23,.097,uNight)
            +vShutter*bulbs*mix(.07,1.13,uNight)*vec3(1.,.39,.086);
          #include <opaque_fragment>
        `,
        );
  };
  // Indexed by column, from the *bottom* row of the image.
  const windowTypes = [0x000000, 0xbc0000, 0xff0000, 0x00bc00, 0xbcbc00, 0xffbc00];

  // Window lights and room contents stay behind the outer reflective coating.
  const curtain = new T.MeshStandardMaterial({ map: office, metalness: 0.33, roughness: 0.19 });
  curtain.customProgramCacheKey = () => "glass-office-5";
  curtain.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <uv_vertex>",
      `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        float side=step(.9,abs(normal.x));
        vec2 base=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;
        float offset=floor(17.99*fract(dot(floor(base+.5),vec2(.3278,.5839))+side*.368));
        float first=floor(instanceMatrix[3].y/3.08+offset);
        float cols=max(1.,floor(mix(span.x,span.z,side)/1.31+.5));
        float rows=max(1.,floor(span.y/3.08+.5));
        vMapUv = (vec2(offset,first)+uv*vec2(cols,rows))/vec2(18.,8.);
      #endif
    `,
    );
    shader.fragmentShader =
      `uniform float uNight;
       // Eight photographed storeys have different slab-to-slab heights.
       float sill(int i) {
         if(i<=0)return .0;
         if(i==1)return .117;
         if(i==2)return .225;
         if(i==3)return .339;
         if(i==4)return .46;
         if(i==5)return .585;
         if(i==6)return .719;
         if(i==7)return .858;
         return 1.;
       }
      ` +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
          vec2 paneCoord=vMapUv*vec2(18.,8.);
          vec2 local=fract(paneCoord);
          int story=int(floor(fract(vMapUv.y)*8.));
          vec2 windowUV=vec2(vMapUv.x,floor(vMapUv.y)+mix(sill(story),sill(story+1),local.y));
          vec3 room=texture2D(map,windowUV,-.16).rgb;
          float light=smoothstep(.025,.26,room.r-room.b*.76);
          float grey=dot(room,vec3(.29,.56,.15));
          vec3 glazing=mix(mix(vec3(grey),room,.47),room,light);
          diffuseColor.rgb *= glazing;
        `,
        )
        .replace(
          "#include <color_fragment>",
          `
          vec3 tint=mix(vec3(.5,.64,.78),vColor.rgb*2.,.47);
          diffuseColor.rgb *= mix(vec3(.38),vec3(.16),uNight)*tint;
        `,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `
          #include <roughnessmap_fragment>
          float pane=fract(dot(floor(paneCoord),vec2(.371,.647)));
          roughnessFactor=.102+.091*pane;
        `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
          float rim=1.-abs(dot(normalize(vViewPosition),normal));
          float shade=mix(.49,1.,smoothstep(.0,.2,1.-local.y));
          vec2 reveal=min(local,1.-local);
          float rimWidth=max(.01,length(fwidth(paneCoord)));
          float frame=smoothstep(.0,.057+rimWidth,min(reveal.x,reveal.y));
          shade*=mix(1.,.73+.27*frame,1.-smoothstep(.03,.3,rimWidth));
          float quiet=.38+.62*smoothstep(.12,.58,pane);
          float inside=mix(.32,.64,uNight)*(1.-rim*rim*.74);
          outgoingLight *= mix(.93,.65,uNight);
          outgoingLight += glazing*tint*inside*(.74+.37*pane)
            + glazing*light*quiet*shade*mix(.33,1.28,uNight);
          #include <opaque_fragment>
        `,
        );
  };
  // Polished low-iron glass. Keep the room legible at eye level then pick up
  // more of the reflected environment as the viewer passes the window.
  m.glass.opacity = 0.072;
  m.glass.roughness = 0.056;
  m.glass.metalness = 0.76;
  m.glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float grazing = 1.-abs(dot(normalize(vViewPosition),normal));
      // Low-iron, double-surface reflection at glancing angles.
      float f=.04+.96*pow(grazing,5.);
      diffuseColor.a=min(.43,opacity+.20*grazing*grazing+.34*f);
      outgoingLight+=vec3(.095,.125,.145)*f;
      #include <opaque_fragment>
    `,
    );
  };
  // Enamel with a precise reveal at the perimeter and soft pools of light
  // below the small downlights. Keep the artwork on the separate mark mesh.
  const panel = m.signage;
  panel.customProgramCacheKey = () => "lacquer-4";
  panel.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night;
    shader.vertexShader =
      "varying vec3 vPanel;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
      vPanel=(instanceMatrix*vec4(position,1.)).xyz;
      #else
      vPanel=position;
      #endif
    `,
      );
    shader.fragmentShader =
      "varying vec3 vPanel; uniform float uNight;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float drop=clamp((5.16-vPanel.y)/1.86,0.,1.);
      float cone=abs(fract((vPanel.x+.83)/1.66)-.5);
      float fill=exp(-pow(cone/(.125+drop*.5),2.))*exp(-drop*2.);
      float sheen=abs(dot(normal,normalize(vViewPosition)));
      float grain=fract(sin(dot(floor(vPanel.xy*85.),vec2(21.34,42.38)))*8545.32);
      grain=mix(grain,.5,smoothstep(.004,.017,length(fwidth(vPanel.xy))));
      vec3 paint=diffuseColor.rgb*(.49+.25*drop+.031*grain);
      outgoingLight = paint + min(outgoingLight*.24,diffuseColor.rgb*.39+.014)
        + fill*vec3(1.,.71,.4)*(.066+diffuseColor.rgb*.41)*(.33+uNight)
        + pow(1.-sheen,4.)*vec3(.13,.096,.07);
      #include <opaque_fragment>
    `,
      );
  };
  return Object.assign(m, { linen, curtain, rawshan, windowTypes, blossom, spray });
}
export type Finishes = ReturnType<typeof detailing>;
