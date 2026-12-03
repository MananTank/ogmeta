'use client'

import { useMemo } from 'react'
import type { DocumentMetadata } from '@/lib/og-types'
import type { PlatformPreviewsProps } from './types'
import { GifImagesContext } from './common'
import { DiscordPreview } from './discord/discord-preview'
import { FacebookPreview } from './facebook/facebook-preview'
import { IMessagePreview } from './imessage-preview'
import { LinkedInPreview } from './linkedin/linkedin-preview'
import { SlackPreview } from './slack/slack-preview'
import { TwitterPreview } from './twitter/twitter-preview'
import { WhatsAppPreview } from './whatsapp-preview'

export function PlatformPreviews(props: PlatformPreviewsProps) {
  const gifImages = useMemo(() => gifImageUrls(props.data), [props.data])

  return (
    <GifImagesContext value={gifImages}>
      <section aria-label="Link previews" className="px-2 sm:px-6">
        <div className="mx-auto flex max-w-[1080px] flex-col gap-4 sm:gap-[34px]">
          <TwitterPreview {...props} />
          <LinkedInPreview {...props} />
          <SlackPreview {...props} />
          <DiscordPreview {...props} />
          <FacebookPreview {...props} />
          <WhatsAppPreview {...props} />
          <IMessagePreview {...props} />
        </div>
      </section>
    </GifImagesContext>
  )
}

function gifImageUrls(data: DocumentMetadata | null) {
  const urls = new Set<string>()
  if (data?.openGraph.isGifImage) urls.add(data.openGraph.image)
  if (data?.twitter.isGifImage) urls.add(data.twitter.image)
  return urls
}
