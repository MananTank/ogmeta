'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { useMemo } from 'react'
import { URLInput } from '@/app/(app)/components/url-input'
import { useURL } from '@/app/(app)/hooks/use-url'
import { LogoFilm } from '@/app/(app)/components/logo-film'
import { LogoShader } from '@/components/logo-shader'
import { DEFAULT_URL } from '@/lib/constants'
import { fetchDocumentMetadata } from '@/lib/og'
import type { DocumentMetadata } from '@/lib/og-types'
import { fetchImagePalette } from '@/lib/palette'
import { isValidUrl, normalizeUrlForFetch } from '@/lib/url'
import { PlatformPreviews } from './previews/index'
import { effectiveTwitterPreview } from './previews/twitter/utils'

export function App(props: { defaultURLData: DocumentMetadata | null }) {
  const { url, setUrl, isURLReady } = useURL()
  const urlIsValid = isValidUrl(url)
  const queryEnabled = isURLReady && urlIsValid

  const ogQuery = useQuery({
    queryKey: ['og', url],
    queryFn: async () => {
      const result = await fetchDocumentMetadata(normalizeUrlForFetch(url))
      if (result.type === 'error') {
        throw new Error(result.error)
      }
      return result.data
    },
    enabled: queryEnabled,
    retry: false,
    initialData:
      url === DEFAULT_URL && props.defaultURLData
        ? props.defaultURLData
        : undefined,
  })

  const showLoadingState = ogQuery.isFetching || !isURLReady

  const paletteImages = paletteImageCandidates(ogQuery.data)
  const paletteQuery = useQuery({
    queryKey: ['palette', ...paletteImages],
    queryFn: async () => {
      for (const image of paletteImages) {
        const palette = await fetchImagePalette(image)
        if (palette) return palette
      }
      return null
    },
    enabled: paletteImages.length > 0,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  })
  // While a new link loads, keep the last colors instead of flashing the defaults
  const palette =
    paletteImages.length > 0 || ogQuery.isFetching
      ? (paletteQuery.data ?? null)
      : null

  const normalizedUrl = useMemo(
    () => (url ? normalizeUrlForFetch(url) : ''),
    [url]
  )

  const errorMessage = !url
    ? undefined
    : ogQuery.error
      ? ogQuery.error.message
      : !urlIsValid
        ? 'Invalid URL'
        : null

  return (
    <main>
      <div className="h-64" />

      <div className="isolate mx-auto flex items-center justify-center">
        <LogoFilm palette={palette} />
      </div>

      <div className="h-16" />

      <div className="mx-auto max-w-[600px] px-6">
        <h1 className="sr-only">og meta</h1>
        <div className="relative mx-auto max-w-[560px]">
          <URLInput
            debouncedUrl={url}
            setDebouncedUrl={setUrl}
            isURLReady={isURLReady}
            metadata={ogQuery.data}
            isLoading={showLoadingState}
            isError={!!errorMessage}
          />
          <MotionConfig reducedMotion="user">
            <AnimatePresence initial={false}>
              {errorMessage && (
                <motion.p
                  key={errorMessage}
                  role="alert"
                  initial={{ opacity: 0, y: -4, filter: 'blur(2px)' }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    filter: 'blur(0px)',
                    transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
                  }}
                  exit={{
                    opacity: 0,
                    y: -4,
                    filter: 'blur(2px)',
                    transition: { duration: 0.15, ease: [0.4, 0, 1, 1] },
                  }}
                  className="text-destructive absolute inset-x-0 top-full pt-5 text-center text-[13px] leading-[18px]"
                >
                  {errorMessage}
                </motion.p>
              )}
            </AnimatePresence>
          </MotionConfig>
        </div>
      </div>

      <div className="h-32" />

      <PlatformPreviews
        data={ogQuery.data ?? null}
        isLoading={showLoadingState}
        isError={isURLReady && !!ogQuery.error}
        urlInput={normalizedUrl}
        isValidUrl={urlIsValid}
        isURLReady={isURLReady}
      />
    </main>
  )
}

/** Images to take colors from, in order: the one the Twitter preview shows, then og:image */
function paletteImageCandidates(data: DocumentMetadata | undefined) {
  if (!data) return []
  const twitter = effectiveTwitterPreview(data)
  const images = [
    twitter.isValidImage ? twitter.image : '',
    data.openGraph.isValidImage ? data.openGraph.image : '',
  ].filter(Boolean)
  return [...new Set(images)]
}
