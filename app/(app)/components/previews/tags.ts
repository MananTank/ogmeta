/** Shown for values taken from the page's HTML rather than a social meta tag */
export const DOC_TITLE_TAG = '<title>'
export const DOC_DESCRIPTION_TAG = '<meta description>'
/** Shown for values taken from the link itself, like its domain */
export const URL_TAG = 'url'

/** The first non-empty candidate's value and the tag it came from */
export function firstTagged(
  candidates: [value: string | undefined, tag: string][]
): { value: string; tag: string | null } {
  for (const [value, tag] of candidates) {
    const trimmed = value?.trim()
    if (trimmed) return { value: trimmed, tag }
  }
  return { value: '', tag: null }
}
