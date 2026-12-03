'use client'

import {
  OGImage,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTextReveal,
  PreviewTitle,
  SAMPLE_DESCRIPTION,
  SAMPLE_TITLE,
  TagName,
  whyNoPreview,
} from './common'
import type { PlatformPreviewsProps } from './types'

export function WhatsAppPreview(props: PlatformPreviewsProps) {
  const og = props.data?.openGraph
  const showPreview =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || (og?.image && og.isValidImage))

  return (
    <PlatformSection
      name="WhatsApp"
      hasPreview={Boolean(showPreview)}
      noPreview={whyNoPreview(
        props,
        og?.image?.trim() ? (
          <>
            The image in <TagName>og:image</TagName> couldn&apos;t be loaded,
            and WhatsApp shows no preview without one
          </>
        ) : (
          <>
            WhatsApp only shows a preview when the page sets{' '}
            <TagName>og:image</TagName>
          </>
        )
      )}
    >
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
