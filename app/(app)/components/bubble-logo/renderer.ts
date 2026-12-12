import { sampleBubble } from './motion'
import type { BubbleSettings } from './settings'
import { fragment, vertex } from './shaders'

export function createRenderer(canvas: HTMLCanvasElement) {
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

  const angle = gl.getUniformLocation(program, 'angle')
  const drift = gl.getUniformLocation(program, 'drift')
  const oWave = gl.getUniformLocation(program, 'oWave')
  const gWave = gl.getUniformLocation(program, 'gWave')
  const filmTime = gl.getUniformLocation(program, 'filmTime')
  const resolution = gl.getUniformLocation(program, 'resolution')
  const wave = new Float32Array(4)

  return {
    configure(settings: BubbleSettings) {
      const { color, lighting, smallBubbles } = settings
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
    draw(yaw: number, pitch: number, size: number, time: number) {
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = canvas.height = size
        gl.viewport(0, 0, size, size)
      }
      gl.uniform1f(resolution, size)
      gl.uniform2f(angle, yaw, pitch)
      gl.uniform1f(filmTime, time)
      const left = sampleBubble(time, 0, wave)
      gl.uniform4fv(oWave, wave)
      const right = sampleBubble(time, 1.95, wave)
      gl.uniform4fv(gWave, wave)
      gl.uniform4f(
        drift,
        left,
        right,
        0.62 * Math.cos(0.87 * time) + 0.33 * right,
        0.58 * Math.sin(0.64 * time) - 0.35 * left
      )
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteProgram(program)
    },
  }
}
