'use client'

import { useState } from 'react'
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
} from '../common'
import { type DocumentMetadata } from '@/lib/og-types'
import {
  DOC_DESCRIPTION_TAG,
  DOC_TITLE_TAG,
  firstTagged,
  type Tag,
} from '../tags'
import type { PlatformPreviewsProps } from '../types'

/** Slack shows up to this many characters before "… Show more". */
const SLACK_UNFURL_DESCRIPTION_MAX = 700

function SlackUnfurlDescription(props: { text: string; tag: Tag | null }) {
  const [expanded, setExpanded] = useState(false)

  if (props.text.length <= SLACK_UNFURL_DESCRIPTION_MAX) {
    return <PreviewText tag={props.tag}>{props.text}</PreviewText>
  }

  return (
    <PreviewText tag={props.tag}>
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
    <PlatformSection
      name="Slack"
      hasPreview={showEmbed}
      noPreview={whyNoPreview(
        props,
        hasValidImage ? (
          <>
            Slack only shows an image with a title from{' '}
            <TagName>og:title</TagName>, <TagName>twitter:title</TagName> or{' '}
            <TagName>{DOC_TITLE_TAG}</TagName>
          </>
        ) : hasTitle ? (
          <>
            Slack won&apos;t show a title on its own. It also needs{' '}
            <TagName>og:description</TagName> or <TagName>og:image</TagName>
          </>
        ) : (
          <>
            Slack needs <TagName>og:description</TagName>, or a title with{' '}
            <TagName>og:image</TagName>
          </>
        )
      )}
    >
      {showEmbed && (
        <PreviewCard className="w-[calc(var(--og-image-width)+16px)] p-2">
          <PreviewTextReveal
            isLoading={props.isLoading}
            className="px-3 pt-2.5 pb-4"
            sample={
              <>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText>{SAMPLE_DESCRIPTION}</PreviewText>
              </>
            }
          >
            {hasTitle && (
              <PreviewTitle className="line-clamp-none" tag={slack?.titleTag}>
                {unfurlTitle}
              </PreviewTitle>
            )}
            {hasDescription && (
              <SlackUnfurlDescription
                text={unfurlDescription}
                tag={slack?.descriptionTag ?? null}
              />
            )}
          </PreviewTextReveal>
          {(props.isLoading || !showSmallUnfurl) && (
            <OGImage
              src={unfurlImage}
              isValidImage={unfurlImageValid}
              className="aspect-[1.91/1] w-full rounded-lg"
              isLoading={props.isLoading}
              animateGif
              tag={slack?.imageTag}
            />
          )}
        </PreviewCard>
      )}
    </PlatformSection>
  )
}

function effectiveSlackPreview(data: DocumentMetadata): {
  title: string
  titleTag: Tag | null
  description: string
  descriptionTag: Tag | null
  image: string
  imageTag: Tag | null
  isValidImage: boolean
} {
  const og = data.openGraph
  const tw = data.twitter

  const title = firstTagged([
    [og.title, 'og:title'],
    [tw.title, 'twitter:title'],
    [data.doc.title, DOC_TITLE_TAG],
  ])
  const description = firstTagged([
    [og.description, 'og:description'],
    [tw.description, 'twitter:description'],
    [data.doc.description, DOC_DESCRIPTION_TAG],
  ])

  const hasOgImage = Boolean(og.image?.trim()) && og.isValidImage
  const hasTwImage = Boolean(tw.image?.trim()) && tw.isValidImage
  const image = hasOgImage ? og.image : hasTwImage ? tw.image : ''
  const isValidImage = hasOgImage || hasTwImage
  const imageTag = firstTagged([
    [hasOgImage ? og.image : undefined, 'og:image'],
    [hasTwImage ? tw.image : undefined, 'twitter:image'],
  ]).tag

  return {
    title: title.value,
    titleTag: title.tag,
    description: description.value,
    descriptionTag: description.tag,
    image,
    imageTag,
    isValidImage,
  }
}
