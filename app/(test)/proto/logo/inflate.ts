// Four slow, out-of-phase waves drive the two lifts, sway and roll.
const floating = `
  #define INFLATABLE

  vec3 leftLetter(vec3 p) {
    return p - vec3(-1.055 + .03 * drift.z, .114 * drift.x, .05 * drift.w);
  }

  vec3 rightLetter(vec3 p) {
    p -= vec3(1.055 - .026 * drift.z, .097 * drift.y, -.05 * drift.w);
    p.xy = turn(.074 * drift.w - .044) * p.xy;
    return p;
  }

  float floorShadow(vec2 uv) {
    vec2 q = vec2(abs(uv.x) - 1.03 * abs(cos(angle.x)), uv.y + 1.39);
    float lift = uv.x * cos(angle.x) < 0. ? drift.x : drift.y;
    q /= vec2(.66, .087) * (1. + .09 * lift);
    return (.095 - .027 * lift) * exp(-dot(q, q));
  }

  float weld(float a, float b, float width) {
    float k = max(width - abs(a - b), 0.);
    return min(a, b) - k * k * .25 / width;
  }

  // Two studio windows reflected in the curved skin, with a thin fill strip.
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
`

// Rounded pressure chambers merge at the stem but keep the g's pinched notch.
export const balloonLetters = `
  ${floating}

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

  float balloons(vec3 p) {
    return min(length(leftLetter(p)) - 1., inflatedG(rightLetter(p)));
  }
`
