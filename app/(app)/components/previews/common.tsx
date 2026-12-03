'use client'

import * as React from 'react'
import { ImageIcon, ScanTextIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Skeleton } from 'skullet/react'
import { AnnotationOverlay } from './annotation-overlay'
import { tagAttributes, type Tag } from './tags'
import type { PlatformName } from './types'

export function domain(url: string) {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return url
  }
}

/** The page's og:image and twitter:image URLs that serve GIFs */
export const GifImagesContext = React.createContext<ReadonlySet<string>>(
  new Set()
)
/** True once `src` is downloaded and decoded, or has failed to load. */
function useImageSettled(src: string | null) {
  const [settledSrc, setSettledSrc] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!src) return
    let ignore = false
    const settle = () => {
      if (!ignore) setSettledSrc(src)
    }
    const image = new Image()
    image.src = src
    image.decode().then(settle, settle)
    return () => {
      ignore = true
    }
  }, [src])

  return settledSrc === src
}

/** Callers pass the size and corner radius. */
export function OGImage(props: {
  src: string
  isValidImage: boolean
  className?: string
  isLoading?: boolean
  /** Plays a GIF on repeat, for platforms that animate them. Otherwise shows its first frame. */
  animateGif?: boolean
  tag?: Tag | string | null
}) {
  const hasImage = Boolean(props.src && props.isValidImage)
  const src = React.useContext(GifImagesContext).has(props.src)
    ? `/api/gif?mode=${props.animateGif ? 'loop' : 'still'}&url=${encodeURIComponent(props.src)}`
    : props.src
  const isSettled = useImageSettled(hasImage && !props.isLoading ? src : null)
  // Skullet fades in images that are still downloading, so wait for the image
  // before revealing it. That way the sweep runs over the image itself.
  const showSkeleton = props.isLoading || (hasImage && !isSettled)

  return (
    <Skeleton loading={showSkeleton} className="shrink-0">
      {showSkeleton ? (
        <div skullet-block="" className={props.className} />
      ) : hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt="og preview"
          {...tagAttributes(props.tag)}
          className={cn(
            'block object-cover outline-1 -outline-offset-1 outline-black/5',
            props.className
          )}
        />
      ) : (
        <div
          className={cn(
            'bg-muted flex items-center justify-center',
            props.className
          )}
        >
          <ImageIcon className="text-muted-foreground size-6" />
        </div>
      )}
    </Skeleton>
  )
}

export function PreviewCard(props: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'bg-card shadow-soft squircle-2xl overflow-hidden',
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

export function PreviewTitle(props: {
  className?: string
  tag?: Tag | string | null
  children: React.ReactNode
}) {
  return (
    <p
      {...tagAttributes(props.tag)}
      className={cn(
        'text-foreground line-clamp-2 text-[15px] leading-5 font-medium tracking-[-0.24px] text-pretty',
        props.className
      )}
    >
      {props.children}
    </p>
  )
}

/** Descriptions and domains. */
export function PreviewText(props: {
  className?: string
  tag?: Tag | string | null
  children: React.ReactNode
}) {
  return (
    <p
      {...tagAttributes(props.tag)}
      className={cn(
        'text-muted-foreground text-[13px] leading-[18px] text-pretty',
        props.className
      )}
    >
      {props.children}
    </p>
  )
}

/** `sample` is never shown: its lines are measured to draw the skeleton. */
export function PreviewTextReveal(props: {
  isLoading: boolean
  sample: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <Skeleton loading={props.isLoading} className={props.className}>
      <div className="space-y-0.5">
        {props.isLoading ? props.sample : props.children}
      </div>
    </Skeleton>
  )
}

export const SAMPLE_TITLE = 'A typical title of a linked page'
export const SAMPLE_DESCRIPTION =
  'A typical description of a linked page, about one line long'
export const SAMPLE_DOMAIN = 'example.com'

export function PlatformSection(props: {
  name: PlatformName
  children: React.ReactNode
}) {
  const [showAnnotations, setShowAnnotations] = React.useState(true)
  // State rather than refs: the overlay sets up in a layout effect, which runs before this article's ref is attached
  const [section, setSection] = React.useState<HTMLElement | null>(null)
  const [content, setContent] = React.useState<HTMLDivElement | null>(null)

  return (
    <article
      ref={setSection}
      className="bg-muted/50 max-md:squircle-3xl relative flex min-h-[480px] flex-col md:aspect-square md:rounded-full"
    >
      {/* On a circle, 15% padding keeps the previews inside its curve */}
      <div className="flex flex-1 flex-col px-6 py-20 sm:px-14 md:p-[15%]">
        <div
          ref={setContent}
          className="@container/preview mx-auto my-auto flex w-full shrink-0 flex-col items-center"
        >
          {props.children}
        </div>
      </div>
      {showAnnotations && section && content && (
        <AnnotationOverlay section={section} content={content} />
      )}

      <h2 className="text-muted-foreground/70 absolute inset-x-0 top-8 text-center text-xs tracking-[0.15em] uppercase md:sr-only">
        {props.name}
      </h2>
      <CurvedTitle name={props.name} />

      <button
        type="button"
        aria-pressed={showAnnotations}
        aria-label={`${props.name} annotations`}
        title={showAnnotations ? 'Hide annotations' : 'Show annotations'}
        onClick={() => setShowAnnotations(!showAnnotations)}
        className={cn(
          'focus-visible:ring-ring/50 absolute bottom-6 left-1/2 z-20 flex size-8 -translate-x-1/2 cursor-pointer items-center justify-center rounded-full transition-[color,background-color,scale] duration-150 ease-out outline-none hover:bg-black/[0.04] focus-visible:ring-[3px] active:scale-[0.94] motion-reduce:transition-none',
          showAnnotations
            ? 'text-foreground'
            : 'text-muted-foreground/60 hover:text-muted-foreground'
        )}
      >
        <ScanTextIcon className="size-4" aria-hidden />
      </button>
    </article>
  )
}

/** Distance from the top of the circle to the title's baseline, matching `top-8`. */
const CURVED_TITLE_BASELINE = 44

/** The section title bent along the top of the circle, shown where sections are circles. */
function CurvedTitle(props: { name: PlatformName }) {
  const svgRef = React.useRef<SVGSVGElement>(null)
  const [size, setSize] = React.useState(0)

  React.useLayoutEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const observer = new ResizeObserver(([entry]) =>
      setSize(entry.contentRect.width)
    )
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  const center = size / 2
  const radius = center - CURVED_TITLE_BASELINE
  const pathId = `platform-title-${props.name}`

  return (
    <svg
      ref={svgRef}
      aria-hidden
      viewBox={`0 0 ${size} ${size}`}
      className="pointer-events-none absolute inset-0 hidden size-full md:block"
    >
      {radius > 0 && (
        <>
          <path
            id={pathId}
            fill="none"
            d={`M ${center - radius} ${center} A ${radius} ${radius} 0 0 1 ${center + radius} ${center}`}
          />
          <text className="fill-muted-foreground/70 text-xs tracking-[0.2em] uppercase">
            <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
              {props.name}
            </textPath>
          </text>
        </>
      )}
    </svg>
  )
}

/** What a platform shows when it has no preview for the link: just the URL. */
export function PlainUrl(props: { url: string; isValidUrl: boolean }) {
  if (!props.url) return null

  if (!props.isValidUrl) {
    return (
      <p className="text-foreground max-w-full text-[15px] break-all">
        {props.url}
      </p>
    )
  }

  return (
    <a
      className="text-foreground max-w-full text-[15px] break-all underline decoration-black/20 underline-offset-4 hover:decoration-current"
      href={props.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {props.url}
    </a>
  )
}
