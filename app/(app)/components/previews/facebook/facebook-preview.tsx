'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { type DocumentMetadata } from '@/lib/og-types'
import { OGImage, PlainUrl, PlatformSection, domain } from '../common'
import type { PlatformPreviewsProps } from '../types'

export function FacebookPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const showLinkCard = Boolean(
    props.isValidUrl && !props.isError && (props.isLoading || props.data)
  )
  const fb = props.data ? effectiveFacebookPreview(props.data) : null

  return (
    <PlatformSection
      name="Facebook"
      containerClassName="facebook"
      previewViewport={props.previewViewport}
    >
      {!showLinkCard && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showLinkCard && (fb || props.isLoading) && (
        <div className="w-[calc(var(--og-image-width)+2px)] overflow-hidden rounded-xl border">
          {props.isLoading
            ? (!fb ||
                fb.imageMode === 'large' ||
                fb.imageMode === 'broken') && (
                <OGImage
                  src={fb?.imageSrc ?? ''}
                  isValidImage={fb?.imageMode !== 'broken'}
                  className="aspect-[1.91/1] w-full rounded-none"
                  isLoading
                  skeletonClassName="bg-border"
                />
              )
            : fb && (
                <>
                  {fb.imageMode === 'large' && (
                    <OGImage
                      src={fb.imageSrc}
                      isValidImage
                      className="aspect-[1.91/1] w-full object-cover"
                      isLoading={false}
                      skeletonClassName="bg-border"
                    />
                  )}
                  {fb.imageMode === 'broken' && (
                    <div
                      className="aspect-[1.91/1] w-full bg-[#f2f3f5]"
                      aria-hidden
                    />
                  )}
                </>
              )}
          <div className="bg-secondary space-y-0.5 border-t px-3 py-2.5 first:border-t-0">
            {props.isLoading ? (
              <>
                <Skeleton className="bg-border h-5 w-20" />
                <Skeleton className="bg-border h-6 w-3/4" />
              </>
            ) : (
              fb && (
                <>
                  <p className="text-muted-foreground text-[12px] tracking-wide uppercase @sm/preview:text-[13px]">
                    {domain(url)}
                  </p>
                  <p className="text-foreground line-clamp-2 text-base leading-snug font-semibold @sm/preview:text-[17px]">
                    {fb.title || domain(url)}
                  </p>
                  {fb.description ? (
                    <p className="text-muted-foreground line-clamp-1 text-base leading-snug @sm/preview:hidden">
                      {fb.description}
                    </p>
                  ) : null}
                </>
              )
            )}
          </div>
        </div>
      )}
    </PlatformSection>
  )
}

/**
 * Facebook link preview: Open Graph only (not Twitter Card). Title falls back to
 * document title, then hostname — matches observed behavior in OG test fixtures.
 */
type FacebookPreviewImageMode = 'large' | 'broken' | 'none'

export function effectiveFacebookPreview(data: DocumentMetadata): {
  title: string
  description: string
  imageMode: FacebookPreviewImageMode
  /** Absolute og:image URL when mode is `large` or `broken` */
  imageSrc: string
} {
  const og = data.openGraph
  const doc = data.doc
  const url = data.url

  function hostnameLabel(): string {
    try {
      return new URL(url).hostname.replace(/^www\./, '')
    } catch {
      return ''
    }
  }

  const title = og.title?.trim() || doc.title?.trim() || hostnameLabel()
  const description = og.description?.trim() || doc.description?.trim() || ''

  const imageSrc = og.image?.trim() ?? ''
  if (!imageSrc) {
    return { title, description, imageMode: 'none', imageSrc: '' }
  }
  if (!og.isValidImage) {
    return { title, description, imageMode: 'broken', imageSrc }
  }
  return { title, description, imageMode: 'large', imageSrc }
}
