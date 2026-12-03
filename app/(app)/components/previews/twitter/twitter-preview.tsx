'use client'

import {
  OGImage,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTitle,
  TagName,
  domain,
  whyNoPreview,
} from '../common'
import { TwitterBrokenImageIcon } from './icons'
import { DOC_TITLE_TAG, tagAttributes, URL_TAG, type Tag } from '../tags'
import type { PlatformPreviewsProps } from '../types'
import { effectiveTwitterPreview } from './utils'

export function TwitterPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const twitter = props.data
    ? effectiveTwitterPreview(props.data)
    : {
        title: '',
        titleTag: null,
        description: '',
        descriptionTag: null,
        image: '',
        imageTag: null,
        isValidImage: false,
        card: undefined as string | undefined,
      }
  const title = twitter.title
  const description = twitter.description
  const image = twitter.image
  const isValidImage = twitter.isValidImage
  const card = twitter.card

  const hasValidImage = Boolean(image && isValidImage)
  const cardIsNone = !card || card === 'none'
  const cardIsSummary = card === 'summary'

  const hasLargeSummaryLargeImageCard =
    !props.isLoading && title && hasValidImage && !cardIsNone && !cardIsSummary

  const hasSummaryCard =
    !props.isLoading && title && hasValidImage && !cardIsNone && cardIsSummary

  const hasCompactCard =
    !props.isLoading && title && !hasValidImage && !cardIsNone

  const showPreview =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading ||
      hasLargeSummaryLargeImageCard ||
      hasSummaryCard ||
      hasCompactCard)

  const showLargePreview =
    (props.isLoading || hasLargeSummaryLargeImageCard) && showPreview

  return (
    <PlatformSection
      name="Twitter"
      hasPreview={Boolean(showPreview)}
      noPreview={whyNoPreview(
        props,
        !card ? (
          <>
            Twitter only shows a card when the page sets{' '}
            <TagName>twitter:card</TagName>
          </>
        ) : card === 'none' ? (
          <>
            The page sets <TagName>twitter:card</TagName> to none
          </>
        ) : (
          <>
            Twitter needs a title from <TagName>twitter:title</TagName>,{' '}
            <TagName>og:title</TagName> or <TagName>{DOC_TITLE_TAG}</TagName>
          </>
        )
      )}
    >
      {showLargePreview && (
        <div className="shadow-float relative w-(--og-image-width) rounded-2xl">
          <OGImage
            src={image}
            isValidImage={isValidImage}
            className="aspect-[1.91/1] w-full rounded-2xl outline-0"
            isLoading={props.isLoading}
            tag={twitter.imageTag}
          />
          {!props.isLoading && title && (
            <span
              {...tagAttributes(twitter.titleTag)}
              className="absolute bottom-2 left-2 max-w-[calc(100%-16px)] truncate rounded-lg bg-black/60 px-2.5 py-1 text-[13px] leading-[18px] font-medium text-white backdrop-blur-md"
            >
              {title}
            </span>
          )}
        </div>
      )}

      {(hasCompactCard || hasSummaryCard) && showPreview && (
        <TwitterSmallPreview
          image={image}
          isValidImage={isValidImage}
          isLoading={props.isLoading}
          url={url}
          title={title}
          titleTag={twitter.titleTag}
          description={description}
          descriptionTag={twitter.descriptionTag}
          imageTag={twitter.imageTag}
        />
      )}
    </PlatformSection>
  )
}

function TwitterSmallPreview(props: {
  image: string
  isValidImage: boolean
  isLoading: boolean
  url: string
  title: string
  titleTag: Tag | null
  description: string
  descriptionTag: Tag | null
  imageTag: Tag | null
}) {
  const showImage = props.image && props.isValidImage && !props.isLoading

  return (
    <PreviewCard className="flex w-(--small-image-card-width) p-2">
      {showImage ? (
        <OGImage
          src={props.image}
          isValidImage={props.isValidImage}
          className="size-28 shrink-0 rounded-lg @sm/preview:size-36"
          isLoading={props.isLoading}
          tag={props.imageTag}
        />
      ) : (
        <div className="bg-muted flex size-28 shrink-0 items-center justify-center rounded-lg @sm/preview:size-36">
          <TwitterBrokenImageIcon className="text-muted-foreground size-6" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3">
        <PreviewText className="truncate" tag={URL_TAG}>
          {domain(props.url)}
        </PreviewText>
        <PreviewTitle className="line-clamp-1" tag={props.titleTag}>
          {props.title}
        </PreviewTitle>
        {props.description && (
          <PreviewText className="line-clamp-2" tag={props.descriptionTag}>
            {props.description}
          </PreviewText>
        )}
      </div>
    </PreviewCard>
  )
}
