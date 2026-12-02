'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { OGImage, PlainUrl, PlatformSection, domain } from '../common'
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
    <PlatformSection
      name="Twitter"
      containerClassName="twitter"
      previewViewport={props.previewViewport}
    >
      {!showPreview && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showLargePreview && (
        <div className="w-[calc(var(--og-image-width)+2px)]">
          <div className="relative overflow-hidden rounded-2xl border">
            <OGImage
              src={image}
              isValidImage={isValidImage}
              className="block aspect-[1.91/1] h-auto w-full object-cover"
              isLoading={props.isLoading}
              skeletonClassName="bg-border"
            />
            {!props.isLoading && title && (
              <div className="absolute right-3 bottom-3 left-3 flex">
                <span className="inline-block max-w-full truncate rounded bg-[#3a3a3a] px-2 text-[13px] leading-[16px] text-white backdrop-blur-md @sm/preview:leading-[20px]">
                  {title}
                </span>
              </div>
            )}
          </div>
          <div className="mt-0.5">
            {!props.isURLReady ? (
              <Skeleton className="bg-border h-5 w-28" />
            ) : (
              <p className="text-muted-foreground text-[13px]">
                From {domain(url)}
              </p>
            )}
          </div>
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
    <div className="flex w-[calc(var(--og-image-width)+2px)] overflow-hidden rounded-2xl border">
      {showImage ? (
        <div className="bg-secondary relative size-[130px] shrink-0">
          <OGImage
            src={props.image}
            isValidImage={props.isValidImage}
            className="block h-full w-full object-cover"
            isLoading={props.isLoading}
            skeletonClassName="bg-border"
          />
        </div>
      ) : (
        <div className="bg-secondary flex size-[130px] shrink-0 items-center justify-center border-r">
          <TwitterBrokenImageIcon className="text-muted-foreground size-[30px]" />
        </div>
      )}

      <div className="bg-card flex min-w-0 flex-1 grow flex-col justify-center gap-0.5 p-3">
        <p className="text-muted-foreground text-[15px]">{domain(props.url)}</p>
        <p className="text-foreground truncate text-[15px] leading-snug">
          {props.title}
        </p>
        {props.description && (
          <p className="text-muted-foreground line-clamp-2 text-[15px] leading-snug">
            {props.description}
          </p>
        )}
      </div>
    </div>
  )
}
