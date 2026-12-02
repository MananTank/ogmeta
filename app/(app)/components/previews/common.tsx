'use client'

import * as React from 'react'
import { ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PreviewViewport } from '@/lib/preview-viewport'
import { Skeleton } from '@/components/ui/skeleton'
import { PlatformIcon, type PlatformName } from './platform-icon'

export function domain(url: string) {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return url
  }
}

export function OGImage(props: {
  src: string
  isValidImage: boolean
  className?: string
  isLoading?: boolean
  skeletonClassName?: string
}) {
  if (props.isLoading) {
    return <Skeleton className={cn(props.className, props.skeletonClassName)} />
  }

  if (!props.src || !props.isValidImage) {
    return (
      <div
        className={cn(
          'bg-muted items-center justify-center',
          props.className,
          'flex'
        )}
      >
        <ImageIcon className="text-muted-foreground size-6" />
      </div>
    )
  }

  // eslint-disable-next-line @next/next/no-img-element
  return <img src={props.src} alt="og preview" className={props.className} />
}

export function PlatformSection(props: {
  containerClassName?: string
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
          <div className="flex h-full flex-col overflow-y-auto px-3 py-16 sm:px-4 md:py-6">
            <div
              className={cn(
                '@container/preview',
                'mx-auto my-auto flex w-full shrink-0 flex-col items-center',
                props.containerClassName,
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
      className="text-link max-w-full text-[15px] break-all hover:underline"
      href={props.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {props.url}
    </a>
  )
}
