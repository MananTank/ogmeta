'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/logo-mark'
import { createRenderer } from './renderer'
import { type BubbleSettings, defaults } from './settings'
import { viewHeight, viewWidth } from './trail'

const holdDelay = 0.2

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
    let press: {
      id: number
      start: number
      x: number
      y: number
      blowing: boolean
      lift: number
    } | null = null
    let suppressClick = false
    let speed = 0
    let visible = true
    let time = 0
    let lastTime = 0
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

    const position = (event: MouseEvent) => {
      const rect = surface.getBoundingClientRect()
      return {
        x: (event.clientX - rect.left) / rect.width,
        y: (rect.bottom - event.clientY) / rect.height,
      }
    }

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
        const { x, y } = position(pointer)
        if (press) {
          // Let the pointer take over from the initial lift as the user drags.
          const travel = Math.hypot(
            (x - press.x) * viewWidth,
            (y - press.y) * viewHeight
          )
          press.lift *= Math.exp(-1.5 * travel)
          press.x = x
          press.y = y
        } else {
          renderer.trail.move(
            (x - 0.5) * viewWidth,
            (y - 0.5) * viewHeight,
            seconds
          )
        }
      }
      pointer = null
      if (press && !reduced.matches) {
        const age = seconds - press.start - holdDelay
        if (age >= 0) {
          const x = (press.x - 0.5) * viewWidth
          const y = (press.y - 0.5) * viewHeight
          if (!press.blowing) {
            press.blowing = true
            // A bubble blown inside a letter has to reach its rim to be visible.
            if (renderer.pick(press.x, press.y, seconds)) {
              press.lift = Math.max(0, 0.94 - y)
            }
          }
          renderer.trail.blow(
            x,
            y + press.lift * (1 - Math.exp(-6 * age)),
            age,
            seconds
          )
        }
      }
      if (tap) {
        renderer.pick(tap.x, tap.y, seconds)
        if (!reduced.matches) {
          renderer.trail.burst(
            (tap.x - 0.5) * viewWidth,
            (tap.y - 0.5) * viewHeight,
            seconds
          )
        }
        tap = null
      }
      const scale = floating ? 2 : Math.min(4, 2 * window.devicePixelRatio)
      const responding = renderer.draw(
        Math.round(width * scale),
        time,
        seconds,
        reduced.matches
      )
      if (floating || (visible && (responding || press))) schedule()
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
    const finishPress = (cancelled: boolean) => {
      if (!press) return
      suppressClick = cancelled || press.blowing
      renderer.trail.finishBlowing(cancelled)
      pointer = null
      press = null
      schedule()
    }
    button.addEventListener(
      'pointerdown',
      (event) => {
        if (!event.isPrimary || event.button !== 0 || press) return
        suppressClick = false
        if (reduced.matches) return
        button.setPointerCapture(event.pointerId)
        pointer = null
        renderer.trail.leave()
        press = {
          id: event.pointerId,
          start: performance.now() / 1000,
          ...position(event),
          blowing: false,
          lift: 0,
        }
        schedule()
      },
      options
    )
    button.addEventListener(
      'pointerup',
      (event) => {
        if (press?.id === event.pointerId) finishPress(false)
      },
      options
    )
    const cancelPress = (event: PointerEvent) => {
      if (press?.id === event.pointerId) finishPress(true)
    }
    button.addEventListener('pointercancel', cancelPress, options)
    button.addEventListener('lostpointercapture', cancelPress, options)
    window.addEventListener('blur', () => finishPress(true), options)
    button.addEventListener(
      'pointermove',
      (event) => {
        if (reduced.matches || !event.isPrimary) return
        if (
          press ? event.pointerId !== press.id : event.pointerType === 'touch'
        )
          return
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
    reduced.addEventListener(
      'change',
      () => {
        if (reduced.matches) finishPress(true)
        schedule()
      },
      options
    )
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
          if (suppressClick) return
          tap = position(event)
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
