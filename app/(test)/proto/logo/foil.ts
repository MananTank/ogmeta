import { balloonLetters } from './inflate'

export const foil = {
  name: 'Foil',
  description: 'Iridescent foil letters with softly crimped edges',
  yaw: -0.25,
  pitch: 0.12,
  floatSpeed: 1.08,
  model: `
    const float projectedHeight = 2.015;
    ${balloonLetters}

    uniform float reflectivity, roughness, highlights, brightness;
    uniform float iridescence, hueShift, colorBands;
    uniform float lightX, lightY, fillLight, rimLight;
    uniform float inflation, crimp, wrinkles, grainAmount;

    // Two bowed sheets meet at a narrow, heat-sealed flange.
    float pillow(float edge, float z, float radius, float depth) {
      depth *= inflation;
      vec2 curve = vec2(max(edge + radius + .042, 0.), z * radius / depth);
      float air = (length(curve) - radius) * depth / radius;
      return min(air, extrude(edge, z, .019, .015));
    }

    vec2 model(vec3 p) {
      vec3 o = leftLetter(p);
      vec3 g = rightLetter(p);
      float left = pillow(length(o.xy) - 1., o.z, .96, .61);
      float right = pillow(inflatedG(vec3(g.xy, 0.)), g.z, .68, .51);
      return vec2(min(left, right), GRAPHITE);
    }

    // A thin film cycles through pearl, rose, champagne, turquoise and back to blue.
    vec3 spectrum(float phase) {
      float t = fract(phase);
      vec3 blue = vec3(.49, .76, 1.);
      vec3 tint = mix(blue, vec3(.79, .61, 1.), smoothstep(0., .19, t));
      tint = mix(tint, vec3(1., .47, .76), smoothstep(.19, .4, t));
      tint = mix(tint, vec3(1., .9, .53), smoothstep(.4, .59, t));
      tint = mix(tint, vec3(.4, .95, .87), smoothstep(.59, .73, t));
      return mix(tint, blue, smoothstep(.73, 1., t));
    }

    vec3 coatedFoil(vec3 silver, vec3 r, vec3 q, float blur) {
      // Viewing angle sets the optical path; slight thickness variations bend the bands.
      float path = .5 * (1. - r.z) + .22 * r.y - .16 * r.x
                 + .08 * sin(3. * q.y + 2. * q.x) + .12 * abs(q.z);
      vec3 tint = spectrum(colorBands * path + hueShift / 360.);

      // A curved white strip with a dark return gives the colored film depth.
      float arc = r.z + .28 * r.x + .15 * r.y;
      float strip = (arc - .48) / (.09 * blur);
      float shade = (arc - .77) / (.17 * blur);
      vec3 film = .84 * tint + 1.45 * (silver - .5);
      film -= reflectivity * .85 * exp(-shade * shade / 2.);
      film += highlights * reflectivity * 1.1 * exp(-strip * strip);
      return mix(silver, film, iridescence);
    }

    vec4 balloonShade(vec3 p, vec3 n, mat3 view, float ao) {
      vec3 q = p.x < 0. ? leftLetter(p) : rightLetter(p);
      float seam = 1. - smoothstep(.02, .37, abs(q.z));
      float a = atan(q.y, q.x);
      float pinch = crimp * (sin(43. * a + 3. * sin(7. * a) + 4. * q.z) +
                             .56 * sin(79. * a - 8. * q.z));
      vec3 tangent = vec3(-sin(a), cos(a), 0.);
      vec3 ripple = wrinkles * sin(12. * q.yxz + 3. * sin(q.xyz * 4.));
      n = normalize(n + view * (.155 * seam * pinch * tangent + .024 * ripple));

      vec2 source = vec2(lightX, lightY);
      vec2 offset = source - vec2(-.34, .39);
      vec3 direction = normalize(vec3(vec2(-.6, .8) + 2. * offset, .28));
      float light = smoothstep(-.75, .95, dot(n, direction));
      vec3 silver = mix(vec3(.22, .25, .31), vec3(.67, .71, .76), light);

      // Blur the reflected studio lights into broad bands across the folds.
      vec3 r = reflect(vec3(0., 0., -1.), n);
      float blur = .2 + 1.6 * roughness;
      float h = r.y + .16 * r.x;
      float lower = (h + .49) / blur;
      float studioLight = .30 + .56 * exp(-6. * lower * lower)
                              + .48 * smoothstep(-.375, .375, (h - .255) / blur);
      studioLight = mix(.55, studioLight, 1.4 - .8 * roughness);
      silver = mix(silver, vec3(.94, .97, 1.) * studioLight, reflectivity);
      vec3 foilColor = coatedFoil(silver, r, q, blur);
      vec2 key = turn(-.38) * (n.xy - source) / blur;
      vec2 fill = (n.xy - vec2(.63, -.15)) / blur;
      float sheen = .31 * exp(-dot(key * vec2(8., 30.), key))
                  + fillLight * exp(-dot(fill * vec2(32., 4.), fill));
      foilColor += highlights * sheen * (1.5 - roughness);
      foilColor += rimLight * pow(1. - clamp(n.z, 0., 1.), 3.);

      float grain = fract(52.982 * fract(dot(q, vec3(17.31, 43.73, 29.57))));
      foilColor += grainAmount * (grain - .5) + seam * (.045 * pinch - .055);
      return vec4(foilColor * ao * brightness, 1.);
    }
  `,
}
