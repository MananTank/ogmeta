'use client'

import {
  domain,
  OGImage,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTextReveal,
  PreviewTitle,
  SAMPLE_DOMAIN,
  SAMPLE_TITLE,
  TagName,
  whyNoPreview,
} from './common'
import { tagAttributes } from './tags'
import type { PlatformPreviewsProps } from './types'

export function IMessagePreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const og = props.data?.openGraph
  const hasImage = Boolean(og?.image && og.isValidImage)
  const hasVideo = Boolean(og?.video && og.isValidVideo)
  const showPreview =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || hasImage || hasVideo)

  return (
    <PlatformSection
      name="Messages"
      hasPreview={showPreview}
      noPreview={whyNoPreview(
        props,
        og?.image?.trim() || og?.video?.trim() ? (
          <>
            The media in <TagName>og:image</TagName> or{' '}
            <TagName>og:video</TagName> couldn&apos;t be loaded, and Messages
            shows no preview without it
          </>
        ) : (
          <>
            Messages only shows a preview when the page sets{' '}
            <TagName>og:image</TagName> or <TagName>og:video</TagName>
          </>
        )
      )}
    >
      {showPreview && (
        <PreviewCard className="w-(--og-image-width)">
          {hasVideo && !props.isLoading ? (
            <video
              src={og?.video}
              poster={hasImage ? og?.image : undefined}
              autoPlay
              muted
              loop
              playsInline
              {...tagAttributes('og:video')}
              className="block aspect-[1.91/1] w-full shrink-0 bg-black object-cover outline-1 -outline-offset-1 outline-black/5"
            />
          ) : (
            <OGImage
              src={og?.image ?? ''}
              isValidImage={og?.isValidImage ?? false}
              className="aspect-[1.91/1] w-full"
              isLoading={props.isLoading}
              tag="og:image"
            />
          )}
          <PreviewTextReveal
            isLoading={props.isLoading}
            className="px-4 py-3"
            sample={
              <>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText>{SAMPLE_DOMAIN}</PreviewText>
              </>
            }
          >
            <PreviewTitle tag={og?.title ? 'og:title' : null}>
              {og?.title || '—'}
            </PreviewTitle>
            <PreviewText className="truncate">{domain(url)}</PreviewText>
          </PreviewTextReveal>
        </PreviewCard>
      )}
    </PlatformSection>
  )
}
