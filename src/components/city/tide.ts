// One small water surface for the harbour. Its UVs share the photographed
// shoreline's frame of reference, including the portrait art direction.
let surface: HTMLCanvasElement | undefined;
// One shader pair per context, independent of the season, size and exposure.
// Release it after leaving the waterfront. Re-entry never queues a second loop.
let pipeline: ReturnType<typeof compileWater>;
let release = 0;
const vertex = `#version 300 es
  uniform float time;
  uniform vec2 origin;
  out vec2 uv;
  out vec2 slope;
  void main() {
    // 96 x 48 quads. Generate the grid without a per-frame vertex upload.
    const vec2 corner[6] = vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
    int i = gl_VertexID / 6;
    vec2 p = (vec2(i % 96, i / 96) + corner[gl_VertexID % 6]) / vec2(96,48);
    uv = mix(origin, vec2(1), p);
    vec3 phase = vec3(p.y*74. + p.x*9. - time*1.8,
                      p.y*47. - p.x*23. + time*1.15,
                      p.y*128. + 4.*sin(p.x*21.) - time*2.4);
    vec3 swell = sin(phase);
    float height = dot(swell,vec3(.45,.36,.19));
    slope = vec2(swell.y + .35*swell.z, height);
    float lift = height * .004 * smoothstep(0.,.4,p.y) * (1.-p.y);
    gl_Position = vec4(2.*p.x-1., 1.-2.*(p.y+lift), .09*height, 1.);
  }`;
const fragment = `#version 300 es
  precision highp float;
  uniform sampler2D photo;
  uniform float time;
  in vec2 uv;
  in vec2 slope;
  out vec4 color;
  void main() {
    float ripple = sin(uv.y*620. + 5.*slope.x + uv.x*39. - time*2.15);
    vec2 bend = (slope + vec2(.18,.38)*ripple) * vec2(.0013,.0021);
    vec3 reflection = texture(photo,uv+bend).rgb;
    float gleam = smoothstep(.84,1.1,slope.y+.32*ripple);
    color = vec4(reflection*(1.+.055*ripple)+vec3(.1,.09,.065)*gleam, .9);
  }`;

function compileWater(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!program || !vs || !fs) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.deleteProgram(program);
    return;
  }
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  gl.shaderSource(vs, vertex);
  gl.shaderSource(fs, fragment);
  for (const shader of [vs, fs]) {
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  let linked = false;
  let clock: WebGLUniformLocation | null;
  let origin: WebGLUniformLocation | null;
  return {
    bind(x: number, y: number) {
      if (!linked) {
        if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR))
          return false;
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("Water unavailable");
        origin = gl.getUniformLocation(program, "origin");
        clock = gl.getUniformLocation(program, "time");
        linked = true;
      }
      gl.useProgram(program);
      gl.uniform2f(origin, x, y);
      return true;
    },
    render(time: number) {
      gl.uniform1f(clock, time);
      gl.drawArrays(gl.TRIANGLES, 0, 96 * 48 * 6);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}

export function startTide(
  canvas: HTMLCanvasElement,
  source: HTMLImageElement,
  points: number[][],
  restart: () => void,
) {
  if (!surface) {
    surface = document.createElement("canvas");
    surface.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      pipeline = undefined;
    });
  }
  const el = surface;
  const gl = el.getContext("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl || gl.isContextLost()) return;
  clearTimeout(release);
  const shader = (pipeline ??= compileWater(gl));
  if (!shader) return;
  const texture = gl.createTexture();
  let lostResources = false,
    disposed = false,
    ready = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    el.removeEventListener("webglcontextlost", lost);
    el.removeEventListener("webglcontextrestored", restart);
    el.remove();
    if (lostResources) return;
    gl?.deleteTexture(texture);
    release = window.setTimeout(() => {
      pipeline?.dispose();
      pipeline = undefined;
      el.width = el.height = 1;
    }, 5000);
  }
  function lost(e: Event) {
    e.preventDefault();
    pipeline = undefined;
    lostResources = true;
    el.hidden = true;
  }
  if (!texture) return dispose();
  try {
    const x = Math.min(...points.map((p) => p[0]));
    const y = Math.min(...points.map((p) => p[1]));
    const w = Math.ceil((1 - x) * canvas.width),
      h = Math.ceil((1 - y) * canvas.height);
    if (el.width !== w) el.width = w;
    if (el.height !== h) el.height = h;
    el.setAttribute("aria-hidden", "true");
    el.hidden = false;
    el.className = "tide";
    el.style.width = (1 - x) * 100 + "%";
    el.style.height = (1 - y) * 100 + "%";
    const outline = points.map(
      ([a, b]) => ((a - x) / (1 - x)) * 100 + "% " + ((b - y) / (1 - y)) * 100 + "%",
    );
    el.style.clipPath = "polygon(" + outline.join(",") + ")";
    gl.viewport(0, 0, el.width, el.height);
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restart);
    canvas.before(el);
    return {
      draw(t: number) {
        if (disposed || el.hidden || gl.isContextLost()) return false;
        // Continue the Canvas2D ripples while the GPU is compiling.
        if (!ready) {
          try {
            if (!shader.bind(x, y)) return false;
            gl.bindTexture(gl.TEXTURE_2D, texture);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
            ready = true;
          } catch {
            dispose();
            return false;
          }
        }
        shader.render(t);
        return true;
      },
      dispose,
    };
  } catch {
    dispose();
  }
}
