'use client'

import { type DocumentMetadata } from '@/lib/og-types'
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
  whyNoPreview,
} from '../common'
import {
  DOC_DESCRIPTION_TAG,
  DOC_TITLE_TAG,
  firstTagged,
  type Tag,
} from '../tags'
import type { PlatformPreviewsProps } from '../types'

export function LinkedInPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const effective = props.data ? effectiveLinkedInPreview(props.data) : null

  const showLinkCard =
    props.isValidUrl && !props.isError && (props.isLoading || props.data)

  return (
    <PlatformSection
      name="LinkedIn"
      hasPreview={Boolean(showLinkCard)}
      noPreview={whyNoPreview(props, "The page couldn't be fetched")}
    >
      {showLinkCard && (
        <PreviewCard className="flex w-(--small-image-card-width) p-2">
          {(props.isLoading || effective?.showImage) && (
            <OGImage
              src={effective?.imageSrc ?? ''}
              isValidImage
              className="h-[72px] w-[128px] rounded-lg @sm/preview:h-[99px] @sm/preview:w-44"
              isLoading={props.isLoading}
              animateGif
              tag="og:image"
            />
          )}
          <PreviewTextReveal
            isLoading={props.isLoading || !effective}
            className="min-w-0 flex-1 self-center py-1.5 pr-3 pl-5"
            sample={
              <>
                <PreviewTitle className="text-sm">{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText className="text-sm">{SAMPLE_DOMAIN}</PreviewText>
              </>
            }
          >
            {effective && (
              <>
                <PreviewTitle className="text-sm" tag={effective.titleTag}>
                  {effective.title}
                </PreviewTitle>
                <PreviewText className="truncate text-sm">
                  {domain(url)}
                </PreviewText>
                {!effective.showImage && effective.description ? (
                  <PreviewText
                    className="line-clamp-3 text-sm"
                    tag={effective.descriptionTag}
                  >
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
  /** Null for LinkedIn's own fallback title */
  titleTag: Tag | null
  description: string
  descriptionTag: Tag | null
  showImage: boolean
  imageSrc: string
} {
  const og = data.openGraph
  const doc = data.doc

  const title = firstTagged([
    [og.title, 'og:title'],
    [doc.title, DOC_TITLE_TAG],
  ])
  const description = firstTagged([
    [og.description, 'og:description'],
    [doc.description, DOC_DESCRIPTION_TAG],
  ])

  const imageSrc = og.image?.trim() ?? ''
  const showImage = Boolean(imageSrc) && og.isValidImage

  return {
    title: title.value || LINKEDIN_FALLBACK_TITLE,
    titleTag: title.tag,
    description: description.value,
    descriptionTag: description.tag,
    showImage,
    imageSrc,
  }
}
