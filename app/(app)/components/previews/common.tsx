'use client'

import * as React from 'react'
import { ImageIcon, ScanTextIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Skeleton } from 'skullet/react'
import { AnnotationOverlay } from './annotation-overlay'
import { tagAttributes, type Tag } from './tags'
import type { PlatformName, PlatformPreviewsProps } from './types'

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

/** Padded card with rounded media, and the text reveal above or below it. */
export function InsetPreviewCard(props: {
  headerPosition: 'top' | 'bottom'
  isLoading: boolean
  sample: React.ReactNode
  media?: React.ReactNode
  children: React.ReactNode
}) {
  const header = (
    <PreviewTextReveal
      isLoading={props.isLoading}
      sample={props.sample}
      className={cn(
        'p-3',
        props.media && (props.headerPosition === 'top' ? 'mb-2' : 'mt-2')
      )}
    >
      {props.children}
    </PreviewTextReveal>
  )

  return (
    <PreviewCard className="w-[calc(var(--og-image-width)+16px)] p-2">
      {props.headerPosition === 'top' && header}
      {props.media}
      {props.headerPosition === 'bottom' && header}
    </PreviewCard>
  )
}

export const SAMPLE_TITLE = 'A typical title of a linked page'
export const SAMPLE_DESCRIPTION =
  'A typical description of a linked page, about one line long'
export const SAMPLE_DOMAIN = 'example.com'

export function PlatformSection(props: {
  name: PlatformName
  hasPreview: boolean
  /** Why the platform shows no preview for the link, shown in place of one */
  noPreview?: React.ReactNode
  children?: React.ReactNode
}) {
  const hasPreview = props.hasPreview
  const [showAnnotations, setShowAnnotations] = React.useState(true)
  // State rather than refs: the overlay sets up in a layout effect, which runs before this article's ref is attached
  const [section, setSection] = React.useState<HTMLElement | null>(null)
  const [content, setContent] = React.useState<HTMLDivElement | null>(null)

  return (
    <article
      ref={setSection}
      className="bg-muted/50 max-md:squircle-3xl relative flex min-h-[800px] flex-col md:min-h-[480px] md:aspect-square md:rounded-full"
    >
      {/* Room above and below for a row of annotations, clear of the name and toggle. On a circle, 15% padding keeps the previews inside its curve */}
      <div className="flex flex-1 flex-col px-6 pt-44 pb-46 sm:px-14 md:p-[15%]">
        <div
          ref={setContent}
          className="@container/preview mx-auto my-auto flex w-full shrink-0 flex-col items-center"
        >
          {hasPreview
            ? props.children
            : props.noPreview && <NoPreview reason={props.noPreview} />}
        </div>
      </div>
      {hasPreview && showAnnotations && section && content && (
        <AnnotationOverlay section={section} content={content} />
      )}

      <h2 className="text-muted-foreground/70 absolute inset-x-0 top-8 text-center text-xs tracking-[0.15em] uppercase md:sr-only">
        {props.name}
      </h2>
      <CurvedTitle name={props.name} />

      {hasPreview && (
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
      )}
    </article>
  )
}

/** An empty slot the size and shape of a card, so the layout holds when a preview comes and goes */
function NoPreview(props: { reason: React.ReactNode }) {
  return (
    <div className="squircle-2xl border-foreground/15 animate-in fade-in flex aspect-[1.91/1] w-(--og-image-width) flex-col items-center justify-center gap-2 border border-dashed px-6 py-8 text-center duration-300 ease-out motion-reduce:animate-none">
      <p className="text-foreground animate-in fade-in slide-in-from-bottom-1 fill-mode-backwards text-[15px] leading-5 font-medium tracking-[-0.24px] delay-75 duration-300 ease-out motion-reduce:animate-none">
        No preview
      </p>
      <p className="text-muted-foreground animate-in fade-in slide-in-from-bottom-1 fill-mode-backwards max-w-[340px] text-[13px] leading-6 text-balance delay-150 duration-300 ease-out motion-reduce:animate-none">
        {props.reason}
      </p>
    </div>
  )
}

/** A tag named in running text, styled like the annotations' badges */
export function TagName(props: { children: React.ReactNode }) {
  return (
    <span className="bg-background text-muted-foreground mx-0.5 inline-block rounded-[6px] px-1.5 text-xs leading-5 font-medium whitespace-nowrap shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05)] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[10px]">
      {props.children}
    </span>
  )
}

/**
 * Why a platform shows no preview: a problem with the link itself, or else
 * `platformReason`, the platform's own rule the page doesn't meet. Nothing
 * until the link is read from the address bar.
 */
export function whyNoPreview(
  props: PlatformPreviewsProps,
  platformReason: React.ReactNode
): React.ReactNode {
  if (!props.isURLReady) return null
  if (!props.urlInput) return 'Enter a link to see how it shows up here'
  if (!props.isValidUrl) return "This isn't a valid link"
  if (props.isError) return "The page couldn't be fetched"
  return platformReason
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
