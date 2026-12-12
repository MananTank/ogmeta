import { balloonLetters } from './inflate'

export const bubble = {
  name: 'Bubble',
  description:
    'Translucent soap bubbles forming og, with two tiny bubbles drifting alongside',
  yaw: 0.1,
  pitch: 0.055,
  floatSpeed: 1.57,
  model: `
    const float projectedHeight = 2.12;
    ${balloonLetters}

    uniform float centerOpacity, edgeOpacity, highlights;
    uniform float iridescence, hueShift, colorBands, filmFlow;
    uniform float filmTime, centerFlow, swirlSize, fineDetail;
    uniform float lightAngle, fillLight, reflectionBand, rimShade;
    uniform float bubbleSize, bubbleOrbit, bubbleDrift;
    uniform float wobble;
    uniform vec4 oWave, gWave;

    // The warped distance can overestimate a safe ray step. Keep normals and
    // occlusion on the unscaled field so the glass doesn't dim as it flexes.
    #define MARCH_SCALE (1. / (1. + .34 * wobble))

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

    vec2 model(vec3 p) {
      vec3 o = leftLetter(p);
      vec3 g = rightLetter(p);
      // Leave room for the two membranes to expand toward one another.
      o.x += .04 * wobble;
      g.x -= .04 * wobble;
      float letters = min(length(flex(o, wobble * oWave)) - 1.,
                          inflatedG(flex(g, wobble * gWave * .78)));
      if (bubbleSize == 0.) return vec2(letters, SKY);

      // Let the pair ride the O's lift, leaving clearance for its wobble.
      vec3 q = mix(p + vec3(1.055, 0., 0.), o, .72 * min(wobble, 1.));
      q.xy = turn(-radians(bubbleOrbit)) * q.xy + vec2(.06, -.06) * wobble;
      vec4 sway = drift * bubbleDrift;
      vec3 beadPos = q - vec3(-.885, .82 + .09 * sway.z, .12);
      vec3 dropPos = q - vec3(-.585 + .046 * sway.x, 1.01 + .085 * sway.w, .31);
      // Smaller bubbles oscillate faster with less displacement.
      float bead = length(flex(beadPos, vec4(oWave.zw * wobble, 0., 0.))) - .137 * bubbleSize;
      float drop = length(flex(dropPos, vec4(gWave.wz * wobble, 0., 0.))) - .071 * bubbleSize;
      return vec2(min(letters, min(bead, drop)), SKY);
    }

    // Twist a patch of film around its center. The twist and its slope vanish
    // at the boundary, so neighboring currents can turn in opposite directions.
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
      // Use the surface coordinates, not screen UVs, so the pattern wraps around the letters.
      float t = .24 * filmTime;
      q /= swirlSize;
      q.y += .12 * t;
      float start = q.y;
      q += .16 * sin(3.2 * q.yzx + 1.8 * q.zxy + vec3(t, -.7 * t, .5 * t));
      q.xy += 1.16 * eddy(q / 1.16 + vec3(.32, .48, .8), t);
      q.xy += .55 * eddy(q / .55 + vec3(.71, .36, .3), -.84 * t);

      // Fine folds in the same currents stretch into hairline interference fringes.
      vec3 small = q;
      small += .046 * sin(12. * q.zxy + 8. * q.yzx - t);
      small.xy += .23 * eddy(small / .23 + .39, 1.1 * t);
      small.xy += .105 * eddy(small / .105 + .63, -.91 * t);
      return q.y - start + .68 * fineDetail * (small.y - q.y);
    }

    vec4 balloonShade(vec3 p, vec3 n, mat3 view, float ao) {
      vec3 r = reflect(vec3(0., 0., -1.), n);
      float edge = 1. - clamp(n.z, 0., 1.);
      // The face transmits the background. Color builds at grazing angles.
      float rim = smoothstep(.04, .58, edge);
      vec3 q = p.x < 0. ? flex(leftLetter(p), wobble * oWave)
                        : flex(rightLetter(p), wobble * gWave * .78) + vec3(3.1, 0., 1.7);
      float flow = filmFlow > 0. ? soapFlow(q) : 0.;
      // Carry a faint moving layer across the face without thickening the rim.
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
  `,
}
