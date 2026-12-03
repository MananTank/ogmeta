import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { PlatformPreviews } from '@/app/(app)/components/previews'
import { OG_TEST_FIXTURES } from '@/tests/og-test-fixtures'
import { generateAPIData } from '@/tests/og-test-fixture-preview'
import {
  getContent,
  getOgTestsMetadataBase,
  generateNextjsMetadata,
  isTwitterEntirelyOmitted,
  type OGTestOptions,
} from '@/tests/og-test-data'
import {
  TestsBackLink,
  TestsCard,
  TestsField,
  TestsHeader,
  TestsBody,
  TestsSection,
} from '../components/tests-ui'

export const dynamic = 'force-static'

export function generateStaticParams() {
  return Object.keys(OG_TEST_FIXTURES).map((slug) => ({ slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const fixture = OG_TEST_FIXTURES[slug]
  if (!fixture) return {}
  const pathname = `/tests/${slug}`
  return generateNextjsMetadata(
    fixture.config,
    pathname,
    getOgTestsMetadataBase()
  )
}

const IMAGE_LABELS: Record<string, string> = {
  '1/1': 'Square, 1200×1200',
  '1200/630': 'Landscape, 1200×630',
  broken: 'Broken link',
}

const VIDEO_LABELS: Record<string, string> = {
  '1200/630': 'MP4, 1200×630',
  broken: 'Broken link',
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const fixture = OG_TEST_FIXTURES[slug]
  if (!fixture) notFound()

  const pathname = `/tests/${slug}`
  const fullUrl = new URL(pathname, getOgTestsMetadataBase()).href

  return (
    <main className="relative pb-32">
      <TestsBackLink href="/tests" label="All tests" />

      <TestsHeader title={fixture.name} description={fixture.name} />

      <TestsBody>
        <HtmlTags config={fixture.config} />
        <OpenGraphTags config={fixture.config} />
        <TwitterTags config={fixture.config} />
      </TestsBody>

      <div className="mt-24">
        <PlatformPreviews
          data={generateAPIData(fixture.config, fullUrl)}
          isLoading={false}
          isError={false}
          urlInput={fullUrl}
          isValidUrl
          isURLReady
        />
      </div>
    </main>
  )
}

function HtmlTags(props: { config: OGTestOptions }) {
  return (
    <TestsSection label="HTML">
      <TestsCard as="dl" className="divide-y divide-black/[0.07]">
        <TestsField
          label="title"
          value={getContent('title', props.config.title, 'html')}
        />
        <TestsField
          label="description"
          value={getContent('description', props.config.desc, 'html')}
        />
      </TestsCard>
    </TestsSection>
  )
}

function OpenGraphTags(props: { config: OGTestOptions }) {
  const og = props.config.og
  return (
    <TestsSection label="Open Graph">
      {og === 'none' ? (
        <NoTags />
      ) : (
        <TestsCard as="dl" className="divide-y divide-black/[0.07]">
          <TestsField
            label="og:title"
            value={getContent('title', og.title, 'og')}
          />
          <TestsField
            label="og:description"
            value={getContent('description', og.desc, 'og')}
          />
          <TestsField
            label="og:image"
            value={IMAGE_LABELS[og.image] ?? null}
          />
          {og.video && (
            <TestsField
              label="og:video"
              value={VIDEO_LABELS[og.video] ?? null}
            />
          )}
          <TestsField label="og:type" value={og.type} />
        </TestsCard>
      )}
    </TestsSection>
  )
}

function TwitterTags(props: { config: OGTestOptions }) {
  const twitter = props.config.twitter
  return (
    <TestsSection label="Twitter">
      {twitter === 'none' || isTwitterEntirelyOmitted(twitter) ? (
        <NoTags />
      ) : (
        <TestsCard as="dl" className="divide-y divide-black/[0.07]">
          <TestsField
            label="twitter:card"
            value={twitter.card === 'none' ? null : twitter.card}
          />
          <TestsField
            label="twitter:title"
            value={getContent('title', twitter.title, 'twitter')}
          />
          <TestsField
            label="twitter:description"
            value={getContent('description', twitter.description, 'twitter')}
          />
          <TestsField
            label="twitter:image"
            value={IMAGE_LABELS[twitter.image] ?? null}
          />
          <TestsField label="twitter:site" value={twitter.site ?? null} />
        </TestsCard>
      )}
    </TestsSection>
  )
}

function NoTags() {
  return (
    <TestsCard className="text-muted-foreground/70 px-4 py-3 text-[13px] leading-5">
      No tags
    </TestsCard>
  )
}
