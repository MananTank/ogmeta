import type { DocumentMetadata } from '@/lib/og-types'

export type PlatformPreviewsProps = {
  data: DocumentMetadata | null
  isLoading: boolean
  isError: boolean
  urlInput: string
  isValidUrl: boolean
  isURLReady: boolean
}
