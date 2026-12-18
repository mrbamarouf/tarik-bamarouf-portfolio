import * as T from "three";
import { marina } from "./waterfront";

// A seamless, mipmapped tile shared by both draws. RG holds the surface slopes,
// B the low-frequency height field. No render target or second scene traversal.
function waveTile() {
  const n = 256,
    length = n * n;
  const tile = new Uint8Array(4 * length);
  const shape = new Float32Array(length);
  const slopeX = new Float32Array(length);
  const slopeZ = new Float32Array(length);
  let seed = 10721;
  for (let freq = 4; freq <= 128; freq *= 2) {
    const patch = new Float32Array(freq * freq);
    for (let j = 0; j < patch.length; j++) {
      seed = Math.imul(1664525, seed) + 1013904223;
      patch[j] = (seed >>> 0) / 2147483648 - 1;
    }
    const size = n / freq,
      mask = freq - 1;
    const energy = Math.pow(4 / freq, 0.72);
    for (let y = 0; y < n; y++) {
      const b = Math.floor(y / size);
      const ty = y / size - b,
        v = ty * ty * (3 - 2 * ty);
      const row = b * freq,
        next = ((b + 1) & mask) * freq;
      for (let x = 0; x < n; x++) {
        const a = Math.floor(x / size),
          c = (a + 1) & mask;
        const tx = x / size - a,
          u = tx * tx * (3 - 2 * tx);
        const p = patch[row + a],
          q = patch[row + c],
          r = patch[next + a],
          s = patch[next + c];
        const dx = q - p,
          dz = r - p,
          cross = s - q - dz;
        const i = y * n + x;
        shape[i] += (p + u * dx + v * (dz + u * cross)) * energy;
        slopeX[i] += 6 * tx * (1 - tx) * (dx + v * cross);
        slopeZ[i] += 6 * ty * (1 - ty) * (dz + u * cross);
      }
    }
  }
  const pack = (x: number) => Math.min(255, Math.max(0, 128 + x));
  for (let i = 0; i < length; i++) {
    tile[i * 4] = pack(slopeX[i] * 24);
    tile[i * 4 + 1] = pack(slopeZ[i] * 24);
    tile[i * 4 + 2] = pack(shape[i] * 80);
    tile[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(tile, n, n);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const shared = /* glsl */ `
  uniform sampler2D field;
  uniform float time, night, clouds, rain, flash, moonPhase;
  uniform vec3 sun, moon;
  varying vec3 world;
  float hash(vec2 p){
    vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float western(vec2 dir){
    return pow(max(dot(dir,normalize(sun.xz)),0.), 3.);
  }
  vec3 air(float h, float west) {
    h = max(0.,h);
    vec3 day = mix(vec3(.155,.412,.690), vec3(.746,.854,.894), exp(-h*3.8));
    day = mix(day,vec3(1.,.852,.638),(.34+.66*west)*exp(-h*6.));
    vec3 dusk = mix(vec3(.012,.032,.094), vec3(.208,.355,.602), exp(-h*5.4));
    dusk = mix(dusk, vec3(.978,.486,.357), (.16+.68*west)*exp(-h*14.));
    vec3 overcast=mix(vec3(.48,.55,.59),vec3(.063,.094,.157),night);
    return mix(mix(day,dusk,night),overcast,clouds*.78);
  }
  vec4 display(vec3 color) {
    color += (hash(gl_FragCoord.xy) - .5) / 255.;
    return sRGBTransferEOTF(vec4(max(color,0.),1.));
  }
  // Fixed azimuth places the far shore and its reflected lamps on the same bearing.
  float lamps(float angle) {
    float u=angle*83.;
    float seed=hash(vec2(floor(u),19.));
    return smoothstep(.51,.98,seed) * (1.-smoothstep(.009,.30,abs(fract(u)-(.19+.65*seed))));
  }
`;

const skyShader = /* glsl */ `
  void main() {
    vec3 dir = normalize(world-cameraPosition);
    float h = max(0.,dir.y), west = western(normalize(dir.xz));
    vec3 col = air(h, west);
    // Two winds shear the higher, thinner clouds over the marine layer.
    vec2 p = dir.xz * vec2(.31,.6) / (h+.096);
    vec2 wind = time * vec2(.00097, .00032);
    float low = texture2D(field,p*.43+wind).b;
    float fine = texture2D(field,p*1.46+wind*2.38+low*.11).b;
    float veil = texture2D(field,p*4.2-wind+fine*.09).b;
    float density = .55*low + .31*fine + .14*veil;
    float cloud = smoothstep(mix(.53,.16,clouds),mix(.77,.51,clouds),density)*smoothstep(.008,.093,h);
    float ray = max(0.,dot(dir,normalize(sun)));
    float rim = pow(ray,12.);
    vec3 litDay = mix(vec3(.793,.818,.85),vec3(1.,.985,.932),clamp(.55+rim+veil-density,0.,1.));
    vec3 litNight = mix(vec3(.043,.075,.152),vec3(.775,.384,.280),
                         (.22+.78*west)*exp(-h*8.)*(1.08+fine-density));
    vec3 stormCloud=mix(vec3(.36,.43,.49),vec3(.075,.10,.15),night);
    col = mix(col,mix(mix(litDay,litNight,night),stormCloud,rain*.8),cloud*mix(.83,.94,clouds));
    float radius = length(dir-normalize(sun));
    col += (1.-night) * vec3(1.,.8,.52) * (1.-.93*cloud)*(1.-clouds*.63) *
      (.195*rim + .32*exp(-radius*15.) + .58*exp(-radius*89.) + (1.-smoothstep(.007,.011,radius)));
    // The moon disc shares the sky's cloud occlusion and approximate lunar phase.
    vec3 moonDir=normalize(moon);
    vec3 east=normalize(cross(vec3(0.,1.,0.),moonDir));
    vec3 north=normalize(cross(moonDir,east));
    vec2 lunar=vec2(dot(dir-moonDir,east),dot(dir-moonDir,north))/.014;
    float moonDist=length(lunar),disc=1.-smoothstep(.94,1.04,moonDist);
    float sphereZ=sqrt(max(0.,1.-dot(lunar,lunar)));
    float phase=moonPhase*6.2831853;
    float lit=smoothstep(-.10,.13,sin(phase)*lunar.x-cos(phase)*sphereZ);
    float occlusion=(1.-cloud*.94)*(1.-clouds*.77);
    float albedo=.81+.19*texture2D(field,lunar*.47+.5).b;
    col+=night*occlusion*vec3(.83,.9,1.)*(disc*(.05+lit*.85)*albedo+.17*exp(-moonDist*.88));
    // One distant diffuse pulse. No full-screen white flash.
    col+=vec3(.35,.46,.68)*flash*(.12+.55*cloud)*pow(max(0.,dot(dir,normalize(vec3(-.5,.28,-.8)))),3.);
    if(flash>.015 && dir.z<-.1){
      // A narrow broken channel behind the distant cloud bank, on the same
      // world bearing for every district. The pulse is deliberately muted.
      float angle=atan(dir.x,-dir.z), height=dir.y;
      float zig=.016*sin(height*119.)+.009*sin(height*217.+1.);
      float distance=abs(angle+.48-zig);
      float mask=smoothstep(.025,.08,height)*(1.-smoothstep(.21,.31,height));
      float bolt=(1.-smoothstep(.001,.005,distance))+.18*exp(-distance*38.);
      col+=vec3(.70,.78,1.)*bolt*mask*flash*.24*(1.-cloud*.4);
    }
    if (dir.y<.12) {
      float angle = atan(-dir.x,-dir.z);
      float harbor = smoothstep(.15,.55,angle)*(1.-smoothstep(1.54,2.13,angle));
      float a = angle*178.;
      float seed = hash(vec2(floor(a),5.));
      float lot = hash(vec2(floor(a*2.5),1.));
      float district = .5+.5*cos(16.*angle);
      float tower = pow(seed,11.)*.032*(.23+.77*district);
      float roof = .002 + (.004*seed+.004*lot+tower)*harbor;
      float edge = max(.0003,fwidth(dir.y));
      float silhouette = 1.-smoothstep(roof-edge,roof+edge,dir.y);
      float ridge = (.006+.007*hash(vec2(floor(angle*109.),1.))+.014*district)*harbor;
      float inland = 1.-smoothstep(ridge-edge*2.,ridge+edge*2.,dir.y);
      vec3 far = mix(vec3(.690,.698,.707),vec3(.106,.136,.206),night);
      col = mix(col,far, .25*inland);
      col = mix(col,far,(.33+.23*seed+.16*lot+.15*night)*silhouette);
      float street = lamps(angle)*exp(-abs(dir.y-.0004)*460.);
      float window = step(.83,hash(floor(vec2(a*5.,h*598.))));
      col += night*harbor * vec3(1.,.72,.405) * (1.42*street + window*silhouette*.29*step(.003,h));
    }
    gl_FragColor = display(col);
    #include <colorspace_fragment>
  }
`;

const seaShader = /* glsl */ `
  // Project reflected view rays onto the four hulls. The inverse scale and
  // bearing are baked into zw, so no per-fragment trigonometry is needed.
  uniform vec4 hulls[4];
  vec3 marinaLight(vec3 water, vec2 p, vec3 reflection, float grain) {
    if (p.x > -22. || p.x < -122. || p.y < -210. || p.y > -112.) return water;
    for (int i = 0; i < 4; ++i) {
      vec4 hull = hulls[i];
      vec2 q = p - hull.xy;
      if (dot(q,q) > 38. * 38.) continue;
      mat2 local = mat2(hull.z, hull.w, -hull.w, hull.z);
      vec2 point = local * q;
      float halfWidth = .72 - .36 * smoothstep(1.,3.,point.x);
      float gap = length(point * vec2(.26,1.)) - halfWidth;
      // Contact at the keel, plus the brighter reflected side and windows.
      float contact = 1. - smoothstep(-.12,1.54,gap);
      vec2 dir = normalize(local * reflection.xz);
      float forward = -dot(point,dir);
      float span = 2.88 * abs(dir.y) + .79 * abs(dir.x);
      float across = abs(dot(point,vec2(-dir.y,dir.x))) / span;
      float band = (1. - smoothstep(.66,1.1,across)) * smoothstep(0.,.8,forward)
                 * (1. - smoothstep(9.,30.,forward));
      float h = forward * reflection.y + grain * .7;
      float paint = smoothstep(.03,.38,h) * (1. - smoothstep(.88,1.28,h));
      float cabin = (1. - smoothstep(.04,.41,abs(h - 1.55))) * (1. - smoothstep(.4,.78,across));
      vec3 side = mix(vec3(.80,.86,.88),vec3(.33,.39,.48),night);
      vec3 windows = mix(vec3(.10,.22,.32),vec3(.99,.66,.30),night);
      water = mix(water,side, paint * band * .52);
      water = mix(water,windows,cabin * band * .75);
      water *= 1. - contact * .55;
    }
    return water;
  }
  // A source over the bay reflects towards the eye only in front of its foot.
  float streak(vec2 source,vec2 ray,float distanceToEye,float width) {
    vec2 q=source-cameraPosition.xz;
    float ahead=dot(q,ray);
    float crossTrack=dot(q,vec2(-ray.y,ray.x));
    return (1.-smoothstep(width*.12,width,abs(crossTrack))) *
      smoothstep(0.,8.,ahead-distanceToEye) * smoothstep(.04,.51,distanceToEye/max(1.,ahead));
  }
  void main() {
    vec3 dir = normalize(world-cameraPosition);
    vec2 ray = normalize(dir.xz);
    float d = length(world.xz-cameraPosition.xz);
    vec2 p = world.xz;
    mat2 turn = mat2(.825,.566,-.566,.825);
    // Crossed wave trains. The prefiltered slope field averages towards zero
    // as the footprint grows at grazing angles, avoiding the moire of wave grids.
    vec3 swellField = texture2D(field,p*vec2(.017,.011)+time*vec2(.006,-.003)).rgb-.5;
    vec2 swell = swellField.xy;
    vec2 chop = texture2D(field,turn*p*vec2(.063,.124)+time*vec2(.017,.029)+swell*.022).rg-.5;
    vec2 ripple = texture2D(field,p*vec2(.255,.167)+time*vec2(-.053,.021)+chop*.015).rg-.5;
    // Keep a little capillary detail beneath the highly anisotropic grazing footprint.
    vec2 capillary = texture2D(field,p*vec2(.42,.39)+time*vec2(-.011,.008),-1.).rg-.5;
    capillary*=1.-smoothstep(16.,78.,d);
    vec2 slope = .16*swell + .26*(chop*turn) + .16*ripple + .11*capillary;
    vec3 normal = normalize(vec3(slope.x,1.,slope.y));
    vec3 reflected = reflect(dir,normal);
    float elevation = max(0.,reflected.y);
    float west = western(ray);
    float facing = clamp(dot(normal,-dir),0.,1.);
    float fresnel = .024+.88*pow(1.-facing,4.);
    float clearWater = (1. - smoothstep(9.,47.,d)) * (.63 + .52 * swellField.b);
    vec3 daylight = mix(vec3(.015,.206,.325),vec3(.038,.451,.474),clearWater);
    vec3 deep = mix(daylight,vec3(.006,.045,.094),night);
    vec3 sky = air(elevation,west)*vec3(.72,.88,.98);
    float occlusion = smoothstep(-.08,.07,reflected.y);
    vec3 color = mix(deep,sky,fresnel*(.21+.74*occlusion));
    float angular = length(reflected-normalize(sun));
    float glare = (exp(-angular*13.)*.9 + exp(-angular*65.)*9.)*(1.-clouds*.89);
    float sparkle=1.-smoothstep(.009,.026+min(.04,fwidth(angular)),angular);
    color += (1.-night)*vec3(1.,.81,.50)*(glare+.67*sparkle)*occlusion;
    float angle = atan(-ray.x,-ray.y) + dot(slope,ray.yx)*.34;
    float glitter = smoothstep(-.115,.093,reflected.y) * (1.-smoothstep(.21,.6,reflected.y));
    vec2 drift = normalize(ray+vec2(ray.y,-ray.x)*dot(slope,ray.yx)*.57);
    float fountain = streak(vec2(-242.,-284.),drift,d,8.5);
    float baseFoam = exp(-pow(length(p-vec2(-242.,-284.))/7.0,2.));
    float mosque = streak(vec2(-88.,-241.),drift,d,17.);
    float sail = streak(vec2(-61.,-195.),drift,d,5.1);
    float shore = lamps(angle)*smoothstep(.2,.6,angle)*(1.-smoothstep(1.54,2.13,angle));
    vec3 lights = vec3(1.,.657,.316) * (.47*shore*smoothstep(12.,61.,d)+.43*mosque+.36*sail)
      + vec3(.97,.91,.82)*fountain*.85;
    color += lights * glitter * night * (.48+.65*smoothstep(-.19,.17,capillary.y));
    // Thin broken highlights across the crests, with white spray reflected
    // at the fountain foot even before the evening uplights switch on.
    float crest = smoothstep(.05,.28,dot(chop,vec2(.62,.78)) + capillary.x * .6);
    color += (1. - night) * vec3(.63,.84,.97) * (.19 * crest * fresnel + .32 * glitter * fountain);
    color += vec3(.57,.67,.71)*baseFoam*(.16+.30*crest+.17*night);
    color = marinaLight(color,p,reflected,ripple.y);
    vec3 haze = mix(vec3(.586,.655,.694),vec3(.095,.153,.252),night);
    color = mix(color,haze,.83*smoothstep(41.,249.,d));
    color=mix(color,color*vec3(.69,.79,.88),clouds*.48);
    color+=flash*vec3(.035,.048,.075)*fresnel;
    gl_FragColor = display(color);
    #include <colorspace_fragment>
  }
`;

// King Fahd's Fountain: a single monumental high-pressure seawater jet.
// A vertical, world-anchored translucent plume has continuous water density
// (not disconnected dots), turbulent flow, a spreading summit and falling
// windblown mist. Both day and night use the existing shared noise tile.
// The 312 m landmark is visually scaled to this stylised coastal district.
function fountain(env: { time: T.IUniform<number>; night: T.IUniform<number> }, field: T.Texture) {
  const root = new T.Group();
  root.position.set(-242, -.66, -284);
  const jet = new T.Mesh(
    new T.PlaneGeometry(64, 136),
    new T.ShaderMaterial({
      uniforms: { ...env, field: { value: field } },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 v;
        void main(){
          v=uv;
          // Orient toward the camera on the horizontal axis, retaining the
          // world-space vertical and jet foot regardless of walking angle.
          vec3 base = (modelMatrix * vec4(0.,0.,0.,1.)).xyz;
          vec3 towards = normalize(vec3(cameraPosition.x-base.x,0.,cameraPosition.z-base.z));
          vec3 across = vec3(towards.z,0.,-towards.x);
          vec3 world = base+across*position.x+vec3(0.,position.y,0.);
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float time, night;
        uniform sampler2D field;
        varying vec2 v;
        void main(){
          float x=(v.x-.46)*64.;
          float h=v.y*136.;
          float y=h/124.;
          float flow = texture2D(field,vec2(x*.087,y*1.8-time*.19)).b;
          float fine = texture2D(field,vec2(x*.23,y*7.2-time*.48)).b;
          float eddy = texture2D(field,vec2(x*.044,y*2.4-time*.073)).b;
          float bend=1.9*y*y+3.1*pow(max(y,0.),5.)+1.30*(eddy-.5)*y;
          float summit=1.-smoothstep(.84,1.016,y+(fine-.5)*.022);
          float radius=(1.19+3.40*y+5.05*pow(y,3.1))*
            (1.-.50*smoothstep(.88,1.01,y));
          float t=(x-bend)/max(.2,radius);
          float body=1.-smoothstep(.39,1.15,abs(t)+(fine-.5)*.5);
          float turbulent=clamp(.80+.48*flow+.40*(fine-.5),.40,1.);
          float continuous=body*turbulent*summit;
          float halo=exp(-pow(abs(x-bend)/(1.0+radius*1.7),2.));
          float spray=halo*(.10+.18*y)*smoothstep(.08,.45,y)*summit;
          // Fine descending water is dissipated by wind, rather than a
          // second jet or a sharply edged conical silhouette.
          float wing=6.1+13.4*(1.-y);
          float cloud=exp(-pow(abs(x-bend-wing)/(3.1+4.8*(1.-y)),2.));
          cloud*=smoothstep(.20,.48,y)*(1.-smoothstep(.78,.97,y));
          spray += cloud*(.15+.43*eddy)*(.29+.71*flow);
          float base=exp(-pow(abs(x)/4.6,2.))*exp(-h*.57)*.48;
          float alpha=clamp((continuous+spray+base)*smoothstep(-.002,.009,y),0.,.995);
          if(alpha<.009) discard;
          float diffuse=clamp(.44+.62*flow+.18*fine-.12*clamp(t,-1.,1.),0.,1.);
          vec3 day=mix(vec3(.77,.84,.89),vec3(1.,.995,.972),diffuse);
          vec3 lit=mix(vec3(1.,.94,.81),vec3(.90,.95,1.),smoothstep(.06,.85,y));
          lit*=.82+.18*diffuse;
          gl_FragColor=sRGBTransferEOTF(vec4(mix(day,lit,night),alpha));
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  jet.position.y=68;
  // Shader rotates the plane; account for its actual three-dimensional bounds.
  jet.geometry.boundingSphere=new T.Sphere(new T.Vector3(),77);
  root.add(jet);
  // Low offshore fountain platform, not a decorative pedestal or extra jets.
  const foot = new T.Mesh(
    new T.CylinderGeometry(3.45,4.5,.76,20),
    new T.MeshBasicMaterial({color:0x777b79}),
  );
  foot.position.y=.20;
  root.add(foot);
  return root;
}

export function createCoast(scene: T.Scene, seaside = true) {
  const field = waveTile();
  const env = { night: { value: 0 }, time: { value: 0 }, clouds:{value:0},rain:{value:0},flash:{value:0},sun:{value:new T.Vector3(-.882,.206,-.424)},moon:{value:new T.Vector3(.3,.55,-.7)},moonPhase:{value:.5} };
  if (seaside) scene.add(fountain(env, field));
  // Mirror the marina group at (-46, -231), rotated through half a turn.
  const hulls = marina.map(
    ([x, z, size, angle]) =>
      new T.Vector4(-46 - x, -231 - z, -Math.cos(angle) / size, -Math.sin(angle) / size),
  );
  const uniforms = { ...env, field: { value: field }, hulls: { value: hulls } };
  function surface(geometry: T.BufferGeometry, shader: string, sky = false) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        side: sky ? T.BackSide : T.FrontSide,
        depthWrite: !sky,
        vertexShader: /* glsl */ `
        varying vec3 world;
        void main(){
          world = (modelMatrix*vec4(position,1.)).xyz;
          gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
          ${sky ? "gl_Position.z = gl_Position.w;" : ""}
        }
      `,
        fragmentShader: shared + shader,
      }),
    );
    // Opaque buildings and paving can reject the sky and sea at the depth test.
    mesh.renderOrder = sky ? 10 : 9;
    scene.add(mesh);
    return mesh;
  }
  // The forecourt uses a warmer blue-hour exposure while preserving the
  // existing city sky shader and its shared solar/lunar weather state.
  const arrivalSky = skyShader.replace("vec3 col = air(h, west);", "vec3 col = air(h, west); col = mix(col, mix(vec3(.062,.155,.34),vec3(.27,.41,.63),exp(-h*4.2)), night*.73);")
    .replace("vec3(.043,.075,.152)","vec3(.088,.158,.32)");
  const sky = surface(new T.SphereGeometry(390, 48, 24), seaside ? skyShader : arrivalSky, true);
  if (seaside) {
    const sea = surface(new T.PlaneGeometry(1150, 1150), seaShader);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -0.66, -175);
  }
  sky.material.addEventListener("dispose", () => field.dispose());
  return { sky, env };
}
