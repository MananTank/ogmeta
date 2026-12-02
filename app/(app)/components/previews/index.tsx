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
    <div className="flex flex-col gap-4 px-2 sm:gap-[34px] sm:px-6">
      <TwitterPreview {...props} />
      <LinkedInPreview {...props} />
      <SlackPreview {...props} />
      <DiscordPreview {...props} />
      <FacebookPreview {...props} />
      <WhatsAppPreview {...props} />
      <IMessagePreview {...props} />
    </div>
  )
}
