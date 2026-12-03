export interface DocumentMetadata {
  url: string
  favicon: string | null
  doc: {
    title: string
    description: string
  }
  openGraph: {
    title: string
    description: string
    image: string
    isValidImage: boolean
    isGifImage: boolean
    video: string
    isValidVideo: boolean
    siteName: string
  }
  twitter: {
    title: string
    description: string
    image: string
    isValidImage: boolean
    isGifImage: boolean
    card: string
    site: string
  }
}
