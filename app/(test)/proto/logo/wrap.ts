import { orb } from './orb'

export const wrap = {
  ...orb,
  name: 'Wrap',
  description: 'Orb’s graphite sphere and beveled g wrapped in clear plastic',
  surface: `
    // A full-radius bevel hugs the sphere. Across the gap the sheet
    // flattens until it follows the depth and bevel of Orb's g.
    float film(vec3 p) {
      float span = smoothstep(-.92, .58, p.x);
      float radius = p.x < 0. ? 1. : p.y > 0. ? .075 : .72;
      float rim = roundedBox(p.xy, vec2(2.01, 1.), radius);
      float depth = mix(1., .44, span);
      float bevel = depth - .345 * smoothstep(-.92, .01, p.x);
      return extrude(rim, p.z, depth, bevel) - .009;
    }

    // Each fold is a tapered ridge. Several share an anchor at a bevel,
    // so the reflections fan out into the air gap between the letters.
    float ridge(vec2 p, vec2 a, vec2 b, float width) {
      vec2 ab = b - a;
      float t = clamp(dot(p - a, ab) / dot(ab, ab), 0., 1.);
      float fade = 4. * t * (1. - t);
      vec2 d = (p - a - t * ab) / (width * (.28 + .72 * t));
      return width * fade * exp(-dot(d, d));
    }

    float sheet(vec3 p) {
      vec2 q = vec2(p.x, p.y + .025 * sin(4.3 * p.x + 2. * p.y) + .014 * p.z);
      if (p.z < 0.) q.y = -q.y;
      float folds = ridge(q, vec2(-1.19, .68), vec2(1., .49), .065)
                  - ridge(q, vec2(-1.19, .68), vec2(.61, .33), .026)
                  + ridge(q, vec2(-.74, .73), vec2(.84, .77), .036)
                  + ridge(q, vec2(.48, -.55), vec2(-1.21, -.31), .09)
                  - ridge(q, vec2(.48, -.55), vec2(-.8, -.68), .038)
                  + ridge(q, vec2(.48, -.55), vec2(-.47, .09), .027)
                  + ridge(q, vec2(1.96, .78), vec2(.57, .13), .041)
                  - ridge(q, vec2(1.96, .78), vec2(1.19, -.05), .029)
                  + ridge(q, vec2(-1.91, -.28), vec2(-1.13, -.57), .047);
      float span = exp(-1.75 * q.x * q.x);
      float ripple = sin(22. * q.y + 3. * q.x) + .31 * sin(48. * q.y - 5. * q.x);
      return film(p) + .38 * folds + (.0012 + .0038 * span) * ripple;
    }

    vec3 filmNormal(vec3 p) {
      vec2 e = vec2(.0035, 0.);
      return normalize(vec3(
        sheet(p + e.xyy) - sheet(p - e.xyy),
        sheet(p + e.yxy) - sheet(p - e.yxy),
        sheet(p + e.yyx) - sheet(p - e.yyx)
      ));
    }

    float softbox(float d, float width) {
      return 1. - smoothstep(width * .32, width, abs(d));
    }

    // Premultiplied reflections leave the canvas transparent between letters.
    vec4 reflection(vec3 p, vec3 n) {
      vec3 r = reflect(vec3(0., 0., -1.), n);
      float rim = pow(1. - abs(n.z), 3.);
      float streak = r.y - .26 * r.x + .12 - .055 * p.y;
      float key = softbox(streak, .045) + .28 * softbox(streak + .082, .018);
      float top = softbox(r.y - .71 + .12 * r.x, .115);
      float side = softbox(r.x + .81 - .18 * r.y, .052);
      float shine = .69 * key + .53 * top + .38 * side;
      float sky = smoothstep(-.46, .76, r.y);
      vec3 tint = mix(vec3(.25, .41, .54), vec3(.74, .89, 1.), sky);
      vec3 light = mix(tint, vec3(.94, .985, 1.), min(1., shine * 1.7 + rim));
      float alpha = min(.9, .055 + .1 * sky + .44 * rim + .85 * shine);
      return vec4(light * alpha, alpha);
    }

    bool intersectFilm(inout vec3 p, vec3 ray) {
      float travel = 0.;
      for (int i = 0; i < 52; i++) {
        float d = film(p);
        if (d < .00045) return true;
        travel += d * .78;
        if (travel > 5.) break;
        p += ray * (d * .78);
      }
      return false;
    }

    vec4 coat(vec3 origin, vec3 ray, mat3 view) {
      vec3 p = origin;
      if (!intersectFilm(p, ray)) return vec4(0.);
      vec3 n = filmNormal(p);
      vec4 front = reflection(view * p, view * n);

      // Thin plastic bends the view a little, most visibly over open air.
      vec3 bent = mix(ray, refract(ray, n, 1. / 1.46), .06);
      vec4 inside = trace(p, normalize(bent), view);
      if (inside.a == 0.) {
        vec3 back = origin + 5. * ray;
        if (intersectFilm(back, -ray)) {
          inside = .68 * reflection(view * back, -view * filmNormal(back));
        }
      }
      return front + (1. - front.a) * inside;
    }
  `,
}
