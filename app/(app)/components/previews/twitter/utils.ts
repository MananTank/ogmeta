import type { DocumentMetadata } from '@/lib/og-types'
import {
  DOC_DESCRIPTION_TAG,
  DOC_TITLE_TAG,
  firstTagged,
  type Tag,
} from '../tags'

export function effectiveTwitterPreview(data: DocumentMetadata): {
  title: string
  titleTag: Tag | null
  description: string
  descriptionTag: Tag | null
  image: string
  imageTag: Tag | null
  isValidImage: boolean
  card: string | undefined
} {
  const og = data.openGraph
  const tw = data.twitter

  const title = firstTagged([
    [tw.title, 'twitter:title'],
    [og.title, 'og:title'],
    [data.doc.title, DOC_TITLE_TAG],
  ])
  const description = firstTagged([
    [tw.description, 'twitter:description'],
    [og.description, 'og:description'],
    [data.doc.description, DOC_DESCRIPTION_TAG],
  ])

  const hasTwImage = Boolean(tw.image?.trim())
  const image = hasTwImage ? tw.image : og.image
  const isValidImage = hasTwImage ? tw.isValidImage : og.isValidImage
  const imageTag = firstTagged([
    [tw.image, 'twitter:image'],
    [og.image, 'og:image'],
  ]).tag

  const raw = tw.card?.trim().toLowerCase()
  const card = raw || undefined

  return {
    title: title.value,
    titleTag: title.tag,
    description: description.value,
    descriptionTag: description.tag,
    image,
    imageTag,
    isValidImage,
    card,
  }
}
