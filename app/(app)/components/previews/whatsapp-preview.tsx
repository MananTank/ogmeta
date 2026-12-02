'use client'

import { LinkIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { OGImage, PlainUrl, PlatformSection, domain } from './common'
import type { PlatformPreviewsProps } from './types'

export function WhatsAppPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const og = props.data?.openGraph
  const showPreview =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || (og?.image && og.isValidImage))

  return (
    <PlatformSection
      name="WhatsApp"
      containerClassName="whatsapp"
      previewViewport={props.previewViewport}
    >
      {!showPreview && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showPreview && (
        <div className="bg-card shadow-soft w-(--og-image-width) overflow-hidden rounded-lg">
          <OGImage
            src={og?.image ?? ''}
            isValidImage={og?.isValidImage ?? false}
            className="aspect-[1.91/1] w-full rounded-t-lg object-cover"
            isLoading={props.isLoading}
            skeletonClassName="bg-border"
          />
          <div className="space-y-1.5 p-3">
            {props.isLoading ? (
              <>
                <Skeleton className="bg-border h-4 w-3/4" />
                <Skeleton className="bg-border h-3 w-full" />
                <Skeleton className="bg-border h-3 w-24" />
              </>
            ) : (
              <>
                <p className="text-foreground text-sm leading-snug font-semibold">
                  {og?.title || '—'}
                </p>
                <p className="text-muted-foreground line-clamp-5 text-xs">
                  {og?.description}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LinkIcon className="text-foreground size-2.5" />
                    <span className="text-foreground text-xs">
                      {domain(url)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </PlatformSection>
  )
}
