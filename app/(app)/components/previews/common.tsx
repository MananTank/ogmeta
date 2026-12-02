'use client'

import * as React from 'react'
import { ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PreviewViewport } from '@/lib/preview-viewport'
import { Skeleton } from 'skullet/react'
import { PlatformIcon, type PlatformName } from './platform-icon'

export function domain(url: string) {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return url
  }
}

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
}) {
  const hasImage = Boolean(props.src && props.isValidImage)
  const isSettled = useImageSettled(
    hasImage && !props.isLoading ? props.src : null
  )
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
          src={props.src}
          alt="og preview"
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
        'bg-card shadow-soft overflow-hidden rounded-2xl',
        props.className
      )}
    >
      {props.children}
    </div>
  )
}

export function PreviewTitle(props: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <p
      className={cn(
        'text-foreground line-clamp-2 text-[15px] leading-5 font-medium tracking-[-0.24px] text-pretty',
        props.className
      )}
    >
      {props.children}
    </p>
  )
}

/** Descriptions, domains and site names. */
export function PreviewText(props: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <p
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
  previewViewport?: PreviewViewport
}) {
  const viewport = props.previewViewport ?? 'desktop'

  return (
    <section className="relative mx-auto w-full max-w-[976px]">
      <h2 className="sr-only">{props.name}</h2>

      {/* Outer radius = inner 16px + 4px padding + 1px border */}
      <div className="h-[700px] rounded-[21px] border border-black/[0.06] p-1">
        <div
          data-preview-viewport={viewport}
          className="bg-section-card relative h-full overflow-hidden rounded-2xl border border-black/[0.06]"
        >
          {/* Long descriptions scroll so every section keeps the same height */}
          <div className="flex h-full flex-col overflow-y-auto px-3 py-16 sm:px-4 lg:py-6">
            <div
              className={cn(
                '@container/preview',
                'mx-auto my-auto flex w-full shrink-0 flex-col items-center',
                // Below theme `container-sm` (24rem) so `@sm/preview:` stays off in mobile preview mode.
                props.previewViewport === 'mobile' && 'max-w-[380px]'
              )}
            >
              {props.children}
            </div>
          </div>

          <div className="bg-background shadow-soft text-muted-foreground absolute top-4 right-4 flex size-9 items-center justify-center rounded-full">
            <PlatformIcon name={props.name} className="size-4" />
          </div>
        </div>
      </div>
    </section>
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
