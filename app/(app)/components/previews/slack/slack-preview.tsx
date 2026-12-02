'use client'

import { useState } from 'react'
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
} from '../common'
import { type DocumentMetadata } from '@/lib/og-types'
import type { PlatformPreviewsProps } from '../types'

/** Slack shows up to this many characters before "… Show more". */
const SLACK_UNFURL_DESCRIPTION_MAX = 700

function SlackUnfurlDescription(props: { text: string }) {
  const [expanded, setExpanded] = useState(false)

  if (props.text.length <= SLACK_UNFURL_DESCRIPTION_MAX) {
    return <PreviewText>{props.text}</PreviewText>
  }

  return (
    <PreviewText>
      {expanded
        ? props.text
        : `${props.text.slice(0, SLACK_UNFURL_DESCRIPTION_MAX)}…`}{' '}
      <button
        type="button"
        className="text-foreground cursor-pointer hover:underline"
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'Show less' : 'Show more'}
      </button>
    </PreviewText>
  )
}

export function SlackPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const slack = props.data ? effectiveSlackPreview(props.data) : null

  const unfurlTitle = slack?.title?.trim() ?? ''
  const unfurlDescription = slack?.description?.trim() ?? ''
  const unfurlImage = slack?.image ?? ''
  const unfurlImageValid = slack?.isValidImage ?? false

  const hasTitle = Boolean(unfurlTitle)
  const hasDescription = Boolean(unfurlDescription)
  const hasValidImage = Boolean(unfurlImage && unfurlImageValid)

  /** Description-only: Slack shows a compact unfurl (no image). */
  const showSmallUnfurl = hasDescription && !hasValidImage
  /** Title + image: full unfurl with hero image. */
  const showRichUnfurl = hasTitle && hasValidImage

  const showEmbed =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || showSmallUnfurl || showRichUnfurl)

  return (
    <PlatformSection name="Slack" previewViewport={props.previewViewport}>
      {!showEmbed && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showEmbed && (
        <PreviewCard className="w-[calc(var(--og-image-width)+16px)] p-2">
          <PreviewTextReveal
            isLoading={props.isLoading}
            className="px-2 pt-1.5 pb-2"
            sample={
              <>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText>{SAMPLE_DESCRIPTION}</PreviewText>
              </>
            }
          >
            {hasTitle && (
              <PreviewTitle className="line-clamp-none">
                {unfurlTitle}
              </PreviewTitle>
            )}
            {hasDescription && (
              <SlackUnfurlDescription text={unfurlDescription} />
            )}
          </PreviewTextReveal>
          {(props.isLoading || !showSmallUnfurl) && (
            <OGImage
              src={unfurlImage}
              isValidImage={unfurlImageValid}
              className="aspect-[1.91/1] w-full rounded-lg"
              isLoading={props.isLoading}
            />
          )}
        </PreviewCard>
      )}
    </PlatformSection>
  )
}

function effectiveSlackPreview(data: DocumentMetadata): {
  title: string
  description: string
  image: string
  isValidImage: boolean
} {
  const og = data.openGraph
  const tw = data.twitter
  const docTitle = data.doc.title?.trim() ?? ''
  const docDesc = data.doc.description?.trim() ?? ''

  const title = og.title?.trim() || tw.title?.trim() || docTitle
  const description =
    og.description?.trim() || tw.description?.trim() || docDesc

  const hasOgImage = Boolean(og.image?.trim()) && og.isValidImage
  const hasTwImage = Boolean(tw.image?.trim()) && tw.isValidImage
  const image = hasOgImage ? og.image : hasTwImage ? tw.image : ''
  const isValidImage = hasOgImage || hasTwImage

  return { title, description, image, isValidImage }
}
