import { sampleBubble } from './bubble-motion'

const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`

// Each model returns a signed distance and a material. Keeping the same
// orthographic camera and light rig makes the silhouettes comparable.
function fragment(model: string, surface = '') {
  return `#version 300 es
precision highp float;
uniform float resolution;
uniform vec2 angle;
uniform vec4 drift;
out vec4 color;

const float GRAPHITE = 0., SKY = 1.;

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

float box(vec2 d) {
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.);
}

float roundedBox(vec2 p, vec2 halfSize, float radius) {
  return box(abs(p) - halfSize + radius) - radius;
}

float extrude(float outline, float z, float depth, float bevel) {
  return box(vec2(outline, abs(z) - depth) + bevel) - bevel;
}

// Orb's g, centered on the origin. The notch sits between the circular
// bowl and the flat top of the tail.
float letterG(vec3 p) {
  vec2 q = p.xy;
  float radius = q.x > 0. && q.y < 0. ? .72 : .075;
  float outline = roundedBox(q, vec2(1.), radius);
  vec2 bowl = q - vec2(-.36, .36);
  if (bowl.x < 0.) {
    float arc = length(bowl) - .64;
    float notch = bowl.y > 0. ? arc : min(arc, q.y + .28);
    outline = max(outline, notch);
  } else {
    outline = max(outline, -length(q - vec2(-.36, -.28)));
  }
  return extrude(outline, p.z, .44, .095);
}

${model}

float dist(vec3 p) { return model(p).x; }

vec3 normal(vec3 p) {
  vec2 e = vec2(.001, 0.);
  return normalize(vec3(
    dist(p + e.xyy) - dist(p - e.xyy),
    dist(p + e.yxy) - dist(p - e.yxy),
    dist(p + e.yyx) - dist(p - e.yyx)
  ));
}

float occlusion(vec3 p, vec3 n) {
  float shade = 0.;
  for (int i = 1; i <= 4; i++) {
    float span = .032 * float(i * i);
    shade += max(0., 1. - dist(p + n * span) / span);
  }
  return max(.24, 1. - .21 * shade);
}

// Broad key, narrow overhead strip and a cool bounce from the right.
vec3 studio(vec3 p, vec3 n, float material) {
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float key = dot(n, normalize(vec3(-.65, .85, .55)));
  float diffuse = smoothstep(-.65, 1., key);
  float edge = pow(1. - clamp(n.z, 0., 1.), 3.);
  float spot = max(0., dot(r, normalize(vec3(-.62, .9, .18))));
  float strip = exp(-85. * pow(abs(r.y - .87 - .19 * r.x), 2.));
  float bounce = smoothstep(.65, 1., r.x - .32 * r.y);
  if (material == SKY) return vec3(.45, .81, 1.) * (.84 + .16 * diffuse);
  float satin = .049 + .146 * diffuse + .29 * pow(spot, 4.);
  satin += .086 * strip + .115 * bounce + .18 * edge + .055 * p.y;
  return vec3(max(.035, satin)) * vec3(.96, .97, 1.03);
}

vec4 trace(vec3 p, vec3 ray, mat3 view) {
  float travel = 0.;
  for (int i = 0; i < 72; i++) {
    vec2 hit = model(p);
    if (hit.x < .00035) {
      vec3 n = normal(p);
      float ao = occlusion(p, n);
      #ifdef INFLATABLE
        return balloonShade(p, view * n, view, ao);
      #else
      vec3 lit = studio(view * p, view * n, hit.y) * ao;
      float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
      return vec4(lit + (grain - .5) * .014, 1.);
      #endif
    }
    #ifdef MARCH_SCALE
      hit.x *= MARCH_SCALE;
    #endif
    travel += hit.x;
    if (travel > 5.) break;
    p += ray * hit.x;
  }
  return vec4(0.);
}

${surface}

void main() {
  // Match the selected CSS height at the initial angle, then keep the
  // camera scale fixed as the user turns the model.
  vec2 uv = (gl_FragCoord.xy / resolution - .5) * 2.25 * projectedHeight;
  if (dot(uv, uv) > 6.25) { color = vec4(0.); return; }
  float x = angle.x, y = angle.y;
  mat3 yaw = mat3(cos(x), 0., -sin(x), 0., 1., 0., sin(x), 0., cos(x));
  mat3 pitch = mat3(1., 0., 0., 0., cos(y), sin(y), 0., -sin(y), cos(y));
  mat3 view = pitch * yaw;
  vec3 p = transpose(view) * vec3(uv, 2.5);
  vec3 ray = -transpose(view)[2];
  color = ${surface ? 'coat' : 'trace'}(p, ray, view);
  #ifdef INFLATABLE
    color.a += (1. - color.a) * floorShadow(uv);
  #endif
}`
}

export function createStudio(
  canvas: HTMLCanvasElement,
  model: string,
  surface?: string
) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
  const program = gl?.createProgram()
  if (!gl || !program) return null

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment(model, surface)],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Logo shader failed')
    }
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Logo program failed')
  }
  gl.useProgram(program)
  const angle = gl.getUniformLocation(program, 'angle')
  const drift = gl.getUniformLocation(program, 'drift')
  const oWave = gl.getUniformLocation(program, 'oWave')
  const gWave = gl.getUniformLocation(program, 'gWave')
  const filmTime = gl.getUniformLocation(program, 'filmTime')
  const wave = new Float32Array(4)
  const resolution = gl.getUniformLocation(program, 'resolution')
  const locations = new Map<string, WebGLUniformLocation>()
  return {
    setUniforms(values: Record<string, number>) {
      for (const [name, value] of Object.entries(values)) {
        let location = locations.get(name)
        if (!location) {
          const found = gl.getUniformLocation(program, name)
          if (!found) throw new Error(`Unknown logo uniform: ${name}`)
          locations.set(name, found)
          location = found
        }
        gl.uniform1f(location, value)
      }
    },
    draw(yaw: number, pitch: number, size: number, phase: number) {
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = canvas.height = size
        gl.viewport(0, 0, size, size)
      }
      gl.uniform1f(resolution, size)
      gl.uniform2f(angle, yaw, pitch)
      if (oWave && gWave) {
        const time = phase * 0.64
        gl.uniform1f(filmTime, time)
        const left = sampleBubble(time, 0, wave)
        gl.uniform4fv(oWave, wave)
        const right = sampleBubble(time, 1.95, wave)
        gl.uniform4fv(gWave, wave)
        gl.uniform4f(
          drift,
          left,
          right,
          0.62 * Math.cos(0.87 * time) + 0.33 * right,
          0.58 * Math.sin(0.64 * time) - 0.35 * left
        )
      } else if (drift) {
        gl.uniform4f(
          drift,
          Math.sin(phase),
          Math.sin(phase * 0.84 + 2.1),
          Math.cos(phase * 0.67),
          Math.sin(phase * 0.55)
        )
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteProgram(program)
    },
  }
}
