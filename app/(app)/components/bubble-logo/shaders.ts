import { falloff, maxFilmSamples } from './film'
import { maxBubbles } from './trail'

export const maxTouches = 4

export const vertex = `#version 300 es
void main() {
  vec2 corner = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`

export const fragment = `#version 300 es
precision highp float;
uniform vec4 viewport; // Scene origin (bottom left) and units per pixel.
uniform bool picking;
uniform int trailCount;
uniform vec3 trailSpheres[${maxBubbles}];
uniform int filmCount;
uniform vec3 filmSamples[${maxFilmSamples}];
uniform vec4 filmBounds;
vec4 sheet = vec4(0.);
vec4 nearbyBubbles[${maxBubbles}];
int nearbyCount = 0;
mat3 view;
uniform int touchCount;
uniform vec4 contacts[${maxTouches}]; // Model-space point and interaction scale.
uniform vec4 pulses[${maxTouches}];   // Dent depth, wave radius, wave height and glint.
uniform vec4 drift, oWave, gWave;
uniform float entranceProgress;
vec4 entrance = vec4(0.); // O and g offsets, in scene units.
uniform float centerOpacity, edgeOpacity, highlights, wobble;
uniform float iridescence, hueShift, colorBands, filmFlow;
uniform float filmTime, centerFlow, swirlSize, fineDetail;
uniform float lightAngle, fillLight, reflectionBand, rimShade;
uniform float maxBubbleSize, bubbleOrbit, bubbleDrift;
float bubbleSize;
uniform vec3 bubbleFlight[2];
vec3 beadCenter, dropCenter;
vec4 departingBead = vec4(0.), departingDrop = vec4(0.);
out vec4 color;

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

const float halfSpacing = 1.015;

vec3 leftLetter(vec3 p) {
  p.xy -= entrance.xy;
  return p - vec3(-halfSpacing + .04 * drift.z, .114 * drift.x, .05 * drift.w);
}

vec3 rightLetter(vec3 p) {
  p.xy -= entrance.zw;
  p -= vec3(halfSpacing - .035 * drift.z, .097 * drift.y, -.05 * drift.w);
  p.xy = turn(.074 * drift.w - .044) * p.xy;
  return p;
}

float weld(float a, float b, float width) {
  float k = max(width - abs(a - b), 0.);
  return min(a, b) - k * k * .25 / width;
}

float contactWidth() {
  // The film stretches into a wider neck as the bubbles drift together.
  float approach = drift.z - .3 * wobble * (oWave.x + gWave.x);
  return mix(.12, .42, smoothstep(-.65, .8, approach));
}

float bowlDistance(vec3 p) {
  vec3 bulb = p - vec3(-.185, .36, 0.);
  return length(bulb * vec3(.79, 1., 1.035)) - .634;
}

float gDistance(vec3 p, float bowl) {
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

// Blow: inflate the O at the mouth, then transfer the excess into the g.
const vec2 nozzle = vec2(-.46, -1.19);
vec2 radii, squeeze;
float joinWidth, lettering;
mat2 tilt;
vec4 stem;
vec3 remnant;

float pulse(float a, float peak, float b) {
  return smoothstep(a, peak, entranceProgress) * (1. - smoothstep(peak, b, entranceProgress));
}

void inflateLetters() {
  float t = entranceProgress;
  float inflate = smoothstep(0., .25, t);
  float breath = mix(inflate, sqrt(inflate), .6);
  float windup = pulse(.16, .27, .39);
  float transfer = smoothstep(.26, .53, t);
  float bulge = pulse(.25, .39, .54);
  float launch = pulse(.38, .54, .71);
  float rebound = pulse(.54, .71, .86);
  float kick = launch - .32 * rebound;
  radii.x = .13 + 1.27 * breath - .4 * transfer - .05 * kick;
  radii.y = .04 + .96 * transfer + .05 * kick;
  squeeze.x = 1. + .09 * pulse(0., .12, .23) - .05 * windup + .07 * bulge - .045 * kick;
  squeeze.y = 1. - .13 * bulge + .065 * pulse(.4, .56, .72) - .025 * rebound;

  vec2 axis = normalize(vec2(.24, 1.));
  float pull = smoothstep(.15, .31, t);
  float release = smoothstep(.25, .44, t);
  vec2 center = nozzle + axis * (.94 * radii.x * squeeze.x + .32 * pull);
  vec2 settled = mix(vec2(-.08, .18), vec2(-halfSpacing, 0.), transfer);
  center = mix(center, settled, release) - vec2(.045, .07) * kick;

  float gap = .8 * (radii.x + radii.y) * smoothstep(.19, .385, t);
  gap = mix(gap, 2. * halfSpacing, smoothstep(.335, .54, t)) + .09 * kick;
  float lift = .13 * bulge + .17 * kick;
  entrance.xy = center + vec2(halfSpacing, 0.);
  entrance.zw = center + vec2(gap - halfSpacing, lift);
  // Cancel idle drift while the film is still attached.
  entrance.xy -= vec2(.04 * drift.z, .114 * drift.x) * (1. - release);
  entrance.zw -= vec2(-.035 * drift.z, .097 * drift.y) * (1. - release);
  joinWidth = .1 + .13 * breath + .24 * bulge + .15 * launch;
  tilt = turn(-.14 * bulge + .085 * kick);
  lettering = smoothstep(.34, .55, t);

  float pinch = smoothstep(.21, .295, t);
  float retract = smoothstep(.28, .37, t);
  stem = vec4(axis, .12 + .56 * pull, .105 * (1. - pinch));
  remnant = vec3(nozzle - vec2(.08, .19) * retract, .09 * (1. - retract));
}

float inflatingDistance(vec3 p, vec3 o, vec3 g) {
  o.xy *= vec2(squeeze.x, 1. / squeeze.x);
  g.xy = tilt * g.xy * vec2(squeeze.y, 1. / squeeze.y);
  g /= radii.y;
  float right = mix(length(g) - 1., gDistance(g, bowlDistance(g)), lettering) * radii.y;
  float d = weld(length(o) - radii.x, right, joinWidth);
  if (remnant.z > 0.) {
    vec3 q = p - vec3(nozzle, 0.);
    float h = clamp(dot(q.xy, stem.xy), 0., stem.z);
    float thread = length(q - vec3(stem.xy * h, 0.)) - stem.w;
    float bead = length(p - vec3(remnant.xy, 0.)) - remnant.z;
    if (stem.w > .001) d = weld(d, thread, 2.4 * stem.w);
    d = weld(d, bead, .85 * remnant.z);
  }
  return d;
}

vec4 releaseBubble(vec2 uv, vec3 origin, inout vec3 center, vec3 flight, float radius) {
  if (flight.x == 0.) return vec4(0.);
  vec3 away = center + vec3(flight.yz, 0.);
  center = mix(origin, center, flight.x);
  if (distance(uv, (view * away).xy) > 2.5 * radius) return vec4(0.);
  return vec4(away, radius);
}

void placeSmallBubbles(vec2 uv) {
  vec3 origin = vec3(-halfSpacing, 0., 0.) + vec3(entrance.xy, 0.);
  origin -= .72 * min(wobble, 1.) * leftLetter(origin);
  vec4 sway = drift * bubbleDrift;
  mat2 orbit = turn(radians(bubbleOrbit));
  vec2 offset = vec2(.06, -.06) * wobble;
  beadCenter = origin + vec3(orbit * (vec2(-.885, .82 + .09 * sway.z) - offset), .12);
  dropCenter = origin + vec3(orbit * (vec2(-.585 + .046 * sway.x, 1.01 + .085 * sway.w) - offset), .31);
  departingBead = releaseBubble(uv, origin, beadCenter, bubbleFlight[0], .137 * bubbleSize);
  departingDrop = releaseBubble(uv, origin, dropCenter, bubbleFlight[1], .071 * bubbleSize);
}

vec2 settledSurface(vec3 p, vec3 o, vec3 g) {
  // Only the bowl joins the O. Keep the notch and tail clear.
  float bowl = bowlDistance(g);
  float letters = min(gDistance(g, bowl), weld(length(o) - 1., bowl, contactWidth()));
  if (bubbleSize == 0.) return vec2(letters, 1.);

  vec4 beadWave = vec4(oWave.zw * wobble, 0., 0.);
  vec4 dropWave = vec4(gWave.wz * wobble, 0., 0.);
  float bead = length(flex(p - beadCenter, beadWave)) - .137 * bubbleSize;
  float drop = length(flex(p - dropCenter, dropWave)) - .071 * bubbleSize;
  if (departingBead.w > 0.)
    bead = min(bead, length(flex(p - departingBead.xyz, beadWave)) - departingBead.w);
  if (departingDrop.w > 0.)
    drop = min(drop, length(flex(p - departingDrop.xyz, dropWave)) - departingDrop.w);
  float d = weld(weld(letters, bead, .16 * bubbleSize), drop, .09 * bubbleSize);
  float scale = letters <= min(bead, drop) ? 1. : (bead < drop ? .3 : .16) * bubbleSize;
  return vec2(d, scale);
}

vec2 surface(vec3 p) {
  vec3 o = flex(leftLetter(p), wobble * oWave);
  vec3 g = flex(rightLetter(p), wobble * gWave * .78);
  if (entranceProgress >= .86) return settledSurface(p, o, g);
  float forming = inflatingDistance(p, o, g);
  if (entranceProgress < .7) return vec2(forming, 1.);
  vec2 settled = settledSurface(p, o, g);
  settled.x = mix(forming, settled.x, smoothstep(.7, .86, entranceProgress));
  return settled;
}

// Intersect the cursor ray with the letters' midplane (model z = 0).
// The camera is tilted, so the matching view depth varies across the logo.
vec4 onLogoPlane(vec2 center, float radius) {
  float depth = -dot(center, view[2].xy) / view[2].z;
  return vec4(transpose(view) * vec3(center, depth), radius);
}

// While the film is connected, its metaballs share a depth plane. Their
// Gaussian sum along this ray has the same surface and normal as one local
// sphere centered at the weighted mean. Evaluate it once, not per march step.
vec4 filmAt(vec2 uv) {
  const float k = ${falloff.toFixed(1)};
  vec2 center = vec2(0.);
  float density = 0.;
  for (int i = 0; i < filmCount; i++) {
    vec3 bead = filmSamples[i];
    vec2 delta = bead.xy - uv;
    float influence = bead.z * exp(-k * dot(delta, delta));
    density += influence;
    center += influence * delta;
  }
  if (density < .001) return vec4(0.);
  center /= density;
  float radius2 = log(density) / k + dot(center, center);
  return onLogoPlane(uv + center, sqrt(max(0., radius2)));
}

float joinBubble(float d, vec3 p, vec4 bubble) {
  float width = min(1.2 * bubble.w, .2);
  return weld(d, length(p - bubble.xyz) - bubble.w, width);
}

float dist(vec3 p) {
  float d = surface(p).x;
  for (int i = 0; i < touchCount; i++) {
    vec4 pulse = pulses[i];
    if (pulse.x == 0. && pulse.z == 0.) continue;
    vec4 contact = contacts[i];
    float radius = length(p - contact.xyz) / contact.w;
    float front = radius - pulse.y;
    float dent = pulse.x * exp(-10. * radius * radius);
    float ripple = pulse.z * exp(-22. * front * front);
    d += contact.w * (dent - ripple);
  }
  if (sheet.w > 0.) d = joinBubble(d, p, sheet);
  for (int i = 0; i < nearbyCount; i++) {
    d = joinBubble(d, p, nearbyBubbles[i]);
  }
  return d;
}

vec3 normal(vec3 p) {
  vec2 e = vec2(.001, 0.);
  return normalize(vec3(
    dist(p + e.xyy) - dist(p - e.xyy),
    dist(p + e.yxy) - dist(p - e.yxy),
    dist(p + e.yyx) - dist(p - e.yyx)
  ));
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

vec4 shadeBubble(vec3 p, vec3 n) {
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float edge = 1. - clamp(n.z, 0., 1.);
  // The face transmits the background. Color builds at grazing angles.
  float rim = smoothstep(.04, .58, edge);
  // Use the same blend as the surface weld so the two films meet without a cut.
  vec3 o = flex(leftLetter(p), wobble * oWave);
  vec3 g = flex(rightLetter(p), wobble * gWave * .78);
  float delta = length(o) - 1. - bowlDistance(g);
  float blend = clamp(.5 + .5 * delta / contactWidth(), 0., 1.);
  float flow = 0.;
  if (filmFlow > 0.) {
    if (blend < 1.) flow = soapFlow(o);
    if (blend > 0.) flow = mix(flow, soapFlow(g + vec3(3.1, 0., 1.7)), blend);
  }
  float veil = centerFlow * (1. - rim) * smoothstep(0., .3, filmFlow);
  float coverage = rim + veil;
  float amount = smoothstep(0., .8, filmFlow) * coverage;
  float thickness = mix(10. * edge + 3.7 * n.y + 1.85 * n.x,
                        5. * edge + 6. * mix(o.y, g.y, blend) + n.x, amount);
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
  for (int i = 0; i < touchCount; i++) {
    vec4 contact = contacts[i];
    vec3 offset = (p - contact.xyz) / contact.w;
    highlight += .55 * pulses[i].w * exp(-24. * dot(offset, offset));
  }
  highlight *= highlights;
  vec3 reflection = mix(vec3(1.), vec3(.96, .99, 1.), colorStrength);
  film = mix(film, reflection, min(1., highlight * 1.6));
  film *= 1. - rimShade * smoothstep(.74, .99, edge);
  float opacity = centerOpacity + edgeOpacity * edge * (.3 + .7 * edge);
  opacity += veil * min(centerOpacity, .1) * (1.6 - .75 * fringe);
  float alpha = clamp(opacity + .37 * highlight, 0., 1.);
  return vec4(film * alpha, alpha);
}

vec4 trace(vec3 p, vec3 ray) {
  float travel = 0.;
  // Deformation can overestimate the safe step.
  float stepScale = 1. / (1. + .34 * wobble);
  for (int i = 0; i < 72; i++) {
    float hit = dist(p);
    if (hit < .00035) {
      if (picking) return vec4(p / 5. + .5, surface(p).y);
      vec3 n = normal(p);
      return shadeBubble(p, view * n);
    }
    travel += hit * stepScale;
    if (travel > 5.) break;
    p += ray * (hit * stepScale);
  }
  return vec4(0.);
}

void main() {
  vec2 uv = viewport.xy + gl_FragCoord.xy * viewport.zw;
  const float x = .1, y = .055;
  mat3 yaw = mat3(cos(x), 0., -sin(x), 0., 1., 0., sin(x), 0., cos(x));
  mat3 pitch = mat3(1., 0., 0., 0., cos(y), sin(y), 0., -sin(y), cos(y));
  view = pitch * yaw;
  if (entranceProgress < .86) inflateLetters();
  bubbleSize = maxBubbleSize * clamp((entranceProgress - .8) / .16, 0., 1.);
  if (bubbleSize > 0.) placeSmallBubbles(uv);
  // Cull once per orthographic ray, outside the march and normal samples.
  // Leave the trail out of picking so taps still reach the letters.
  if (!picking) {
    if (filmCount > 0 && all(greaterThanEqual(uv, filmBounds.xy)) &&
        all(lessThanEqual(uv, filmBounds.zw))) {
      sheet = filmAt(uv);
    }
    for (int i = trailCount - 1; i >= 0; i--) {
      vec3 bead = trailSpheres[i];
      vec2 delta = uv - bead.xy;
      float reach = 2.2 * bead.z;
      if (dot(delta, delta) >= reach * reach) continue;
      // Overlapping weld regions don't guarantee a hit. Keep every candidate.
      nearbyBubbles[nearbyCount++] = onLogoPlane(bead.xy, bead.z);
    }
  }
  bool hasTrail = sheet.w > 0. || nearbyCount > 0 || departingBead.w > 0. || departingDrop.w > 0.;
  if (!hasTrail && dot(uv, uv) > 6.25) { color = vec4(0.); return; }
  vec3 p = transpose(view) * vec3(uv, 2.5);
  vec3 ray = -transpose(view)[2];
  color = trace(p, ray);
}`
