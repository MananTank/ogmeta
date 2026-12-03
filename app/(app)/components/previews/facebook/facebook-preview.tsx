'use client'

import { type DocumentMetadata } from '@/lib/og-types'
import {
  domain,
  InsetPreviewCard,
  OGImage,
  PlatformSection,
  PreviewText,
  PreviewTitle,
  SAMPLE_DOMAIN,
  SAMPLE_TITLE,
  whyNoPreview,
} from '../common'
import {
  DOC_DESCRIPTION_TAG,
  DOC_TITLE_TAG,
  firstTagged,
  URL_TAG,
  type Tag,
} from '../tags'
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
      hasPreview={showLinkCard}
      noPreview={whyNoPreview(props, "The page couldn't be fetched")}
    >
      {showLinkCard && (
        <InsetPreviewCard
          headerPosition="bottom"
          isLoading={props.isLoading || !fb}
          sample={
            <>
              <PreviewText>{SAMPLE_DOMAIN}</PreviewText>
              <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
            </>
          }
          media={
            props.isLoading || fb?.imageMode === 'large' ? (
              <OGImage
                src={fb?.imageSrc ?? ''}
                isValidImage
                className="aspect-[1.91/1] w-full rounded-lg"
                isLoading={props.isLoading}
                tag="og:image"
              />
            ) : fb?.imageMode === 'broken' ? (
              <div
                className="bg-muted aspect-[1.91/1] w-full rounded-lg"
                aria-hidden
              />
            ) : null
          }
        >
          {fb && (
            <>
              <PreviewText className="truncate">{domain(url)}</PreviewText>
              <PreviewTitle tag={fb.title ? fb.titleTag : URL_TAG}>
                {fb.title || domain(url)}
              </PreviewTitle>
              {fb.description ? (
                <PreviewText
                  className="line-clamp-1 sm:hidden"
                  tag={fb.descriptionTag}
                >
                  {fb.description}
                </PreviewText>
              ) : null}
            </>
          )}
        </InsetPreviewCard>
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
  titleTag: Tag | null
  description: string
  descriptionTag: Tag | null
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

  const title = firstTagged([
    [og.title, 'og:title'],
    [doc.title, DOC_TITLE_TAG],
    [hostnameLabel(), URL_TAG],
  ])
  const description = firstTagged([
    [og.description, 'og:description'],
    [doc.description, DOC_DESCRIPTION_TAG],
  ])
  const tagged = {
    title: title.value,
    titleTag: title.tag,
    description: description.value,
    descriptionTag: description.tag,
  }

  const imageSrc = og.image?.trim() ?? ''
  if (!imageSrc) {
    return { ...tagged, imageMode: 'none', imageSrc: '' }
  }
  if (!og.isValidImage) {
    return { ...tagged, imageMode: 'broken', imageSrc }
  }
  return { ...tagged, imageMode: 'large', imageSrc }
}
