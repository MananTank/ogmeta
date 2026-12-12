'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/logo-mark'
import { createRenderer } from './renderer'
import { type BubbleSettings, defaults } from './settings'
import { viewHeight, viewWidth } from './trail'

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

    let frame = 0
    let width = surface.getBoundingClientRect().width
    let tap: { x: number; y: number } | null = null
    let pointer: PointerEvent | null = null
    let speed = 0
    let visible = true
    let time = 0
    let lastTime = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    const draw = (now = performance.now()) => {
      frame = 0
      const floating = speed > 0 && visible && !reduced.matches
      if (floating) {
        if (lastTime) time += (speed * Math.min(now - lastTime, 50)) / 1000
        lastTime = now
      } else {
        lastTime = 0
      }

      const seconds = now / 1000
      if (pointer && !reduced.matches) {
        const rect = surface.getBoundingClientRect()
        renderer.trail.move(
          ((pointer.clientX - rect.left) / rect.width - 0.5) * viewWidth,
          (0.5 - (pointer.clientY - rect.top) / rect.height) * viewHeight,
          seconds
        )
      }
      pointer = null
      if (tap) {
        renderer.pick(tap.x, tap.y, seconds)
        tap = null
      }
      const scale = floating ? 2 : Math.min(4, 2 * window.devicePixelRatio)
      const responding = renderer.draw(
        Math.round(width * scale),
        time,
        seconds,
        reduced.matches
      )
      if (floating || (visible && responding)) schedule()
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    configure.current = (settings) => {
      speed = settings.floatSpeed * 0.64
      renderer.configure(settings)
      if (!frame) draw()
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
    button.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch' || reduced.matches) return
        pointer = event
        schedule()
      },
      options
    )
    button.addEventListener(
      'pointerleave',
      () => {
        pointer = null
        renderer.trail.leave()
      },
      options
    )
    reduced.addEventListener('change', schedule, options)
    surface.addEventListener(
      'webglcontextlost',
      () => setUnavailable(true),
      options
    )
    button.addEventListener(
      'click',
      (event) => {
        if (event.detail === 0) {
          // Keyboard activation touches the center of the O.
          tap = { x: 0.5 - 1 / viewWidth, y: 0.5 }
        } else {
          const rect = surface.getBoundingClientRect()
          tap = {
            x: (event.clientX - rect.left) / rect.width,
            y: (rect.bottom - event.clientY) / rect.height,
          }
        }
        schedule()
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
      aria-label="Poke the og bubble logo"
      className="relative -top-1/2 left-1/2 block h-[calc(150%+min(3.75rem,75%))] w-[160%] -translate-x-1/2 cursor-default touch-manipulation rounded-xl select-none focus-visible:outline-2"
    >
      <canvas
        ref={canvas}
        aria-hidden
        className="pointer-events-none absolute top-(--logo-height) left-0 aspect-[6/5] w-full -translate-y-1/2"
      />
    </button>
  )
}
