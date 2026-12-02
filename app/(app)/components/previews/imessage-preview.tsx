'use client'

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
} from './common'
import type { PlatformPreviewsProps } from './types'

export function IMessagePreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const og = props.data?.openGraph
  const showPreview =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || (og?.image && og.isValidImage))

  return (
    <PlatformSection name="Messages" previewViewport={props.previewViewport}>
      {!showPreview && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showPreview && (
        <PreviewCard className="w-(--og-image-width)">
          <OGImage
            src={og?.image ?? ''}
            isValidImage={og?.isValidImage ?? false}
            className="aspect-[1.91/1] w-full"
            isLoading={props.isLoading}
          />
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
            <PreviewTitle>{og?.title || '—'}</PreviewTitle>
            <PreviewText className="truncate">{domain(url)}</PreviewText>
          </PreviewTextReveal>
        </PreviewCard>
      )}
    </PlatformSection>
  )
}
