'use client'

import dynamic from 'next/dynamic'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LogoMark } from '@/components/logo-mark'
import { bubble } from './bubble'
import { foil } from './foil'
import { orb } from './orb'
import { puff } from './puff'
import { Scene } from './scene'
import { wrap } from './wrap'
import './picker.css'

const BubbleScene = dynamic(() => import('./bubble-scene'), { ssr: false })
const FoilScene = dynamic(() => import('./foil-scene'), { ssr: false })
const designs = [orb, wrap, puff, foil, bubble]
const control =
  'inline-flex min-h-11 min-w-11 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full text-[13px] font-medium text-foreground/65 hover:text-foreground aria-pressed:text-foreground focus-visible:outline-2 motion-safe:transition-[scale,color] motion-safe:active:scale-[0.96]'

export function LogoPicker(props: { initial: number }) {
  const [index, setIndex] = useState(() => {
    // Shared links for Wrap through Bubble previously used v=9 through v=12.
    const initial = props.initial >= 8 ? props.initial - 7 : props.initial
    return designs[initial] ? initial : 0
  })
  const [revision, setRevision] = useState(0)
  const [sizeIndex, setSizeIndex] = useState(2)
  const [maxHeight, setMaxHeight] = useState(200)
  const [original, setOriginal] = useState(false)
  const [paused, setPaused] = useState(true)
  const picker = useRef<HTMLElement>(null)
  const highlight = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const design = designs[index]
  const TunableScene =
    design === bubble ? BubbleScene : design === foil ? FoilScene : null
  const heights = [36, Math.round(maxHeight * 0.72), maxHeight]

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setPaused(reduced.matches)
    sync()
    reduced.addEventListener('change', sync)
    return () => reduced.removeEventListener('change', sync)
  }, [])

  function select(next: number) {
    setIndex(next)
    setRevision((n) => n + 1)
    setOriginal(false)
    const url = new URL(location.href)
    url.searchParams.set('v', String(next + 1))
    history.replaceState(history.state, '', url)
  }

  useLayoutEffect(() => {
    function measure() {
      const available = Math.min(window.innerWidth, window.innerHeight - 180)
      setMaxHeight(Math.max(72, Math.min(200, Math.floor(available / 2.25))))
      const active = picker.current?.querySelector<HTMLElement>('[data-active]')
      const pill = highlight.current
      if (!active || !pill) return
      const { offsetWidth, offsetLeft, offsetTop } = active
      pill.style.width = `${offsetWidth}px`
      pill.style.transform = `translate(${offsetLeft}px, ${offsetTop}px)`
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [index])

  useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() =>
        picker.current?.setAttribute('data-ready', '')
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      )
        return
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('.dialkit-root, input, textarea, select'))
      )
        return
      const number = Number(event.key)
      if (number >= 1 && number <= designs.length) select(number - 1)
      else if (event.key === 'ArrowRight') select((index + 1) % designs.length)
      else if (event.key === 'ArrowLeft')
        select((index + designs.length - 1) % designs.length)
      else if (event.key.toLowerCase() === 'r') select(index)
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [index])

  const selector = (
    <nav className="proto-picker" aria-label="Prototype variants" ref={picker}>
      <span
        className="proto-picker-highlight"
        ref={highlight}
        aria-hidden="true"
      />
      {designs.map((item, i) => (
        <button
          key={item.name}
          className="proto-picker-item"
          data-active={i === index ? '' : undefined}
          aria-current={i === index ? 'true' : undefined}
          onClick={() => select(i)}
        >
          {item.name}
        </button>
      ))}
    </nav>
  )

  return (
    <main className="relative grid h-dvh place-items-center overflow-clip select-none">
      {/* The test layout's React Grab toolbar otherwise captures the middle picker button. */}
      <style>{`html:has(.proto-picker) [data-react-grab="true"] { display: none; }`}</style>
      <header className="absolute inset-x-4 top-3 flex items-center justify-between sm:inset-x-8 sm:top-5">
        <h1 className="text-base font-semibold tracking-[-0.045em]">
          ogmeta<span className="text-foreground/55">.app</span>
        </h1>
        {'floatSpeed' in design && !original && (
          <button
            className={control}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? 'Play' : 'Pause'}
          </button>
        )}
        <button
          className={control}
          onClick={() => setOriginal((value) => !value)}
        >
          <LogoMark className="h-3.5 w-auto" />
          {original ? `Back to ${design.name}` : 'Original'}
        </button>
      </header>

      <div
        className="relative grid aspect-square place-items-center"
        style={{ width: heights[sizeIndex] * 2.25 }}
      >
        <div
          className={
            original ? 'invisible absolute inset-0' : 'absolute inset-0'
          }
        >
          <canvas
            ref={canvas}
            aria-hidden
            className="pointer-events-none absolute top-1/2 aspect-square w-full -translate-y-1/2"
          />
          {TunableScene ? (
            <TunableScene
              key={revision}
              canvas={canvas}
              paused={paused}
              original={original}
            />
          ) : (
            <Scene
              key={revision}
              canvas={canvas}
              design={design}
              paused={paused || original}
            />
          )}
        </div>
        {original && <LogoMark className="w-[88%]" />}
      </div>

      <div className="absolute inset-x-0 bottom-[76px] flex flex-col items-center gap-1">
        <p
          className="text-foreground/60 text-[13px] max-[480px]:text-xs [@media(max-height:520px)]:hidden"
          aria-live="polite"
        >
          {original ? (
            'Original mark'
          ) : (
            <>
              <span className="sr-only">{design.name}. </span>Drag to rotate ·
              Tap to reset
            </>
          )}
        </p>
        <div
          role="group"
          aria-label="Logo height"
          className="flex items-center tabular-nums"
        >
          {heights.map((height, i) => (
            <button
              key={i}
              className={control}
              aria-label={`${height} pixels`}
              aria-pressed={sizeIndex === i}
              onClick={() => setSizeIndex(i)}
            >
              <span
                className={
                  sizeIndex === i ? 'bg-muted rounded-full px-2.5 py-1' : ''
                }
              >
                {height}
              </span>
            </button>
          ))}
          <span className="text-foreground/60 text-xs" aria-hidden>
            px
          </span>
        </div>
      </div>
      {selector}
    </main>
  )
}
