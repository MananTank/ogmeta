'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/logo-mark'
import { createRenderer } from './renderer'
import { type BubbleSettings, defaults } from './settings'

const initialYaw = 0.1
const initialPitch = 0.055

export function BubbleLogo(props: { settings?: BubbleSettings }) {
  const [unavailable, setUnavailable] = useState(false)
  const control = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const configure = useRef<((settings: BubbleSettings) => void) | null>(null)

  useLayoutEffect(() => {
    const button = control.current
    const surface = canvas.current
    if (!button || !surface) return
    const renderer = createRenderer(surface)
    if (!renderer) {
      setUnavailable(true)
      return
    }

    let yaw = initialYaw
    let pitch = initialPitch
    let frame = 0
    let width = surface.getBoundingClientRect().width
    let dragging = false
    let x = 0
    let y = 0
    let startYaw = yaw
    let startPitch = pitch
    let speed = 0
    let visible = true
    let time = 0
    let lastTime = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    function draw(now = performance.now()) {
      frame = 0
      const floating = speed > 0 && visible && !dragging && !reduced.matches
      if (floating) {
        if (lastTime) time += (speed * Math.min(now - lastTime, 50)) / 1000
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
      renderer?.draw(yaw, pitch, Math.round(width * scale), time)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    configure.current = (settings) => {
      speed = settings.floatSpeed * 0.64
      renderer.configure(settings)
      if (!frame) draw()
    }

    function reset() {
      yaw = initialYaw
      pitch = initialPitch
      time = 0
      lastTime = 0
      schedule()
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) schedule()
    })
    visibility.observe(button)
    const resize = new ResizeObserver(([entry]) => {
      if (width === entry.contentRect.width) return
      width = entry.contentRect.width
      schedule()
    })
    resize.observe(surface)

    const events = new AbortController()
    const options = { signal: events.signal }
    reduced.addEventListener('change', schedule, options)
    surface.addEventListener(
      'webglcontextlost',
      () => setUnavailable(true),
      options
    )
    button.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button !== 0 || !event.isPrimary) return
        button.setPointerCapture(event.pointerId)
        x = event.clientX
        y = event.clientY
        startYaw = yaw
        startPitch = pitch
      },
      options
    )
    button.addEventListener(
      'pointermove',
      (event) => {
        if (!event.isPrimary || !button.hasPointerCapture(event.pointerId))
          return
        const dx = event.clientX - x
        const dy = event.clientY - y
        if (!dragging && Math.hypot(dx, dy) < 4) return
        dragging = true
        const radians = Math.PI / Math.max(160, width * 0.75)
        yaw = startYaw + dx * radians
        pitch = startPitch + dy * radians
        schedule()
      },
      options
    )
    button.addEventListener(
      'pointerup',
      (event) => {
        if (button.hasPointerCapture(event.pointerId) && !dragging) reset()
      },
      options
    )
    button.addEventListener(
      'lostpointercapture',
      () => {
        dragging = false
        schedule()
      },
      options
    )
    button.addEventListener(
      'keydown',
      (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return
        const step = Math.PI / 24
        switch (event.key.toLowerCase()) {
          case 'a':
            yaw -= step
            break
          case 'd':
            yaw += step
            break
          case 'w':
            pitch -= step
            break
          case 's':
            pitch += step
            break
          default:
            return
        }
        schedule()
      },
      options
    )
    button.addEventListener(
      'click',
      (event) => {
        if (event.detail === 0) reset()
      },
      options
    )

    return () => {
      configure.current = null
      events.abort()
      visibility.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
      renderer.dispose()
    }
  }, [unavailable])

  useLayoutEffect(() => {
    configure.current?.(props.settings ?? defaults)
  }, [props.settings])

  if (unavailable) return <LogoMark className="mx-auto w-[88%]" />

  return (
    <button
      ref={control}
      type="button"
      aria-label="Bubble logo. Drag or use W A S D to rotate. Press Enter to reset."
      className="relative block size-full cursor-grab touch-none rounded-full select-none focus-visible:outline-2 active:cursor-grabbing"
    >
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-0 aspect-square w-full -translate-y-1/2"
      />
    </button>
  )
}
