'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`

// Works in the logo's own units (see LogoMark's 20x16 viewBox). The canvas covers
// 70x56 of them, with the logo in the middle.
const FRAGMENT = `
precision highp float;
uniform vec2 resolution;
uniform float time;

const float PI = 3.14159265;
const int SAMPLES = 14;
const int PULL_SAMPLES = 20;
const int RAY_SAMPLES = 24;
const float RAY_OPACITY = 0.8;

float box(vec2 p, vec2 center, vec2 halfSize) {
  vec2 q = abs(p - center) - halfSize;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0));
}

// Distance from p to the logo
float logo(vec2 p) {
  float d = min(length(p - vec2(5.0)) - 5.0, length(p - vec2(15.0, 5.0)) - 5.0);
  d = min(d, box(p, vec2(17.5, 5.0), vec2(2.5, 5.0)));
  float tail = p.x > 14.0 && p.y > 10.0
    ? length(p - vec2(14.0, 10.0)) - 6.0
    : box(p, vec2(15.0, 13.0), vec2(5.0, 3.0));
  return min(d, tail);
}

float lobe(float x) { float c = max(cos(x), 0.0); return c * c; }

// Most vivid color for a hue (0 to 1). It goes through OKLCH, where even hue steps
// look even, so no hue stands out as a band.
vec3 vivid(float hue) {
  float h = hue * 2.0 * PI;
  float lightness = 0.71 + 0.13 * cos(h - 2.3);
  // Screens can't show cyan as vividly as other hues
  float cyan = 0.5 + 0.5 * cos(h - 3.6);
  float chroma = 0.235 - 0.085 * cyan * cyan;
  vec2 ab = chroma * vec2(cos(h), sin(h));
  vec3 lms = vec3(
    lightness + 0.3963377774 * ab.x + 0.2158037573 * ab.y,
    lightness - 0.1055613458 * ab.x - 0.0638541728 * ab.y,
    lightness - 0.0894841775 * ab.x - 1.2914855480 * ab.y);
  lms *= lms * lms;
  vec3 linear = vec3(
    4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
    -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z);
  return pow(clamp(linear, 0.0, 1.0), vec3(1.0 / 2.2));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y) / resolution
    * vec2(70.0, 56.0) - vec2(25.0, 20.0);
  vec2 fromCenter = p - vec2(10.0, 8.0);

  // Slow field that varies the colors
  float field =
    sin(p.x * 0.21 + time * 0.5 + 1.3 * sin(p.y * 0.17 - time * 0.3)) +
    sin(p.y * 0.26 - time * 0.4 + 1.1 * sin(p.x * 0.15 + time * 0.2) + 1.7);

  // Straight out from the center. Nothing below turns or drifts sideways.
  float radius = max(length(fromCenter), 0.001);
  vec2 outward = fromCenter / radius;
  float theta = atan(fromCenter.y, fromCenter.x);
  // 1.0 to the left, right and top, fading to 0.1 toward the bottom
  float spread = 1.0 - 0.9 * smoothstep(-0.1, 0.6, outward.y);

  // Chromatic aberration: each wavelength sees the logo at a different offset
  vec2 drift = 2.0 * outward * cos(field * 0.6 + time * 0.25);
  vec3 fringe = vec3(0.0);
  vec3 total = vec3(0.0);
  for (int i = 0; i < SAMPLES; i++) {
    float w = float(i) / float(SAMPLES - 1);
    vec3 weight = vec3(
      lobe((w - 0.02) * PI * 0.95),
      lobe((w - 0.5) * PI * 1.1),
      lobe((w - 0.98) * PI * 0.95));
    float t = w - 0.5;
    float d = logo(fromCenter / (1.0 + t * 0.1) + vec2(10.0, 8.0) - drift * t);
    fringe += weight * exp(-max(d, 0.0));
    total += weight;
  }
  fringe /= total;
  // What all three channels share is gray, so keep only the differences
  fringe -= min(fringe.r, min(fringe.g, fringe.b));

  // Rainbow film: the hue changes with distance from the logo
  float edge = max(logo(p), 0.0);
  float hue = edge * 0.16 - field * 0.12 - time * 0.06 + (p.x + p.y) * 0.012;
  vec3 film = 0.5 + 0.5 * cos(2.0 * PI * (hue + vec3(0.0, 1.0, 2.0) / 3.0));
  film *= 0.4 * exp(-edge / mix(1.5, 3.0, spread)) *
    (0.725 + 0.275 * sin(field * 1.4 + time * 0.3));

  float noise = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);

  // Suction: the black edge is pulled away from the center and blurs as it goes.
  // A few spots pull hard. They grow and shrink in place.
  float pull = spread * smoothstep(2.5, 8.0, radius) * smoothstep(-0.6, 1.3,
    sin(theta * 2.0 + 0.6) * cos(time * 0.31) +
    0.7 * sin(theta * 3.0 - 1.1) * cos(time * 0.23 + 2.0) +
    0.5 * sin(theta * 4.0 + 2.4) * cos(time * 0.37 + 4.0) + 0.25);
  float streak = 0.5 + 0.25 * sin(theta * 17.0) * cos(time * 0.5) +
    0.25 * sin(theta * 29.0 + 2.0) * cos(time * 0.4 + 1.0);
  float reach = 1.5 * (
    mix(0.3, 1.3 * mix(0.4, 1.0, spread), smoothstep(2.5, 7.0, radius)) +
    6.0 * pull * (0.85 + 0.15 * streak));
  // Each color reaches a different distance
  float split = 0.35 * sin(field * 0.9 + time * 0.2);
  vec3 reaches = reach * vec3(1.0 + split, 1.0, 1.0 - split);
  vec3 black = vec3(0.0);
  for (int i = 0; i < PULL_SAMPLES; i++) {
    // The noise offset hides the steps between samples
    float s = (float(i) + noise) / float(PULL_SAMPLES) * reach;
    float blur = 0.25 + s * 0.4;
    float cover = 1.0 - smoothstep(-0.2 * blur, blur, logo(p - outward * s));
    vec3 left = max(1.0 - s / reaches, 0.0);
    black = max(black, cover * left * left);
  }

  // Rays: the same smear as above, in color and reaching farther. Their length varies
  // slowly around the logo and the beams only change their strength: if the beams
  // changed the length, the rays would narrow into spikes.
  float sweep = 0.5 +
    0.3 * sin(theta * 3.0 + 1.0) * cos(time * 0.27) +
    0.2 * sin(theta * 5.0 + 2.0) * cos(time * 0.33 + 2.0);
  float rayReach = reach + 17.0 * smoothstep(2.5, 8.0, radius) * spread *
    (0.35 + 0.35 * sweep + 0.3 * pull);
  float beam = 0.5 +
    0.2 * sin(theta * 11.0 + 1.5 * sin(theta * 3.0)) * cos(time * 0.35) +
    0.18 * sin(theta * 17.0 + 2.0) * cos(time * 0.28 + 1.0) +
    0.12 * sin(theta * 25.0 + 4.0) * cos(time * 0.42 + 3.0);
  // Ripples move outward along each beam
  beam *= 0.9 + 0.1 * sin(radius * 0.45 - time * 1.2 + 2.0 * sin(theta * 3.0));
  float rayAmount = 0.0;
  for (int i = 0; i < RAY_SAMPLES; i++) {
    float along = (float(i) + noise) / float(RAY_SAMPLES);
    // Closer together near the logo, where the blur is small
    float s = along * sqrt(along) * rayReach;
    float blur = 0.25 + s * 0.4;
    float cover = 1.0 - smoothstep(-0.2 * blur, blur, logo(p - outward * s));
    float left = 1.0 - s / rayReach;
    rayAmount = max(rayAmount, cover * left * left);
  }
  rayAmount *= RAY_OPACITY * mix(0.4, 1.0, spread) * mix(0.25, 1.0, smoothstep(0.1, 0.95, beam));
  float rayHue = edge * 0.035 - field * 0.08 - time * 0.08 + theta / PI;
  vec3 rays = 1.0 - vivid(rayHue);

  // Light taken away from the white page
  float fade = 1.0 - smoothstep(0.45, 1.0, length(fromCenter / vec2(35.0, 28.0)));
  vec3 color = mix((fringe * 0.7 + film) * mix(0.5, 1.0, spread), rays, rayAmount);
  vec3 ink = (black + color * (1.0 - 0.8 * black)) * fade;

  // A little noise hides banding
  ink = clamp(ink + (noise - 0.5) / 255.0 * fade, 0.0, 1.0);

  float alpha = max(ink.r, max(ink.g, ink.b));
  gl_FragColor = vec4(alpha - ink, alpha);
}
`

/**
 * Pulls the logo's black edge outward into a blur with rainbow rays. Render it
 * behind LogoMark, at 3.5x its size.
 */
export function LogoShader(props: {
  className?: string
  /** Shows a still of the effect this many seconds in. */
  frozenAt?: number
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    return startShader(canvas, props.frozenAt)
  }, [props.frozenAt])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn('pointer-events-none', props.className)}
    />
  )
}

/** Returns a cleanup function, or undefined when WebGL is unavailable. */
function startShader(canvas: HTMLCanvasElement, frozenAt?: number) {
  const gl = canvas.getContext('webgl', { antialias: false })
  const program = gl?.createProgram()
  if (!gl || !program) return

  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('LogoShader:', gl.getProgramInfoLog(program))
    return
  }
  gl.useProgram(program)
  // More vivid color on screens that can show it
  if ('drawingBufferColorSpace' in gl) gl.drawingBufferColorSpace = 'display-p3'

  // One triangle that covers the canvas
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  )
  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const resolution = gl.getUniformLocation(program, 'resolution')
  const time = gl.getUniformLocation(program, 'time')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let isVisible = true

  function draw(now: number) {
    if (!gl) return
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(resolution, canvas.width, canvas.height)
    gl.uniform1f(time, frozenAt ?? (reducedMotion.matches ? 0 : now / 1000))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function loop(now: number) {
    draw(now)
    frame = requestAnimationFrame(loop)
  }

  function update() {
    cancelAnimationFrame(frame)
    if (!isVisible) return
    if (reducedMotion.matches || frozenAt !== undefined) draw(0)
    else frame = requestAnimationFrame(loop)
  }

  const resizeObserver = new ResizeObserver(() => {
    // The effect is soft, so it doesn't need more than 1.5x
    const ratio = Math.min(window.devicePixelRatio, 1.5)
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio))
    // Resizing clears the canvas
    draw(performance.now())
  })
  const intersectionObserver = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting
    update()
  })
  resizeObserver.observe(canvas)
  intersectionObserver.observe(canvas)
  reducedMotion.addEventListener('change', update)

  return () => {
    cancelAnimationFrame(frame)
    resizeObserver.disconnect()
    intersectionObserver.disconnect()
    reducedMotion.removeEventListener('change', update)
    gl.deleteBuffer(buffer)
    gl.deleteProgram(program)
  }
}
