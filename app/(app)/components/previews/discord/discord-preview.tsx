'use client'

import { truncate } from '@/lib/utils'
import { type DocumentMetadata } from '@/lib/og-types'
import {
  OGImage,
  PlainUrl,
  PlatformSection,
  PreviewCard,
  PreviewText,
  PreviewTextReveal,
  PreviewTitle,
  SAMPLE_DESCRIPTION,
  SAMPLE_DOMAIN,
  SAMPLE_TITLE,
} from '../common'
import type { PlatformPreviewsProps } from '../types'

const DISCORD_EMBED_TITLE_MAX = 70
const DISCORD_EMBED_DESCRIPTION_MAX = 350

export function DiscordPreview(props: PlatformPreviewsProps) {
  const url = props.data?.url ?? props.urlInput ?? ''
  const og = props.data?.openGraph
  const data = props.data ? effectiveDiscordPreview(props.data) : null

  const unfurlTitle = data?.title?.trim() ?? ''
  const unfurlDescription = data?.description?.trim() ?? ''
  const unfurlImage = data?.image ?? ''
  const unfurlImageValid = data?.isValidImage ?? false

  const ogSiteName = og?.siteName?.trim() ?? ''

  const hasTitle = Boolean(unfurlTitle)
  const hasDescription = Boolean(unfurlDescription)
  const hasValidImage = Boolean(unfurlImage && unfurlImageValid)

  /** Text-only embed when there is description but no hero image. */
  const showSmallUnfurl = hasTitle && hasDescription && !hasValidImage
  /** Site + title + description + image (Discord requires a title for large embed). */
  const showRichUnfurl = hasTitle && hasValidImage

  const showEmbed =
    props.isValidUrl &&
    !props.isError &&
    (props.isLoading || showSmallUnfurl || showRichUnfurl)

  return (
    <PlatformSection name="Discord" previewViewport={props.previewViewport}>
      {!showEmbed && <PlainUrl url={url} isValidUrl={props.isValidUrl} />}

      {showEmbed && (
        <PreviewCard className="w-[calc(var(--og-image-width)+16px)] p-2">
          <PreviewTextReveal
            isLoading={props.isLoading}
            className="px-2 pt-1.5 pb-2"
            sample={
              <>
                <PreviewText>{SAMPLE_DOMAIN}</PreviewText>
                <PreviewTitle>{SAMPLE_TITLE}</PreviewTitle>
                <PreviewText>{SAMPLE_DESCRIPTION}</PreviewText>
              </>
            }
          >
            {ogSiteName && <PreviewText>{ogSiteName}</PreviewText>}
            <PreviewTitle className="line-clamp-none">
              {truncate(unfurlTitle, DISCORD_EMBED_TITLE_MAX)}
            </PreviewTitle>
            {hasDescription && (
              <PreviewText>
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
            />
          )}
        </PreviewCard>
      )}
    </PlatformSection>
  )
}

function effectiveDiscordPreview(data: DocumentMetadata): {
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
