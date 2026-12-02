'use client'

import { type DocumentMetadata } from '@/lib/og-types'
import {
  domain,
  OGImage,
  PlainUrl,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTextReveal,
  PreviewTitle,
  SAMPLE_DOMAIN,
  SAMPLE_TITLE,
} from '../common'
import type { PlatformPreviewsProps } from '../types'

export function LinkedInPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const effective = props.data ? effectiveLinkedInPreview(props.data) : null

  const showLinkCard =
    props.isValidUrl && !props.isError && (props.isLoading || props.data)

  return (
    <PlatformSection name="LinkedIn" previewViewport={props.previewViewport}>
      {!showLinkCard && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showLinkCard && (
        <PreviewCard className="flex w-(--og-image-width) p-2">
          {(props.isLoading || effective?.showImage) && (
            <OGImage
              src={effective?.imageSrc ?? ''}
              isValidImage
              className="h-[72px] w-[128px] rounded-lg @sm/preview:h-[99px] @sm/preview:w-44"
              isLoading={props.isLoading}
            />
          )}
          <PreviewTextReveal
            isLoading={props.isLoading || !effective}
            className="min-w-0 flex-1 self-center px-3 py-1.5"
            sample={
              <>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText>{SAMPLE_DOMAIN}</PreviewText>
              </>
            }
          >
            {effective && (
              <>
                <PreviewTitle>{effective.title}</PreviewTitle>
                <PreviewText className="truncate">{domain(url)}</PreviewText>
                {!effective.showImage && effective.description ? (
                  <PreviewText className="line-clamp-3">
                    {effective.description}
                  </PreviewText>
                ) : null}
              </>
            )}
          </PreviewTextReveal>
        </PreviewCard>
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
