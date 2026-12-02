'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { type DocumentMetadata } from '@/lib/og-types'
import { OGImage, PlainUrl, PlatformSection, domain } from '../common'
import type { PlatformPreviewsProps } from '../types'

export function LinkedInPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const effective = props.data ? effectiveLinkedInPreview(props.data) : null

  const showLinkCard =
    props.isValidUrl && !props.isError && (props.isLoading || props.data)

  return (
    <PlatformSection
      name="LinkedIn"
      containerClassName="linkedin"
      previewViewport={props.previewViewport}
    >
      {!showLinkCard && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showLinkCard && (
        <div className="bg-card w-full max-w-[518px] overflow-hidden rounded-lg border">
          {props.isLoading ? (
            <div className="fade-in-0 animate-in flex p-3 duration-300">
              <Skeleton className="bg-border h-[72px] w-[128px] shrink-0 rounded-md" />
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-3 py-2">
                <Skeleton className="bg-border h-4 w-3/4" />
                <Skeleton className="bg-border h-3 w-20" />
              </div>
            </div>
          ) : effective ? (
            effective.showImage ? (
              <div className="fade-in-0 animate-in flex p-3 duration-300">
                <OGImage
                  src={effective.imageSrc}
                  isValidImage
                  className="h-[72px] w-[128px] shrink-0 rounded-md object-cover"
                  isLoading={false}
                  skeletonClassName="bg-secondary"
                />
                <div className="flex min-w-0 flex-1 flex-col justify-center px-3 py-2">
                  <p className="text-foreground line-clamp-2 text-sm leading-snug font-semibold">
                    {effective.title}
                  </p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {domain(url)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="fade-in-0 animate-in flex flex-col gap-0.5 px-3 py-2.5 duration-300">
                <p className="text-foreground line-clamp-2 text-sm leading-snug font-semibold">
                  {effective.title}
                </p>
                <p className="text-muted-foreground text-xs leading-snug">
                  {domain(url)}
                </p>
                {effective.description ? (
                  <p className="text-muted-foreground line-clamp-3 text-xs leading-snug">
                    {effective.description}
                  </p>
                ) : null}
              </div>
            )
          ) : null}
        </div>
      )}
    </PlatformSection>
  )
}

const LINKEDIN_FALLBACK_TITLE = 'Web Link'

export function effectiveLinkedInPreview(data: DocumentMetadata): {
  title: string
  description: string
  showImage: boolean
  imageSrc: string
} {
  const og = data.openGraph
  const doc = data.doc

  const title = og.title?.trim() || doc.title?.trim() || LINKEDIN_FALLBACK_TITLE

  const description = og.description?.trim() || doc.description?.trim() || ''

  const imageSrc = og.image?.trim() ?? ''
  const showImage = Boolean(imageSrc) && og.isValidImage

  return { title, description, showImage, imageSrc }
}
