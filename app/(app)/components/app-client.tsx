'use client'

import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import dynamic from 'next/dynamic'
import { useLayoutEffect, useMemo } from 'react'
import { URLInput } from '@/app/(app)/components/url-input'
import { useURL } from '@/app/(app)/hooks/use-url'
import { DEFAULT_URL } from '@/lib/constants'
import { fetchDocumentMetadata } from '@/lib/og'
import type { DocumentMetadata } from '@/lib/og-types'
import { isValidUrl, normalizeUrlForFetch } from '@/lib/url'
import styles from '../entrance.module.css'
import { BubbleLogo } from './bubble-logo/bubble-logo'
import { PlatformPreviews } from './previews/index'

const HomeLogo =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_BUBBLE_CONTROLS === 'true'
    ? dynamic(() => import('./bubble-logo/controls'), { ssr: false })
    : BubbleLogo

export function App(props: { defaultURLData: DocumentMetadata | null }) {
  const { url, setUrl, isURLReady } = useURL()
  const urlIsValid = isValidUrl(url)
  const queryEnabled = isURLReady && urlIsValid

  useLayoutEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'instant' })
    scrollToTop()

    // Restoring a cached page skips the mount, so reset on back/forward too.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) scrollToTop()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      history.scrollRestoration = previous
    }
  }, [])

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
      <div className="min-h-[90dvh] overflow-x-clip pb-16">
        <div
          className={`${styles.hero} relative isolate mx-auto flex items-center justify-center pb-[clamp(4rem,13dvh,6rem)]`}
        >
          <div className="mt-[calc(43dvh-var(--logo-height)/2)] aspect-[2.25] h-(--logo-height) [--logo-height:min(14rem,44vw,32dvh)]">
            <HomeLogo />
          </div>
        </div>

        <div className={`${styles.search} mx-auto max-w-[600px] px-6`}>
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
      </div>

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
