'use client'

import type { PlatformPreviewsProps } from './types'
import { DiscordPreview } from './discord/discord-preview'
import { FacebookPreview } from './facebook/facebook-preview'
import { IMessagePreview } from './imessage-preview'
import { LinkedInPreview } from './linkedin/linkedin-preview'
import { SlackPreview } from './slack/slack-preview'
import { TwitterPreview } from './twitter/twitter-preview'
import { WhatsAppPreview } from './whatsapp-preview'

export function PlatformPreviews(props: PlatformPreviewsProps) {
  return (
    <section aria-label="Link previews" className="px-2 sm:px-6">
      <div className="bg-muted/50 mx-auto max-w-[1440px] divide-y overflow-hidden rounded-2xl border">
        <TwitterPreview {...props} />
        <LinkedInPreview {...props} />
        <SlackPreview {...props} />
        <DiscordPreview {...props} />
        <FacebookPreview {...props} />
        <WhatsAppPreview {...props} />
        <IMessagePreview {...props} />
      </div>
    </section>
  )
}
