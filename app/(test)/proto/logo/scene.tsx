import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { createStudio } from './studio'

// The scene remounts on switch, but all models share one WebGL canvas/context.
export function Scene(props: {
  canvas: RefObject<HTMLCanvasElement | null>
  paused: boolean
  speed?: number
  uniforms?: Record<string, number>
  design: {
    model: string
    surface?: string
    yaw: number
    pitch: number
    description: string
    floatSpeed?: number
  }
}) {
  const [unavailable, setUnavailable] = useState(false)
  const control = useRef<HTMLButtonElement>(null)
  const update = useRef<
    ((speed: number, uniforms?: Record<string, number>) => void) | null
  >(null)

  useLayoutEffect(() => {
    const canvas = props.canvas.current
    const button = control.current
    if (!canvas || !button) return
    const studio = createStudio(
      canvas,
      props.design.model,
      props.design.surface
    )
    if (!studio) {
      setUnavailable(true)
      return
    }

    let { yaw, pitch } = props.design
    let frame = 0
    let width = canvas.getBoundingClientRect().width
    let dragging = false
    let x = 0
    let y = 0
    let startYaw = yaw
    let startPitch = pitch
    let floatSpeed = 0
    let visible = true
    let phase = 0
    let lastTime = 0

    function draw(now = performance.now()) {
      frame = 0
      const floating = floatSpeed > 0 && visible && !dragging
      if (floating) {
        if (lastTime)
          phase += (floatSpeed * Math.min(now - lastTime, 50)) / 1000
        lastTime = now
        schedule()
      } else {
        lastTime = 0
      }
      const scale = dragging
        ? 1.5
        : floating
          ? 2
          : Math.min(4, 2 * window.devicePixelRatio)
      studio?.draw(yaw, pitch, Math.round(width * scale), phase)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    function down(event: PointerEvent) {
      if (event.button !== 0 || !event.isPrimary) return
      button?.setPointerCapture(event.pointerId)
      x = event.clientX
      y = event.clientY
      startYaw = yaw
      startPitch = pitch
      dragging = false
    }

    function move(event: PointerEvent) {
      if (!event.isPrimary || !button?.hasPointerCapture(event.pointerId))
        return
      const dx = event.clientX - x
      const dy = event.clientY - y
      if (!dragging && Math.hypot(dx, dy) < 4) return
      dragging = true
      const speed = Math.PI / Math.max(160, width * 0.75)
      yaw = startYaw + dx * speed
      pitch = startPitch + dy * speed
      schedule()
    }

    function release() {
      if (!dragging) return
      dragging = false
      schedule()
    }

    function reset() {
      yaw = props.design.yaw
      pitch = props.design.pitch
      phase = 0
      lastTime = 0
      schedule()
    }

    function key(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      switch (event.key.toLowerCase()) {
        case 'a':
          yaw -= Math.PI / 24
          break
        case 'd':
          yaw += Math.PI / 24
          break
        case 'w':
          pitch -= Math.PI / 24
          break
        case 's':
          pitch += Math.PI / 24
          break
        default:
          return
      }
      schedule()
    }

    let visibility: IntersectionObserver | undefined
    if (props.design.floatSpeed) {
      visibility = new IntersectionObserver(([entry]) => {
        if (visible === entry.isIntersecting) return
        visible = entry.isIntersecting
        if (visible) schedule()
      })
      visibility.observe(button)
    }
    update.current = (speed, uniforms) => {
      floatSpeed = speed
      if (uniforms) studio.setUniforms(uniforms)
      if (!frame) draw()
    }
    const observer = new ResizeObserver(([entry]) => {
      if (width === entry.contentRect.width) return
      width = entry.contentRect.width
      schedule()
    })
    observer.observe(canvas)
    const events = new AbortController()
    const options = { signal: events.signal }
    button.addEventListener('pointerdown', down, options)
    button.addEventListener('pointermove', move, options)
    button.addEventListener(
      'pointerup',
      (event) => {
        if (
          event.isPrimary &&
          button.hasPointerCapture(event.pointerId) &&
          !dragging
        )
          reset()
      },
      options
    )
    button.addEventListener('lostpointercapture', release, options)
    button.addEventListener('keydown', key, options)
    button.addEventListener(
      'click',
      (event) => {
        if (event.detail === 0) reset()
      },
      options
    )
    return () => {
      update.current = null
      events.abort()
      visibility?.disconnect()
      observer.disconnect()
      cancelAnimationFrame(frame)
      studio.dispose()
    }
  }, [props.canvas, props.design])

  useLayoutEffect(() => {
    const speed = props.speed ?? props.design.floatSpeed ?? 0
    update.current?.(props.paused ? 0 : speed, props.uniforms)
  }, [props.paused, props.speed, props.uniforms, props.design, props.canvas])

  if (unavailable) {
    return (
      <p
        role="alert"
        className="absolute inset-0 m-auto h-fit w-max max-w-[90vw] text-center"
      >
        Enable WebGL 2 to view the 3D logos.
      </p>
    )
  }

  return (
    <button
      ref={control}
      aria-label={`${props.design.description}. Drag or use W A S D to rotate. Press Enter to reset.`}
      className="absolute inset-0 cursor-grab touch-none rounded-full focus-visible:outline-2 active:cursor-grabbing"
    />
  )
}
