import { sampleBubble, sampleBubbleFlight } from './motion'
import { type BubbleSettings, defaults } from './settings'
import { fragment, maxTouches, vertex } from './shaders'
import { type BubbleView, createTrail } from './trail'

const letterSettleSeconds = 2.4
const smallBubbleSettleSeconds = 1
const reducedFlashSeconds = 0.2
const attackSeconds = 0.065
const crossfadeSeconds = 0.14

type Touch = {
  point: [number, number, number, number]
  start: number
  attack: number
  duration: number
  strength: number
}

function smooth(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

export function createRenderer(
  canvas: HTMLCanvasElement,
  options: { entrance: boolean }
) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
  const program = gl?.createProgram()
  if (!gl || !program) return null

  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Bubble logo:', gl.getProgramInfoLog(program))
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)

  const picking = gl.getUniformLocation(program, 'picking')
  const trail = createTrail()
  const trailCount = gl.getUniformLocation(program, 'trailCount')
  const trailSpheres = gl.getUniformLocation(program, 'trailSpheres[0]')
  const filmCount = gl.getUniformLocation(program, 'filmCount')
  const filmSamples = gl.getUniformLocation(program, 'filmSamples[0]')
  const filmBounds = gl.getUniformLocation(program, 'filmBounds')
  const touchCount = gl.getUniformLocation(program, 'touchCount')
  const contacts = gl.getUniformLocation(program, 'contacts[0]')
  const pulses = gl.getUniformLocation(program, 'pulses[0]')
  const points = new Float32Array(maxTouches * 4)
  const responses = new Float32Array(maxTouches * 4)
  const touches: Touch[] = []
  let pending: Touch | null = null
  const pixel = new Uint8Array(4)
  const drift = gl.getUniformLocation(program, 'drift')
  const entrance = gl.getUniformLocation(program, 'entrance')
  let entranceStart = options.entrance ? performance.now() / 1000 : null
  const bubbleFlight = gl.getUniformLocation(program, 'bubbleFlight[0]')
  const flight = new Float32Array(6)
  const oWave = gl.getUniformLocation(program, 'oWave')
  const gWave = gl.getUniformLocation(program, 'gWave')
  const filmTime = gl.getUniformLocation(program, 'filmTime')
  const hueShift = gl.getUniformLocation(program, 'hueShift')
  const filmFlow = gl.getUniformLocation(program, 'filmFlow')
  const viewport = gl.getUniformLocation(program, 'viewport')
  const leftWave = new Float32Array(4)
  const rightWave = new Float32Array(4)
  let baseFlow = defaults.color.filmFlow
  let hue = defaults.color.hueShift
  let flow = baseFlow
  let transition: {
    startHue: number
    hueDelta: number
    startFlow: number
    targetFlow: number
  } | null = null

  return {
    trail,
    configure(settings: BubbleSettings) {
      const { color, lighting, smallBubbles } = settings
      transition = null
      hue = color.hueShift
      baseFlow = flow = color.filmFlow
      const uniforms = {
        centerOpacity: settings.centerOpacity,
        edgeOpacity: settings.edgeOpacity,
        highlights: settings.highlights,
        wobble: settings.wobble,
        ...color,
        lightAngle: lighting.lightAngle,
        fillLight: lighting.fillLight,
        reflectionBand: lighting.reflectionBand,
        rimShade: lighting.rimShade,
        bubbleSize: smallBubbles.visible ? smallBubbles.size : 0,
        bubbleOrbit: smallBubbles.orbit,
        bubbleDrift: smallBubbles.drift,
      }
      for (const [name, value] of Object.entries(uniforms)) {
        gl.uniform1f(gl.getUniformLocation(program, name), value)
      }
    },
    pick(x: number, y: number, now: number) {
      // Trace just the tapped pixel against the last pose, including the moving
      // join and tiny bubbles. The normal draw immediately replaces this pixel.
      const col = Math.floor(x * canvas.width)
      const row = Math.floor(y * canvas.height)
      if (col < 0 || col >= canvas.width || row < 0 || row >= canvas.height)
        return
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(col, row, 1, 1)
      gl.uniform1i(picking, 1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.readPixels(col, row, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      gl.uniform1i(picking, 0)
      gl.disable(gl.SCISSOR_TEST)
      if (!pixel[3]) return
      const settle =
        pixel[3] === 255 ? letterSettleSeconds : smallBubbleSettleSeconds
      pending = {
        point: [
          (pixel[0] / 255 - 0.5) * 5,
          (pixel[1] / 255 - 0.5) * 5,
          (pixel[2] / 255 - 0.5) * 5,
          pixel[3] / 255,
        ],
        start: now,
        attack: attackSeconds,
        duration: settle * (0.9 + 0.2 * Math.random()),
        strength: 0.85 + 0.3 * Math.random(),
      }
      return pixel[3] === 255
    },
    draw(
      view: BubbleView,
      scale: number,
      time: number,
      now: number,
      reduced: boolean
    ) {
      const width = Math.round((view.width * scale) / view.units)
      const height = Math.round((view.height * scale) / view.units)
      if (!width || !height) return false
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      gl.uniform4f(
        viewport,
        -view.width / 2,
        view.top - view.height,
        view.width / width,
        view.height / height
      )
      const count = trail.sample(now, reduced, view)
      gl.uniform1i(trailCount, count)
      if (count) gl.uniform3fv(trailSpheres, trail.spheres, 0, count * 3)
      const { film } = trail
      gl.uniform1i(filmCount, film.count)
      if (film.count) {
        gl.uniform3fv(filmSamples, film.samples, 0, film.count * 3)
        gl.uniform4fv(filmBounds, film.bounds)
      }

      // A new touch releases the previous one without resetting its phase.
      // At capacity, keep only the latest pending hit until a slot fades out.
      while (touches.length) {
        const [first, next] = touches
        const duration = reduced ? reducedFlashSeconds : first.duration
        if (
          now - first.start < duration &&
          (!next || now - next.start < next.attack)
        ) {
          break
        }
        touches.shift()
      }
      // Don't replay a queued tap when the canvas resumes after a pause.
      if (pending && now - pending.start > crossfadeSeconds) pending = null
      if (pending && touches.length < maxTouches) {
        pending.start = now
        if (touches.length && !reduced && pending.point[3] === 1) {
          pending.attack = crossfadeSeconds
        }
        touches.push(pending)
        pending = null
        transition = {
          startHue: hue % 360,
          hueDelta: (Math.random() < 0.5 ? -1 : 1) * (55 + 65 * Math.random()),
          startFlow: flow,
          targetFlow: Math.min(3, baseFlow * (0.8 + 0.4 * Math.random())),
        }
      }
      if (transition) {
        const latest = touches.at(-1)
        const mix = latest
          ? smooth(
              (now - latest.start) /
                (reduced ? reducedFlashSeconds : latest.duration / 2)
            )
          : 1
        hue = transition.startHue + transition.hueDelta * mix
        flow =
          transition.startFlow +
          (transition.targetFlow - transition.startFlow) * mix
        gl.uniform1f(hueShift, hue)
        gl.uniform1f(filmFlow, flow)
        if (mix === 1) transition = null
      }
      const left = sampleBubble(time, 0, leftWave)
      const right = sampleBubble(time, 1.95, rightWave)
      if (entranceStart !== null) {
        const age = now - entranceStart
        if (reduced || age >= 1.18) {
          gl.uniform4f(entrance, 0, 0, 0, 0)
          entranceStart = null
        } else {
          // The O crests first and dips as the trailing g floats into the join.
          const lead = 1 - smooth(age / 0.61)
          const lag = 1 - smooth((age - 0.17) / 0.62)
          const bob = smooth((age - 0.46) / 0.34) * smooth((1.18 - age) / 0.38)
          gl.uniform4f(
            entrance,
            -0.16 * lead + 0.04 * bob,
            0.82 * lead - 0.14 * bob,
            0.22 * lag - 0.03 * bob,
            -0.52 * lag + 0.12 * bob
          )
        }
      }
      const flying = sampleBubbleFlight(
        now - trail.flightStart,
        flight,
        view.top
      )
      gl.uniform3fv(bubbleFlight, flight)
      // Share one deformation budget so repeated hits can't stack deep dents.
      let remaining = 1
      for (let i = touches.length - 1; i >= 0; i--) {
        const touch = touches[i]
        const age = now - touch.start
        const progress = age / (reduced ? reducedFlashSeconds : touch.duration)
        const blend = smooth(age / touch.attack)
        const weight = remaining * blend * smooth((1 - progress) / 0.1)
        remaining *= 1 - blend

        const offset = i * 4
        points.set(touch.point, offset)
        if (reduced) {
          responses.fill(0, offset, offset + 3)
          responses[offset + 3] = weight * (1 - progress)
          continue
        }
        const letter = touch.point[3] === 1
        const strength = weight * touch.strength
        const dent = letter ? progress * 1.35 : progress
        const decay = Math.exp(-4.8 * dent)
        responses[offset] = strength * 0.25 * Math.sin(18 * dent) * decay
        responses[offset + 1] = 2.45 * progress
        responses[offset + 2] =
          strength *
          0.065 *
          (1 - Math.exp(-24 * progress)) *
          Math.exp(-3.6 * progress)
        responses[offset + 3] = weight * decay
        if (!letter) continue

        // A tap on the merged neck squeezes both letters.
        const x = touch.point[0]
        const share = Math.max(0, Math.min(1, 0.5 + 2 * x))
        const rebound =
          strength * Math.sin(4 * Math.PI * progress) * Math.exp(-4 * progress)
        leftWave[0] -= 1.45 * rebound * (1 - share)
        leftWave[1] += (x + 1) * rebound * (1 - share)
        rightWave[0] -= 1.65 * rebound * share
        rightWave[1] += (x - 1) * rebound * share
      }
      gl.uniform1i(touchCount, touches.length)
      if (touches.length) {
        gl.uniform4fv(contacts, points)
        gl.uniform4fv(pulses, responses)
      }
      gl.uniform1f(filmTime, time)
      gl.uniform4fv(oWave, leftWave)
      gl.uniform4fv(gWave, rightWave)
      gl.uniform4f(
        drift,
        left,
        right,
        0.62 * Math.cos(0.87 * time) + 0.33 * right,
        0.58 * Math.sin(0.64 * time) - 0.35 * left
      )
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      return (
        entranceStart !== null ||
        flying ||
        touches.length > 0 ||
        count > 0 ||
        film.count > 0
      )
    },
    dispose() {
      gl.deleteProgram(program)
    },
  }
}
