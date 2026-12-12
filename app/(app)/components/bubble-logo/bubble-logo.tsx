'use client'

import { type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/logo-mark'
import { cn } from '@/lib/utils'
import { createRenderer } from './renderer'
import { type BubbleSettings, defaults } from './settings'
import { maxBubbles } from './trail'

const holdDelay = 0.2

export function BubbleLogo(props: {
  fullPage?: boolean
  settings?: BubbleSettings
  spawnRef?: RefObject<((width: number) => void) | null>
}) {
  const { spawnRef } = props
  const [unavailable, setUnavailable] = useState(false)
  const control = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const configure = useRef<((settings: BubbleSettings) => void) | null>(null)

  useLayoutEffect(() => {
    const button = control.current
    const surface = canvas.current
    const logo = button?.parentElement
    if (!button || !surface || !logo) return
    const renderer = createRenderer(surface)
    if (!renderer) {
      setUnavailable(true)
      return
    }

    // Anchor scene units to the logo box so a wider canvas doesn't stretch the letters.
    const measure = () => {
      const rect = surface.getBoundingClientRect()
      const box = logo.getBoundingClientRect()
      const units = 2.12 / box.height
      return {
        units,
        width: rect.width * units,
        height: rect.height * units,
        top: (box.top + box.height / 2 - rect.top) * units,
      }
    }
    let view = measure()
    let frame = 0
    let queuedBubbles = 0
    let inputWidth = 0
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
        x: (event.clientX - rect.left - rect.width / 2) * view.units,
        y: view.top - (event.clientY - rect.top) * view.units,
      }
    }

    const pick = (x: number, y: number, now: number) =>
      renderer.pick(0.5 + x / view.width, 1 + (y - view.top) / view.height, now)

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
      for (let i = 0; i < queuedBubbles; i++) {
        renderer.trail.sprout(
          inputWidth * view.units,
          view.top - view.height,
          seconds
        )
      }
      queuedBubbles = 0
      if (pointer && !reduced.matches) {
        const { x, y } = position(pointer)
        if (press) {
          // Let the pointer take over from the initial lift as the user drags.
          const travel = Math.hypot(x - press.x, y - press.y)
          press.lift *= Math.exp(-1.5 * travel)
          press.x = x
          press.y = y
        } else {
          renderer.trail.move(x, y, seconds)
        }
      }
      pointer = null
      if (press && !reduced.matches) {
        const age = seconds - press.start - holdDelay
        if (age >= 0) {
          const { x, y } = press
          if (!press.blowing) {
            press.blowing = true
            // A bubble blown inside a letter has to reach its rim to be visible.
            if (pick(x, y, seconds)) {
              press.lift = Math.max(0, 0.94 - y)
            }
          }
          renderer.trail.blow(
            x,
            y + press.lift * (1 - Math.exp(-6 * age)),
            age,
            seconds,
            view.top
          )
        }
      }
      if (tap) {
        pick(tap.x, tap.y, seconds)
        if (!reduced.matches) {
          renderer.trail.burst(tap.x, tap.y, seconds)
        }
        tap = null
      }
      const scale = floating ? 2 : Math.min(4, 2 * window.devicePixelRatio)
      const responding = renderer.draw(
        view,
        scale,
        time,
        seconds,
        reduced.matches
      )
      if (floating || (visible && (responding || press))) schedule()
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    if (spawnRef) {
      spawnRef.current = (width) => {
        if (reduced.matches || !visible) return
        inputWidth = width
        queuedBubbles = Math.min(queuedBubbles + 1, maxBubbles)
        schedule()
      }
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
    visibility.observe(surface)
    const resize = new ResizeObserver(() => {
      view = measure()
      schedule()
    })
    resize.observe(surface)
    resize.observe(logo)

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
          tap = { x: -1, y: 0 }
        } else {
          if (suppressClick) return
          tap = position(event)
        }
        schedule()
      },
      options
    )

    return () => {
      if (spawnRef) spawnRef.current = null
      configure.current = null
      events.abort()
      visibility.disconnect()
      resize.disconnect()
      cancelAnimationFrame(frame)
      renderer.dispose()
    }
  }, [unavailable, spawnRef])

  useLayoutEffect(() => {
    configure.current?.(props.settings ?? defaults)
  }, [props.settings])

  if (unavailable) return <LogoMark className="mx-auto w-[88%]" />

  return (
    <>
      <button
        ref={control}
        type="button"
        aria-label="Poke the og bubble logo"
        className={cn(
          'block cursor-default touch-manipulation select-none focus-visible:outline-2',
          props.fullPage
            ? 'absolute inset-0 size-full focus-visible:-outline-offset-2'
            : 'relative -top-1/2 left-1/2 h-[calc(150%+min(3.75rem,75%))] w-[160%] -translate-x-1/2 rounded-xl'
        )}
      />
      <canvas
        ref={canvas}
        aria-hidden
        className={cn(
          'pointer-events-none absolute top-0 h-full',
          props.fullPage
            ? 'left-0 w-full'
            : 'left-1/2 w-[calc(var(--logo-height)*3.6)] min-w-[min(600px,100vw)] -translate-x-1/2'
        )}
      />
    </>
  )
}
