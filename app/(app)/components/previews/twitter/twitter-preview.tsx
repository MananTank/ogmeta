'use client'

import {
  OGImage,
  PlainUrl,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTitle,
  domain,
} from '../common'
import { TwitterBrokenImageIcon } from './icons'
import type { PlatformPreviewsProps } from '../types'
import { effectiveTwitterPreview } from './utils'

export function TwitterPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const twitter = props.data
    ? effectiveTwitterPreview(props.data)
    : {
        title: '',
        description: '',
        image: '',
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
    <PlatformSection name="Twitter" previewViewport={props.previewViewport}>
      {!showPreview && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showLargePreview && (
        <div className="shadow-float relative w-(--og-image-width) rounded-2xl">
          <OGImage
            src={image}
            isValidImage={isValidImage}
            className="aspect-[1.91/1] w-full rounded-2xl outline-0"
            isLoading={props.isLoading}
          />
          {!props.isLoading && title && (
            <span className="absolute bottom-2 left-2 max-w-[calc(100%-16px)] truncate rounded-lg bg-black/60 px-2.5 py-1 text-[13px] leading-[18px] font-medium text-white backdrop-blur-md">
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
          description={description}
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
  description: string
}) {
  const showImage = props.image && props.isValidImage && !props.isLoading

  return (
    <PreviewCard className="flex w-(--og-image-width) p-2">
      {showImage ? (
        <OGImage
          src={props.image}
          isValidImage={props.isValidImage}
          className="size-28 shrink-0 rounded-lg @sm/preview:size-36"
          isLoading={props.isLoading}
        />
      ) : (
        <div className="bg-muted flex size-28 shrink-0 items-center justify-center rounded-lg @sm/preview:size-36">
          <TwitterBrokenImageIcon className="text-muted-foreground size-6" />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3">
        <PreviewText className="truncate">{domain(props.url)}</PreviewText>
        <PreviewTitle className="line-clamp-1">{props.title}</PreviewTitle>
        {props.description && (
          <PreviewText className="line-clamp-2">
            {props.description}
          </PreviewText>
        )}
      </div>
    </PreviewCard>
  )
}
