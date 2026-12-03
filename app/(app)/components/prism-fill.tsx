'use client'

import { useEffect, useRef, useState } from 'react'
import PrismFilm from '@/components/originkit/ui/prism-film'
import type { ImagePalette } from '@/lib/palette-types'
import { cn } from '@/lib/utils'

const FADE_TO_TOP = 'linear-gradient(to bottom, transparent, black)'

/** PrismFilm's own defaults */
const DEFAULT_PALETTE: ImagePalette = ['#FF5FA2', '#6C7BFF']
const COLOR_TWEEN_MS = 800
/** Reproduces any palette of 2, 3 or 4 colors exactly: 6 divides by 1, 2 and 3 */
const GRADIENT_STOPS = 7

/**
 * Fills the nearest positioned parent with the Prism Film shader, fading out toward the
 * top into whatever is behind it. The shader runs only while it's near the viewport, and
 * fades in each time it starts.
 */
export function PrismFill(props: {
  /** The shader can't read CSS variables, so this must be a literal color. */
  background: string
  /** Ribbon colors. Null uses PrismFilm's defaults. */
  palette: ImagePalette | null
  /** PrismFilm's ribbon scale, 50 to 200 */
  size?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [isNearView, setIsNearView] = useState(false)
  const [isDrawn, setIsDrawn] = useState(false)
  const colors = useTweenedPalette(props.palette ?? DEFAULT_PALETTE)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsNearView(entry.isIntersecting)
        if (!entry.isIntersecting) setIsDrawn(false)
      },
      { rootMargin: '200px' }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!isNearView) return
    const canvas = ref.current?.querySelector('canvas')
    // PrismFilm draws its first frame in a requestAnimationFrame scheduled from its
    // own effect, which runs before this one, so this callback runs after that draw.
    const frame = requestAnimationFrame(() => setIsDrawn(true))
    return () => {
      cancelAnimationFrame(frame)
      // Browsers cap live WebGL contexts, so free this one once the canvas is gone.
      // Strict Mode re-runs effects on a canvas that stays mounted, which must keep it.
      setTimeout(() => {
        if (canvas && !canvas.isConnected) {
          canvas
            .getContext('webgl2')
            ?.getExtension('WEBGL_lose_context')
            ?.loseContext()
        }
      })
    }
  }, [isNearView])

  return (
    <div
      ref={ref}
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden',
        props.className
      )}
    >
      {isNearView && (
        <div
          className={cn(
            'absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none',
            isDrawn ? 'opacity-100' : 'opacity-0'
          )}
          style={{ maskImage: FADE_TO_TOP }}
        >
          <PrismFilm
            background={props.background}
            colors={colors}
            size={props.size}
            style={{ minWidth: 0, minHeight: 0 }}
          />
        </div>
      )}
    </div>
  )
}

type RGB = [number, number, number]

/**
 * Eases from the gradient shown so far to `palette`, hex colors, whenever it changes.
 * Palettes of different lengths can't be eased stop by stop, so both are resampled to
 * the same number of stops first.
 */
function useTweenedPalette(palette: ImagePalette) {
  const key = palette.join(',')
  const [colors, setColors] = useState(() => resample(palette).map(toCss))
  const shownRef = useRef<RGB[]>(resample(palette))

  useEffect(() => {
    const from = shownRef.current
    const to = resample(key.split(','))
    if (
      from.every((rgb, i) => rgb.every((channel, c) => channel === to[i][c]))
    ) {
      return
    }
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min((now - start) / COLOR_TWEEN_MS, 1)
      const eased = 1 - (1 - t) ** 3
      const stops = from.map(
        (rgb, i) =>
          rgb.map((channel, c) => channel + (to[i][c] - channel) * eased) as RGB
      )
      shownRef.current = stops
      setColors(stops.map(toCss))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [key])

  return colors
}

/** The palette as a gradient, sampled at evenly spaced stops */
function resample(palette: ImagePalette): RGB[] {
  const rgb = palette.map(hexToRgb)
  const last = rgb.length - 1
  return Array.from({ length: GRADIENT_STOPS }, (_, stop) => {
    const x = (stop / (GRADIENT_STOPS - 1)) * last
    const i = Math.min(Math.floor(x), Math.max(last - 1, 0))
    const j = Math.min(i + 1, last)
    const t = x - i
    return rgb[i].map(
      (channel, c) => channel + (rgb[j][c] - channel) * t
    ) as RGB
  })
}

function toCss(rgb: RGB) {
  return `rgb(${rgb.map(Math.round).join(', ')})`
}

function hexToRgb(hex: string): RGB {
  const value = parseInt(hex.slice(1, 7), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}
