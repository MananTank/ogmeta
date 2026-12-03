'use client'

import {
  OGImage,
  PlainUrl,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTextReveal,
  PreviewTitle,
  SAMPLE_DESCRIPTION,
  SAMPLE_TITLE,
} from './common'
import type { PlatformPreviewsProps } from './types'

export function WhatsAppPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const og = props.data?.openGraph
  const showPreview =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || (og?.image && og.isValidImage))

  return (
    <PlatformSection name="WhatsApp">
      {!showPreview && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showPreview && (
        <PreviewCard className="w-(--og-image-width)">
          <OGImage
            src={og?.image ?? ''}
            isValidImage={og?.isValidImage ?? false}
            className="aspect-[1.91/1] w-full"
            isLoading={props.isLoading}
            tag="og:image"
          />
          <PreviewTextReveal
            isLoading={props.isLoading}
            className="px-4 py-3"
            sample={
              <>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText>{SAMPLE_DESCRIPTION}</PreviewText>
              </>
            }
          >
            <PreviewTitle
              className="line-clamp-none"
              tag={og?.title ? 'og:title' : null}
            >
              {og?.title || '—'}
            </PreviewTitle>
            {og?.description && (
              <PreviewText className="line-clamp-5" tag="og:description">
                {og.description}
              </PreviewText>
            )}
          </PreviewTextReveal>
        </PreviewCard>
      )}
    </PlatformSection>
  )
}
