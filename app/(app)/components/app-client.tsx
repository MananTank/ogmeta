'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { URLInput } from '@/app/(app)/components/url-input'
import { useURL } from '@/app/(app)/hooks/use-url'
import { LogoMark } from '@/components/logo-mark'
import { LogoShader } from '@/components/logo-shader'
import { DEFAULT_URL } from '@/lib/constants'
import { fetchDocumentMetadata } from '@/lib/og'
import type { DocumentMetadata } from '@/lib/og-types'
import { isValidUrl, normalizeUrlForFetch } from '@/lib/url'
import { PlatformPreviews } from './previews/index'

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

  const normalizedUrl = useMemo(
    () => (url ? normalizeUrlForFetch(url) : ''),
    [url]
  )

  const errorMessage = !url
    ? undefined
    : ogQuery.error
      ? 'Failed to fetch opengraph metadata'
      : !urlIsValid
        ? 'Invalid URL'
        : null

  return (
    <main>
      <div className="isolate mx-auto mt-[34px] flex h-[300px] max-w-[1200px] items-center justify-center overflow-x-clip md:mt-[55px] md:h-[440px]">
        <div className="relative">
          <LogoShader className="absolute -inset-[125%] -z-10 size-[350%] max-w-none" />
          <LogoMark className="h-[112px] w-auto text-black md:h-[160px]" />
        </div>
      </div>

      <div className="mx-auto max-w-[600px] px-6 pt-[34px] pb-16 sm:px-0 md:pt-[55px]">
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
          {errorMessage && (
            <p
              role="alert"
              className="text-destructive absolute inset-x-0 top-full pt-3 text-center text-[13px] leading-[18px] font-medium"
            >
              {errorMessage}
            </p>
          )}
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
