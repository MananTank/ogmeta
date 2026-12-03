import type { Metadata } from 'next'
import { joyful } from 'joyful'

type Content = 'none' | 'short' | 'long'
type Image = 'none' | '1/1' | '1200/630' | 'broken'
type Video = 'none' | '1200/630' | 'broken'
type OGType = 'website' | 'article' | 'video.other'
type TwitterCardType = 'summary' | 'summary_large_image' | 'none'

type OGMetadataOptions = {
  title: Content
  desc: Content
  image: Image
  video?: Video
  type: OGType
  url?: string
}

export type OGTwitterOptions = {
  title: Content
  card: TwitterCardType
  description: Content
  image: Image
  url?: string
  site?: string
}

export type OGTestOptions = {
  title: Content
  desc: Content
  og: OGMetadataOptions | 'none'
  twitter: OGTwitterOptions | 'none'
}

/**
 * Next.js `postProcessMetadata` copies Open Graph (and sometimes `metadata.description`) into
 * `twitter:*` whenever a Twitter field is missing. We use zero-width space and empty `images`
 * so "omitted" is truthy for Next's checks without meaningful visible content. See
 * next/dist/lib/metadata/resolve-metadata.js `postProcessMetadata`.
 *
 * For `twitter:card`, empty must be truthy or `resolveTwitter` defaults to `summary` /
 * `summary_large_image`; we use the same ZWSP so `content` is empty for practical purposes.
 */
const TWITTER_FIELD_SENTINEL_TITLE = { absolute: '\u200b' } as const
const TWITTER_FIELD_SENTINEL_DESCRIPTION = '\u200b'
const TWITTER_FIELD_SENTINEL_CARD = '\u200b'

/**
 * When a fixture omits Twitter entirely (`twitter: 'none'` or `card: 'none'` with all fields
 * `'none'`), set a full sentinel so Next does not invent tags from OG.
 */
const NEXT_METADATA_TWITTER_OMITTED_SENTINEL = {
  card: TWITTER_FIELD_SENTINEL_CARD,
  title: TWITTER_FIELD_SENTINEL_TITLE,
  description: TWITTER_FIELD_SENTINEL_DESCRIPTION,
  images: [],
} as NonNullable<Metadata['twitter']>

/** Entire Twitter block omitted: shorthand or explicit object with only `'none'` fields. */
export function isTwitterEntirelyOmitted(
  twitter: OGTwitterOptions | 'none'
): boolean {
  if (twitter === 'none') return true
  return (
    twitter.card === 'none' &&
    twitter.title === 'none' &&
    twitter.description === 'none' &&
    twitter.image === 'none'
  )
}

/** Long enough to hit every platform's truncation, such as Slack's 700 character limit */
const LONG_TITLE_LENGTH = 700
const LONG_DESCRIPTION_LENGTH = 900

/**
 * Text for the tag named `label`, different for each tag and length.
 * joyful picks words with Math.random and takes no seed, so this swaps in a seeded one:
 * otherwise the page's tags, its previews and each build would all differ.
 */
function fixtureText(label: string, minLength?: number): string {
  const random = Math.random
  Math.random = seededRandom(`${label}:${minLength ?? 0}`)
  try {
    if (!minLength) return phrase(3)
    const sentences: string[] = []
    for (let i = 0; sentences.join(' ').length < minLength; i++) {
      sentences.push(`${phrase(4 + (i % 4))}.`)
    }
    return sentences.join(' ')
  } finally {
    Math.random = random
  }
}

function phrase(words: number) {
  const text = joyful({ segments: words, separator: ' ' })
  return text[0].toUpperCase() + text.slice(1)
}

/** mulberry32, seeded with a hash of `seed` */
function seededRandom(seed: string) {
  let state = 0
  for (const char of seed)
    state = (Math.imul(31, state) + char.charCodeAt(0)) | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** `<title>` and standalone meta description, distinct from OG/Twitter strings. */
const HTML_SHORT_TITLE = fixtureText('Document title')
const HTML_LONG_TITLE = fixtureText('Document title', LONG_TITLE_LENGTH)

const HTML_SHORT_DESCRIPTION = fixtureText('Meta description')
const HTML_LONG_DESCRIPTION = fixtureText(
  'Meta description',
  LONG_DESCRIPTION_LENGTH
)

/** `og:title` / `og:description` */
const OG_SHORT_TITLE = fixtureText('og:title')
const OG_LONG_TITLE = fixtureText('og:title', LONG_TITLE_LENGTH)

const OG_SHORT_DESCRIPTION = fixtureText('og:description')
const OG_LONG_DESCRIPTION = fixtureText(
  'og:description',
  LONG_DESCRIPTION_LENGTH
)

/** `twitter:title` / `twitter:description` */
const TWITTER_SHORT_TITLE = fixtureText('twitter:title')
const TWITTER_LONG_TITLE = fixtureText('twitter:title', LONG_TITLE_LENGTH)

const TWITTER_SHORT_DESCRIPTION = fixtureText('twitter:description')
const TWITTER_LONG_DESCRIPTION = fixtureText(
  'twitter:description',
  LONG_DESCRIPTION_LENGTH
)

type ContentSource = 'html' | 'og' | 'twitter'

export function getContent(
  kind: 'title' | 'description',
  c: Content,
  source: ContentSource
): string | null {
  if (c === 'none') return null
  if (c === 'short') {
    if (kind === 'title') {
      if (source === 'html') return HTML_SHORT_TITLE
      if (source === 'og') return OG_SHORT_TITLE
      return TWITTER_SHORT_TITLE
    }
    if (source === 'html') return HTML_SHORT_DESCRIPTION
    if (source === 'og') return OG_SHORT_DESCRIPTION
    return TWITTER_SHORT_DESCRIPTION
  }
  if (kind === 'title') {
    if (source === 'html') return HTML_LONG_TITLE
    if (source === 'og') return OG_LONG_TITLE
    return TWITTER_LONG_TITLE
  }
  if (source === 'html') return HTML_LONG_DESCRIPTION
  if (source === 'og') return OG_LONG_DESCRIPTION
  return TWITTER_LONG_DESCRIPTION
}

export function hasAnyOg(og: OGMetadataOptions): boolean {
  return (
    og.title !== 'none' ||
    og.desc !== 'none' ||
    og.image !== 'none' ||
    ogVideoPath(og.video) !== null
  )
}

/** Public path under `/public` for fixture images (resolved with `metadataBase`). */
export function ogImagePath(image: Image): string | null {
  switch (image) {
    case 'none':
      return null
    case '1/1':
      return '/og-test/1200-1200.png'
    case '1200/630':
      return '/og-test/1200-630.png'
    case 'broken':
      return '/og-test/this-file-does-not-exist-ogmeta.png'
    default:
      return null
  }
}

/** Public path under `/public` for fixture videos, or `null` when omitted. */
export function ogVideoPath(video: Video | undefined): string | null {
  switch (video) {
    case '1200/630':
      return '/og-test/1200-630.mp4'
    case 'broken':
      return '/og-test/this-file-does-not-exist-ogmeta.mp4'
    default:
      return null
  }
}

/** Path for `twitter:image` metadata, or `null` when omitted. */
export function twitterImagePath(image: Image): string | null {
  if (image === 'none') return null
  if (image === 'broken') return '/og-test/this-file-does-not-exist-ogmeta.png'
  return ogImagePath(image) ?? '/og-test/1200-630.png'
}

function visibleTitle(options: Pick<OGTestOptions, 'title' | 'desc'>): string {
  const t = getContent('title', options.title, 'html')
  if (t) return t
  return ''
}

/** Canonical production origin for `/tests/**` metadata (`metadataBase`, `og:url`). */
const OG_METADATA_PROD_BASE = 'https://ogmeta.app/'

/** Vercel often provides hostnames without a scheme; `new URL("ogmeta.app")` throws. */
function normalizeSiteOrigin(raw: string | undefined): string | null {
  const s = raw?.trim()
  if (!s) return null
  const noTrailing = s.replace(/\/+$/, '')
  const withScheme = /^https?:\/\//i.test(noTrailing)
    ? noTrailing
    : `https://${noTrailing}`
  try {
    const u = new URL(withScheme)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
    return u.href.replace(/\/+$/, '')
  } catch {
    return null
  }
}

/**
 * Site origin for `/tests/**` metadata (`metadataBase`, `og:url`).
 * Production on Vercel uses {@link OG_METADATA_PROD_BASE}; preview and local dev use env or localhost.
 * Safe when `process` is undefined (e.g. some client bundles).
 */
export function getOgTestsMetadataBase(): URL {
  const env =
    typeof process !== 'undefined' && process.env ? process.env : undefined

  if (env?.VERCEL_ENV === 'production') {
    return new URL(OG_METADATA_PROD_BASE)
  }

  const fromEnv =
    normalizeSiteOrigin(env?.NEXT_PUBLIC_SITE_URL) ??
    normalizeSiteOrigin(env?.VERCEL_PROJECT_PRODUCTION_URL)
  if (fromEnv) return new URL(fromEnv)

  if (env?.VERCEL_URL) {
    return new URL(`https://${env.VERCEL_URL.replace(/\/+$/, '')}`)
  }

  return new URL('http://localhost:3000')
}

export function generateNextjsMetadata(
  options: OGTestOptions,
  pathname: string,
  metadataBase: URL
): Metadata {
  const title = visibleTitle(options)
  const htmlDesc = getContent('description', options.desc, 'html')

  const metadata: Metadata = {
    title,
  }

  if (htmlDesc) metadata.description = htmlDesc

  if (options.og !== 'none' && hasAnyOg(options.og)) {
    const og = options.og
    const ogUrl =
      og.url ??
      new URL(
        pathname.startsWith('/') ? pathname : `/${pathname}`,
        metadataBase
      ).href
    const ogTitle = getContent('title', og.title, 'og')
    const ogDesc = getContent('description', og.desc, 'og')

    const ogImagePathname = og.image !== 'none' ? ogImagePath(og.image) : null
    const ogVideoPathname = ogVideoPath(og.video)

    metadata.openGraph = {
      type: og.type,
      url: ogUrl,
      siteName: 'Site Name',
      ...(ogTitle ? { title: ogTitle } : {}),
      ...(ogDesc ? { description: ogDesc } : {}),
      ...(ogImagePathname ? { images: [{ url: ogImagePathname }] } : {}),
      ...(ogVideoPathname
        ? {
            videos: [
              {
                // Next resolves image URLs against metadataBase, but not video URLs
                url: new URL(ogVideoPathname, metadataBase).href,
                type: 'video/mp4',
                width: 1200,
                height: 630,
              },
            ],
          }
        : {}),
    }
  }

  if (options.twitter === 'none') {
    metadata.twitter = NEXT_METADATA_TWITTER_OMITTED_SENTINEL
  } else {
    const tw = options.twitter
    if (isTwitterEntirelyOmitted(tw)) {
      metadata.twitter = NEXT_METADATA_TWITTER_OMITTED_SENTINEL
    } else {
      const twTitle = getContent('title', tw.title, 'twitter')
      const twDesc = getContent('description', tw.description, 'twitter')
      const twImgPath = twitterImagePath(tw.image)
      const blockOgIntoTwitter = Boolean(metadata.openGraph)

      metadata.twitter = {
        ...(tw.card === 'none'
          ? { card: TWITTER_FIELD_SENTINEL_CARD }
          : { card: tw.card }),
        ...(twTitle
          ? { title: twTitle }
          : blockOgIntoTwitter
            ? { title: TWITTER_FIELD_SENTINEL_TITLE }
            : {}),
        ...(twDesc
          ? { description: twDesc }
          : blockOgIntoTwitter
            ? { description: TWITTER_FIELD_SENTINEL_DESCRIPTION }
            : {}),
        ...(twImgPath
          ? { images: [twImgPath] }
          : blockOgIntoTwitter
            ? { images: [] }
            : {}),
        ...(tw.url ? { url: tw.url } : {}),
        ...(tw.site?.trim() ? { site: tw.site.trim() } : {}),
      } as Metadata['twitter']
    }
  }

  return metadata
}
