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

export function FacebookPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const showLinkCard = Boolean(
    props.isValidUrl && !props.isError && (props.isLoading || props.data)
  )
  const fb = props.data ? effectiveFacebookPreview(props.data) : null

  return (
    <PlatformSection name="Facebook" previewViewport={props.previewViewport}>
      {!showLinkCard && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showLinkCard && (
        <PreviewCard className="w-(--og-image-width)">
          {props.isLoading || fb?.imageMode === 'large' ? (
            <OGImage
              src={fb?.imageSrc ?? ''}
              isValidImage
              className="aspect-[1.91/1] w-full"
              isLoading={props.isLoading}
            />
          ) : fb?.imageMode === 'broken' ? (
            <div className="bg-muted aspect-[1.91/1] w-full" aria-hidden />
          ) : null}
          <PreviewTextReveal
            isLoading={props.isLoading || !fb}
            className="px-4 py-3"
            sample={
              <>
                <PreviewText>{SAMPLE_DOMAIN}</PreviewText>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
              </>
            }
          >
            {fb && (
              <>
                <PreviewText className="truncate">{domain(url)}</PreviewText>
                <PreviewTitle>{fb.title || domain(url)}</PreviewTitle>
                {fb.description ? (
                  <PreviewText className="line-clamp-1 @sm/preview:hidden">
                    {fb.description}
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
