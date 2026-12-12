export const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`

export const fragment = `#version 300 es
precision highp float;
uniform float resolution;
uniform vec2 angle;
uniform vec4 drift, oWave, gWave;
uniform float centerOpacity, edgeOpacity, highlights, wobble;
uniform float iridescence, hueShift, colorBands, filmFlow;
uniform float filmTime, centerFlow, swirlSize, fineDetail;
uniform float lightAngle, fillLight, reflectionBand, rimShade;
uniform float bubbleSize, bubbleOrbit, bubbleDrift;
out vec4 color;

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

vec3 leftLetter(vec3 p) {
  return p - vec3(-1.055 + .03 * drift.z, .114 * drift.x, .05 * drift.w);
}

vec3 rightLetter(vec3 p) {
  p -= vec3(1.055 - .026 * drift.z, .097 * drift.y, -.05 * drift.w);
  p.xy = turn(.074 * drift.w - .044) * p.xy;
  return p;
}

float weld(float a, float b, float width) {
  float k = max(width - abs(a - b), 0.);
  return min(a, b) - k * k * .25 / width;
}

// Merge the bowl, stem and tail without closing the g's pinched notch.
float inflatedG(vec3 p) {
  vec3 bulb = p - vec3(-.185, .36, 0.);
  float bowl = length(bulb * vec3(.79, 1., 1.035)) - .634;
  vec3 neck = p - vec3(.595, 0., 0.);
  neck.y -= clamp(neck.y, -.29, .6);
  float stem = length(neck) - .394;

  vec2 q = p.xy - vec2(.235, -.28);
  float bend = q.x < 0. ? length(vec2(min(q.x + .89, 0.), q.y + .372))
             : q.y < 0. ? abs(length(q) - .372) : length(q - vec2(.372, 0.));
  float tail = length(vec2(bend, p.z * .91)) - .338;
  return weld(weld(bowl, stem, .285), tail, .136);
}

vec3 flex(vec3 q, vec4 wave) {
  // Reciprocal scales conserve volume as the bubble goes from tall to wide.
  float stretch = 1. + .085 * wave.x;
  q.y /= stretch;
  q.xz *= sqrt(stretch);

  // Successive shears bend the silhouette and tip the film toward the light.
  q.xy += .08 * wave.yx * q.z;
  q.x += .105 * wave.y * q.y + .09 * wave.z * (q.y * q.y - .25);
  q.y += .095 * wave.w * (q.x * q.x - .25);
  return q;
}

float dist(vec3 p) {
  vec3 o = leftLetter(p);
  vec3 g = rightLetter(p);
  // Leave room for the two membranes to expand toward one another.
  o.x += .04 * wobble;
  g.x -= .04 * wobble;
  float letters = min(length(flex(o, wobble * oWave)) - 1.,
                      inflatedG(flex(g, wobble * gWave * .78)));
  if (bubbleSize == 0.) return letters;

  // Let the pair ride the O's lift, leaving clearance for its wobble.
  vec3 q = mix(p + vec3(1.055, 0., 0.), o, .72 * min(wobble, 1.));
  q.xy = turn(-radians(bubbleOrbit)) * q.xy + vec2(.06, -.06) * wobble;
  vec4 sway = drift * bubbleDrift;
  vec3 beadPos = q - vec3(-.885, .82 + .09 * sway.z, .12);
  vec3 dropPos = q - vec3(-.585 + .046 * sway.x, 1.01 + .085 * sway.w, .31);
  float bead = length(flex(beadPos, vec4(oWave.zw * wobble, 0., 0.))) - .137 * bubbleSize;
  float drop = length(flex(dropPos, vec4(gWave.wz * wobble, 0., 0.))) - .071 * bubbleSize;
  return min(letters, min(bead, drop));
}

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

float roundedBox(vec2 p, vec2 halfSize, float radius) {
  vec2 d = abs(p) - halfSize + radius;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - radius;
}

float windows(vec3 r) {
  vec2 q = turn(-.32) * (r.xy - vec2(-.49, .60));
  float pane = roundedBox(q, vec2(.285, .115), .086);
  float glint = length(q - vec2(.377, -.021)) - .052;
  float fill = roundedBox(r.xy - vec2(.83, .15), vec2(.038, .29), .038);
  return smoothstep(-.15, .4, r.z) * (
    .8 * (1. - smoothstep(-.035, .042, min(pane, glint))) +
    .42 * (1. - smoothstep(-.02, .026, fill)) +
    .22 * exp(-5. * length(q))
  );
}

// The twist and its slope vanish at the boundary, so neighboring currents
// can turn in opposite directions.
vec2 eddy(vec3 p, float time) {
  vec2 uv = p.xy + .11 * sin(4. * p.yx + p.z + vec2(time, -time));
  vec2 d = fract(uv) - .5;
  float falloff = max(0., 1. - 4. * dot(d, d));
  float seed = dot(floor(uv), vec2(2.37, 4.13));
  float spin = 4.6 * cos(seed) + 1.5 * sin(time + seed);
  return turn(spin * falloff * falloff) * d - d;
}

float soapFlow(vec3 q) {
  // Trace the draining film back through broad currents and smaller eddies.
  float t = .24 * filmTime;
  q /= swirlSize;
  q.y += .12 * t;
  float start = q.y;
  q += .16 * sin(3.2 * q.yzx + 1.8 * q.zxy + vec3(t, -.7 * t, .5 * t));
  q.xy += 1.16 * eddy(q / 1.16 + vec3(.32, .48, .8), t);
  q.xy += .55 * eddy(q / .55 + vec3(.71, .36, .3), -.84 * t);

  vec3 small = q;
  small += .046 * sin(12. * q.zxy + 8. * q.yzx - t);
  small.xy += .23 * eddy(small / .23 + .39, 1.1 * t);
  small.xy += .105 * eddy(small / .105 + .63, -.91 * t);
  return q.y - start + .68 * fineDetail * (small.y - q.y);
}

vec4 shadeBubble(vec3 p, vec3 n, float ao) {
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float edge = 1. - clamp(n.z, 0., 1.);
  // The face transmits the background. Color builds at grazing angles.
  float rim = smoothstep(.04, .58, edge);
  vec3 q = p.x < 0. ? flex(leftLetter(p), wobble * oWave)
                    : flex(rightLetter(p), wobble * gWave * .78) + vec3(3.1, 0., 1.7);
  float flow = filmFlow > 0. ? soapFlow(q) : 0.;
  float veil = centerFlow * (1. - rim) * smoothstep(0., .3, filmFlow);
  float coverage = rim + veil;
  float amount = smoothstep(0., .8, filmFlow) * coverage;
  float thickness = mix(10. * edge + 3.7 * n.y + 1.85 * n.x,
                        5. * edge + 6. * q.y + n.x, amount);
  thickness = colorBands * thickness + 9. * filmFlow * flow * coverage + radians(hueShift);
  vec3 pearl = .52 + .43 * cos(thickness + vec3(.1, 2.25, 4.25));
  float fringe = sin(2. * thickness + 3. * flow);
  pearl = min(vec3(1.), pearl * (1. + amount * .18 * fringe));
  float colorStrength = smoothstep(0., .8, iridescence);
  vec3 base = mix(vec3(1. - .32 * edge), vec3(.32, .6, .98), colorStrength);
  float tint = iridescence * mix(.18, .98, coverage);
  vec3 film = mix(base, pearl, min(1., tint));

  // Broken crescent reflections follow the curvature of the thin shell.
  mat2 light = turn(-radians(lightAngle));
  r.xy = light * r.xy;
  float side = dot(light * n.xy, vec2(-.6, .8));
  float highlight = windows(r) + fillLight * windows(vec3(-r.xy, r.z));
  float arc = (edge - .46) / .085;
  float glint = (edge - .71) / .054;
  highlight += reflectionBand * (
    exp(-arc * arc) * smoothstep(.46, .8, side) +
    exp(-glint * glint) * smoothstep(.22, .93, -side)
  );
  highlight *= highlights;
  vec3 reflection = mix(vec3(1.), vec3(.96, .99, 1.), colorStrength);
  film = mix(film, reflection, min(1., highlight * 1.6));
  film *= (1. - rimShade * smoothstep(.74, .99, edge)) * mix(1., ao, .5);
  float opacity = centerOpacity + edgeOpacity * edge * (.3 + .7 * edge);
  opacity += veil * min(centerOpacity, .1) * (1.6 - .75 * fringe);
  float alpha = clamp(opacity + .37 * highlight, 0., 1.);
  return vec4(film * alpha, alpha);
}

vec4 trace(vec3 p, vec3 ray, mat3 view) {
  float travel = 0.;
  // Deformation can overestimate the safe step, so shorten it for tracing only.
  float stepScale = 1. / (1. + .34 * wobble);
  for (int i = 0; i < 72; i++) {
    float hit = dist(p);
    if (hit < .00035) {
      vec3 n = normal(p);
      return shadeBubble(p, view * n, occlusion(p, n));
    }
    travel += hit * stepScale;
    if (travel > 5.) break;
    p += ray * (hit * stepScale);
  }
  return vec4(0.);
}

float floorShadow(vec2 uv) {
  vec2 q = vec2(abs(uv.x) - 1.03 * abs(cos(angle.x)), uv.y + 1.39);
  float lift = uv.x * cos(angle.x) < 0. ? drift.x : drift.y;
  q /= vec2(.66, .087) * (1. + .09 * lift);
  return (.095 - .027 * lift) * exp(-dot(q, q));
}

void main() {
  const float projectedHeight = 2.12;
  vec2 uv = (gl_FragCoord.xy / resolution - .5) * 2.25 * projectedHeight;
  if (dot(uv, uv) > 6.25) { color = vec4(0.); return; }
  float x = angle.x, y = angle.y;
  mat3 yaw = mat3(cos(x), 0., -sin(x), 0., 1., 0., sin(x), 0., cos(x));
  mat3 pitch = mat3(1., 0., 0., 0., cos(y), sin(y), 0., -sin(y), cos(y));
  mat3 view = pitch * yaw;
  vec3 p = transpose(view) * vec3(uv, 2.5);
  vec3 ray = -transpose(view)[2];
  color = trace(p, ray, view);
  color.a += (1. - color.a) * floorShadow(uv);
}`
