'use client'

import { truncate } from '@/lib/utils'
import { type DocumentMetadata } from '@/lib/og-types'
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
import {
  DOC_DESCRIPTION_TAG,
  DOC_TITLE_TAG,
  firstTagged,
  type Tag,
} from '../tags'
import type { PlatformPreviewsProps } from '../types'

const DISCORD_EMBED_TITLE_MAX = 70
const DISCORD_EMBED_DESCRIPTION_MAX = 350

export function DiscordPreview(props: PlatformPreviewsProps) {
  const data = props.data ? effectiveDiscordPreview(props.data) : null

  const unfurlTitle = data?.title?.trim() ?? ''
  const unfurlDescription = data?.description?.trim() ?? ''
  const unfurlImage = data?.image ?? ''
  const unfurlImageValid = data?.isValidImage ?? false

  const hasTitle = Boolean(unfurlTitle)
  const hasDescription = Boolean(unfurlDescription)
  const hasValidImage = Boolean(unfurlImage && unfurlImageValid)

  /** Text-only embed when there is description but no hero image. */
  const showSmallUnfurl = hasTitle && hasDescription && !hasValidImage
  /** Title + description + image (Discord requires a title for large embed). */
  const showRichUnfurl = hasTitle && hasValidImage

  const showEmbed =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || showSmallUnfurl || showRichUnfurl)

  return (
    <PlatformSection
      name="Discord"
      hasPreview={showEmbed}
      noPreview={whyNoPreview(
        props,
        hasTitle ? (
          <>
            Discord won&apos;t show a title on its own. It also needs{' '}
            <TagName>og:description</TagName> or <TagName>og:image</TagName>
          </>
        ) : (
          <>
            Discord needs a title from <TagName>og:title</TagName>,{' '}
            <TagName>twitter:title</TagName> or{' '}
            <TagName>{DOC_TITLE_TAG}</TagName>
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
            <PreviewTitle className="line-clamp-none" tag={data?.titleTag}>
              {truncate(unfurlTitle, DISCORD_EMBED_TITLE_MAX)}
            </PreviewTitle>
            {hasDescription && (
              <PreviewText tag={data?.descriptionTag}>
                {truncate(unfurlDescription, DISCORD_EMBED_DESCRIPTION_MAX)}
              </PreviewText>
            )}
          </PreviewTextReveal>
          {(props.isLoading || showRichUnfurl) && (
            <OGImage
              src={unfurlImage}
              isValidImage={unfurlImageValid}
              className="aspect-[1.91/1] w-full rounded-lg"
              isLoading={props.isLoading}
              tag={data?.imageTag}
            />
          )}
        </PreviewCard>
      )}
    </PlatformSection>
  )
}

function effectiveDiscordPreview(data: DocumentMetadata): {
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
