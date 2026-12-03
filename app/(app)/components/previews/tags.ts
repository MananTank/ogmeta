/** Shown for values taken from the page's HTML rather than a social meta tag */
export const DOC_TITLE_TAG = '<title>'
export const DOC_DESCRIPTION_TAG = '<meta description>'
/** Shown for values taken from the link itself, like its domain */
export const URL_TAG = 'url'

/** One of the tags a platform tries for a value, and whether the page sets it */
export type ChainLink = { name: string; isSet: boolean }

/** The tag a value came from, among every tag the platform tries for it, in order */
export type Tag = { name: string; chain: ChainLink[] }

/** The first non-empty candidate's value and the tag it came from */
export function firstTagged(
  candidates: [value: string | undefined, tag: string][]
): { value: string; tag: Tag | null } {
  const chain = candidates.map(([value, name]) => ({
    name,
    isSet: Boolean(value?.trim()),
  }))
  for (const [value, name] of candidates) {
    const trimmed = value?.trim()
    if (trimmed) return { value: trimmed, tag: { name, chain } }
  }
  return { value: '', tag: null }
}

/**
 * The attributes annotations read a part's tag from. A plain name is a tag the
 * platform reads with no fallback.
 */
export function tagAttributes(tag: Tag | string | null | undefined) {
  if (!tag) return {}
  const { name, chain } =
    typeof tag === 'string'
      ? { name: tag, chain: [{ name: tag, isSet: true }] }
      : tag
  return { 'data-tag': name, 'data-chain': JSON.stringify(chain) }
}
