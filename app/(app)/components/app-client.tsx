'use client'

import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { URLInput } from '@/app/(app)/components/url-input'
import { useURL } from '@/app/(app)/hooks/use-url'
import { AppIcon } from '@/components/app-icon'
import { DEFAULT_URL } from '@/lib/constants'
import { fetchDocumentMetadata } from '@/lib/og'
import type { DocumentMetadata } from '@/lib/og-types'
import type { PreviewViewport } from '@/lib/preview-viewport'
import { isValidUrl, normalizeUrlForFetch } from '@/lib/url'
import { PreviewControls } from './preview-controls'
import { PlatformPreviews } from './previews/index'

export function App(props: { defaultURLData: DocumentMetadata | null }) {
  const { url, setUrl, isURLReady } = useURL()
  const [previewViewport, setPreviewViewport] =
    useState<PreviewViewport>('desktop')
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
      <div className="relative isolate mx-auto mt-[34px] flex h-[300px] max-w-[1200px] items-center justify-center md:mt-[55px] md:h-[440px]">
        <div aria-hidden className="logo-grid absolute inset-0 -z-10" />
        <AppIcon className="logo-shadow size-[150px] md:size-[208px]" />
      </div>

      <div className="mx-auto max-w-[600px] px-6 pt-[34px] pb-16 sm:px-0 md:pt-[55px]">
        <header className="flex flex-col items-center text-center">
          <h1 className="text-foreground text-[15px] leading-6 font-medium tracking-[-0.24px]">
            og meta
          </h1>
          <p className="text-muted-foreground text-[15px] leading-6 tracking-[-0.24px]">
            Preview links on social platforms
          </p>
        </header>

        <div className="relative mx-auto mt-10 max-w-[440px]">
          <URLInput
            debouncedUrl={url}
            setDebouncedUrl={setUrl}
            isURLReady={isURLReady}
            metadata={ogQuery.data}
            isLoading={showLoadingState}
            isError={!!errorMessage}
          />
          <PreviewControls
            className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 sm:inline-flex"
            viewport={previewViewport}
            onViewportChange={setPreviewViewport}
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
        previewViewport={previewViewport}
        urlInput={normalizedUrl}
        isValidUrl={urlIsValid}
        isURLReady={isURLReady}
      />
    </main>
  )
}
