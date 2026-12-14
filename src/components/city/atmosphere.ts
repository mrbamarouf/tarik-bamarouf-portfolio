import * as T from "three";

const noise = `
  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx)*.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)), hash(i+1.),f.x),f.y);
  }
`;

export function seafront(scene: T.Scene) {
  const uniforms = { night: { value: 0 }, time: { value: 0 } };
  function surface(geo: T.BufferGeometry, fragmentShader: string) {
    const mat = new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `
        varying vec3 world;
        void main() {
          world=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }
      `,
      fragmentShader: `
        varying vec3 world;
        uniform float night, time;
        ${noise}
        ${fragmentShader}
      `,
    });
    const mesh = new T.Mesh(geo, mat);
    scene.add(mesh);
    return mesh;
  }
  const sky = surface(
    new T.SphereGeometry(390, 48, 24),
    `
    void main(){
      vec3 dir=normalize(world-cameraPosition);
      float h=max(0.,dir.y);
      vec2 p=dir.xy*vec2(2.3,6.5)+vec2(time*.002,2.);
      float cloud=noise(p)*.55+noise(p*2.1)*.27+noise(p*5.)*.13+noise(p*11.)*.05;
      float light=clamp(dir.x*.5+.53,0.,1.);
      vec3 day=mix(vec3(.99,.936,.898),vec3(.32,.632,.953),pow(clamp(h*1.65,0.,1.),.68));
      day+=vec3(.135,.105,.055)*(light-.42)*2.0;
      vec3 dusk=mix(vec3(.96,.48,.37),vec3(.11,.26,.61),smoothstep(-.05,.135,h+cloud*.065));
      dusk=mix(dusk,vec3(.009,.04,.22),smoothstep(0.,.66,h));
      dusk+=vec3(.09,.106,.26)*(cloud-.5)+step(.9986,hash(floor(dir.xy*560.)))*smoothstep(.2,.75,h)*.48;
      vec3 color=mix(day,dusk,night);
      color += (smoothstep(.48,.93,cloud)-.24)*mix(.082,.117,night);
      color += (hash(gl_FragCoord.xy)-.5)/255.;
      gl_FragColor=vec4(color,1.);
    }`,
  );
  sky.renderOrder = 10;
  sky.material.depthWrite = false;

  const water = surface(
    new T.PlaneGeometry(500, 380),
    `
    void main(){
      vec3 d=normalize(world-cameraPosition);
      vec2 p=world.xz;
      float t=time*.46;
      float q=noise(p*.19+vec2(.0,t*.21));
      vec2 uv=p*vec2(.88,3.5)+q;
      float wave=noise(uv+vec2(t,-t))*.53+noise(uv*2.4-vec2(.6*t,t))*.28+noise(uv*5.2+t)*.19;
      float shallow=smoothstep(.01,.38,-d.y);
      float caustic=smoothstep(.47,.9,q+wave*.45);
      vec3 col=mix(vec3(.18,.46,.69),vec3(.01,.76,.78),shallow*caustic);
      col=mix(col, mix(vec3(.022,.075,.23),vec3(.01,.46,.58),caustic*shallow),night);
      col*=.5+wave;
      vec3 haze=mix(vec3(.82,.92,1.),vec3(.23,.28,.62),night);
      col=mix(col,haze, .48 * exp(-abs(d.y)*15.));
      float glint=pow(max(0.,dot(d.xz,normalize(vec2(.6,-1.)))),20.);
      float speck=smoothstep(.713,.866,wave+glint*.045);
      col+=speck*(.33+glint*1.6)*vec3(.93,1.,1.);
      float band=pow(max(0.,sin((d.x+wave*.038)*96.)),10.)*noise(uv+time*.12);
      col+=vec3(1.,.64,.25)*band*exp(-abs(d.y)*5.)*(night*1.65+.14);
      col+=vec3(.65,.86,1.)*pow(1.-min(1.,abs(d.x-.38+(.5-wave)*.15)),90.)*.72;
      gl_FragColor=vec4(col,1.);
    }`,
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.7, -77);

  // Fountain mist follows an expanding ballistic plume and disperses toward the bay.
  const jet = new T.BufferGeometry();
  const points = [];
  for (let i = 0; i < 1650; i++) points.push(Math.random(), Math.random(), Math.random());
  jet.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const spray = new T.Points(
    jet,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float time;
      varying float fade;
      void main(){
        float age=fract(position.y+time*.115);
        float y=age*(1.-age)*4.;
        float radius=(.16+age*age*3.)*position.z;
        vec3 p=vec3(55.+cos(position.x*6.28)*radius+1.1*y, y*(15.8+position.z*1.25)-.7,-109.+sin(position.x*6.28)*radius);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=(1.45+position.x*4.2)*148./gl_Position.w;
        fade=(1.-age*.87)*.53;
      }`,
      fragmentShader: `varying float fade; void main(){
       gl_FragColor=vec4(.98,.99,1.,fade*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
    }`,
    }),
  );
  spray.frustumCulled = false;
  scene.add(spray);
  return uniforms;
}
