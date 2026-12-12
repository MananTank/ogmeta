export const orb = {
  name: 'Orb',
  description: 'A satin graphite sphere touching a solid, beveled g',
  yaw: 0.2,
  pitch: 0.14,
  model: `
    const float projectedHeight = 2.125;

    vec2 model(vec3 p) {
      float ball = length(p - vec3(-1.01, 0., 0.)) - 1.;

      float g = letterG(p - vec3(1.01, 0., 0.));
      return vec2(min(ball, g), GRAPHITE);
    }
  `,
}
