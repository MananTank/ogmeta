'use server'

import { unstable_cache } from 'next/cache'
import * as cheerio from 'cheerio'
import { type DocumentMetadata } from '@/lib/og-types'

type DocumentMetadataResult =
  | { type: 'success'; data: DocumentMetadata }
  | { type: 'error'; error: string }

export const fetchDocumentMetadata = unstable_cache(
  async (url: string) => fetchDocumentMetadata_Uncached(url),
  ['og-metadata-v4'],
  {
    revalidate: 60 * 5, // 5 mins
    tags: ['og-metadata'],
  }
)

async function fetchDocumentMetadata_Uncached(
  url: string
): Promise<DocumentMetadataResult> {
  let response: Response
  try {
    response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; OG-Preview/1.0)',
      },
      redirect: 'follow',
    })
  } catch {
    return { type: 'error', error: "Couldn't reach this site" }
  }

  if (!response.ok) {
    return { type: 'error', error: httpErrorMessage(response.status) }
  }

  try {
    const html = await response.text()
    let data = await parsePageMetadata(html, url)

    if (isTwitterProfileUrl(url) && needsTwitterSyntheticFallback(data)) {
      data = await twitterProfileDocumentMetadata(url)
    }

    return { type: 'success', data }
  } catch {
    return { type: 'error', error: "Couldn't read this page's metadata" }
  }
}

function httpErrorMessage(status: number) {
  if (status === 401 || status === 403) {
    return `This site blocked the request (${status})`
  }
  if (status === 404) return `Page not found (${status})`
  if (status === 429) return `This site is rate limiting requests (${status})`
  if (status >= 500) return `This site had a server error (${status})`
  return `This site responded with an error (${status})`
}

async function parsePageMetadata(
  html: string,
  pageUrl: string
): Promise<DocumentMetadata> {
  const $ = cheerio.load(html)
  const title = $('title').first().text().trim()
  const description = getContentFromSelectors($, [
    'meta[name="description"]',
  ]).trim()

  const [openGraph, twitter, favicon] = await Promise.all([
    parseOpenGraphSlice($),
    parseTwitterSlice($),
    extractFavicon($, pageUrl),
  ])

  return {
    url: pageUrl,
    doc: { title, description },
    openGraph,
    twitter,
    favicon: favicon || null,
  }
}

async function extractFavicon(
  $: cheerio.CheerioAPI,
  pageUrl: string
): Promise<string | undefined> {
  const faviconSelectors = [
    'link[rel="icon"]',
    'link[rel="shortcut icon"]',
    'link[rel="apple-touch-icon"]',
    'link[rel="apple-touch-icon-precomposed"]',
  ]

  let faviconUrl = ''
  for (const selector of faviconSelectors) {
    const href = $(selector).attr('href')
    if (href) {
      faviconUrl = href
      break
    }
  }

  if (!faviconUrl) {
    try {
      const baseUrl = new URL(pageUrl)
      faviconUrl = `${baseUrl.origin}/favicon.ico`
    } catch {
      return undefined
    }
  }

  let resolvedFavicon = faviconUrl
  if (
    faviconUrl &&
    !faviconUrl.startsWith('http') &&
    !faviconUrl.startsWith('data:')
  ) {
    try {
      resolvedFavicon = new URL(faviconUrl, pageUrl).href
    } catch {
      resolvedFavicon = faviconUrl
    }
  }

  const isValidFavicon = await validateImage(resolvedFavicon)
  return isValidFavicon ? resolvedFavicon : undefined
}

async function parseOpenGraphSlice(
  $: cheerio.CheerioAPI
): Promise<DocumentMetadata['openGraph']> {
  const title = getContentFromSelectors($, [
    'meta[property="og:title"]',
    'meta[name="og:title"]',
  ]).trim()

  const description = getContentFromSelectors($, [
    'meta[property="og:description"]',
    'meta[name="og:description"]',
  ]).trim()

  const image = getContentFromSelectors($, [
    'meta[property="og:image"]',
    'meta[name="og:image"]',
  ]).trim()

  const video = getContentFromSelectors($, [
    'meta[property="og:video:secure_url"]',
    'meta[name="og:video:secure_url"]',
    'meta[property="og:video:url"]',
    'meta[name="og:video:url"]',
    'meta[property="og:video"]',
    'meta[name="og:video"]',
  ]).trim()

  const ogSiteName = getContentFromSelectors($, [
    'meta[property="og:site_name"]',
    'meta[name="og:site_name"]',
  ]).trim()

  const applicationName = getContentFromSelectors($, [
    'meta[name="application-name"]',
  ]).trim()

  const [imageCheck, isValidVideo] = await Promise.all([
    checkImage(image),
    validateVideo(video),
  ])

  return {
    title,
    description,
    image,
    ...imageCheck,
    video,
    isValidVideo,
    siteName: ogSiteName || applicationName || '',
  }
}

async function parseTwitterSlice(
  $: cheerio.CheerioAPI
): Promise<DocumentMetadata['twitter']> {
  const title = getContentFromSelectors($, [
    'meta[name="twitter:title"]',
  ]).trim()

  const description = getContentFromSelectors($, [
    'meta[name="twitter:description"]',
  ]).trim()

  const image = getContentFromSelectors($, [
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:src"]',
  ]).trim()

  const card = getContentFromSelectors($, ['meta[name="twitter:card"]']).trim()
  const site = getContentFromSelectors($, ['meta[name="twitter:site"]']).trim()

  return {
    title,
    description,
    image,
    ...(await checkImage(image)),
    card: card || '',
    site: site || '',
  }
}

const TWITTER_PROFILE_HOSTS = new Set([
  'x.com',
  'twitter.com',
  'mobile.twitter.com',
])

function isTwitterProfileUrl(urlString: string): boolean {
  try {
    const url = new URL(urlString)
    const hostname = url.hostname.replace(/^www\./, '')
    if (!TWITTER_PROFILE_HOSTS.has(hostname)) return false

    const segments = url.pathname.split('/').filter(Boolean)
    return segments.length === 1
  } catch {
    return false
  }
}

function needsTwitterSyntheticFallback(data: DocumentMetadata): boolean {
  return !data.doc.title && !data.doc.description
}

function profileHandleFromUrl(urlString: string): string {
  try {
    const seg = new URL(urlString).pathname.split('/').filter(Boolean)[0] ?? ''
    return seg.replace(/^@/, '')
  } catch {
    return ''
  }
}

async function twitterProfileDocumentMetadata(pageUrl: string) {
  const handle = profileHandleFromUrl(pageUrl)
  const title = handle ? `@${handle} on X` : 'Profile on X'
  const description = '' // todo - fetch bio using twitter APi

  let avatar = `https://unavatar.io/twitter/${encodeURIComponent(handle)}`

  const avatarCheck = await checkImage(avatar)

  const result: DocumentMetadata = {
    favicon: null,
    url: pageUrl,
    doc: { title, description },
    openGraph: {
      title,
      description,
      image: avatar,
      ...avatarCheck,
      video: '',
      isValidVideo: false,
      siteName: 'X',
    },
    twitter: {
      title,
      description,
      image: avatar,
      ...avatarCheck,
      card: 'summary',
      site: `https://x.com/${handle}`,
    },
  }

  return result
}

async function validateImage(imageUrl: string): Promise<boolean> {
  return (await mediaContentType(imageUrl, 'image/')) !== null
}

/** Only direct video files: embed pages like YouTube's serve `text/html` */
async function validateVideo(videoUrl: string): Promise<boolean> {
  return (await mediaContentType(videoUrl, 'video/')) !== null
}

async function checkImage(imageUrl: string) {
  const contentType = await mediaContentType(imageUrl, 'image/')
  return {
    isValidImage: contentType !== null,
    isGifImage: contentType?.startsWith('image/gif') ?? false,
  }
}

/** The URL's content type, or null when it doesn't serve that kind of media */
async function mediaContentType(
  mediaUrl: string,
  kind: 'image/' | 'video/'
): Promise<string | null> {
  if (!mediaUrl) return null

  try {
    const response = await fetch(mediaUrl, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; OG-Preview/1.0)',
      },
    })

    if (!response.ok) return null

    const contentType = response.headers.get('content-type')
    return contentType?.startsWith(kind) ? contentType : null
  } catch {
    return null
  }
}

function getContentFromSelectors(
  $: cheerio.CheerioAPI,
  selectors: string[]
): string {
  for (const selector of selectors) {
    const content = $(selector).attr('content')
    if (content) return content
  }
  return ''
}
