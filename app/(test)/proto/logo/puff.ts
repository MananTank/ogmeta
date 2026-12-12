import { balloonLetters } from './inflate'

export const puff = {
  name: 'Puff',
  description:
    'A glossy graphite balloon and a plump, air-filled g floating together',
  yaw: 0.16,
  pitch: 0.09,
  floatSpeed: 1.35,
  model: `
    const float projectedHeight = 2.135;
    ${balloonLetters}

    vec2 model(vec3 p) {
      return vec2(balloons(p), GRAPHITE);
    }

    vec4 balloonShade(vec3 p, vec3 n, mat3 view, float ao) {
      vec3 r = reflect(vec3(0., 0., -1.), n);
      float key = max(0., dot(n, normalize(vec3(-.54, .7, .36))));
      float edge = pow(1. - clamp(n.z, 0., 1.), 2.5);
      float bounce = exp(-23. * (r.y + .84) * (r.y + .84));
      vec3 rubber = mix(vec3(.033, .03, .047), vec3(.30, .31, .37), key * key);
      rubber += vec3(.8, .88, 1.) * (.34 * edge + .098 * bounce);
      rubber += .085 * smoothstep(.32, .87, r.y);
      return vec4((rubber + windows(r)) * ao, 1.);
    }
  `,
}
