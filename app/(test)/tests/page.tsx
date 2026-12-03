import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronRightIcon } from 'lucide-react'
import {
  TestsBackLink,
  TestsBody,
  TestsHeader,
  TestsSection,
} from './components/tests-ui'
import { OG_TEST_FIXTURES } from '@/tests/og-test-fixtures'

export const metadata: Metadata = {
  title: 'OG test fixtures',
  description:
    'Static HTML fixtures for Open Graph and Twitter card behavior (missing fields, images, aspect ratios).',
}

/** Fixtures go in the first group that matches their slug, so new ones always land somewhere */
const GROUPS: { label: string; matches: (slug: string) => boolean }[] = [
  { label: 'Lengths', matches: (slug) => slug.startsWith('complete-') },
  { label: 'Images', matches: (slug) => slug.startsWith('image-') },
  { label: 'Videos', matches: (slug) => slug.startsWith('video') },
  {
    label: 'Twitter cards',
    matches: (slug) => slug.startsWith('twitter-card-'),
  },
  { label: 'Partial data', matches: () => true },
]

const FIXTURE_GROUPS = GROUPS.map((group) => ({
  label: group.label,
  slugs: [] as string[],
}))
for (const slug of Object.keys(OG_TEST_FIXTURES)) {
  FIXTURE_GROUPS[GROUPS.findIndex((group) => group.matches(slug))].slugs.push(
    slug
  )
}

export default function TestsIndexPage() {
  return (
    <main className="relative pb-32">
      <TestsBackLink href="/" label="og meta home" />

      <TestsHeader
        title="Test fixtures"
        description="Pages with different metadata configurations to test how each platform renders them"
      />

      <TestsBody>
        {FIXTURE_GROUPS.filter((group) => group.slugs.length > 0).map(
          (group) => (
            <TestsSection key={group.label} label={group.label}>
              <ul className="bg-muted/50 flex flex-col divide-y divide-black/[0.07] overflow-hidden rounded-xl">
                {group.slugs.map((slug) => (
                  <li key={slug}>
                    <Link
                      href={`/tests/${slug}`}
                      className="group hover:bg-muted focus-visible:ring-ring flex h-11 items-center gap-2 pr-3 pl-4 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    >
                      <span className="text-foreground min-w-0 flex-1 truncate text-sm">
                        {OG_TEST_FIXTURES[slug].name}
                      </span>
                      <ChevronRightIcon
                        aria-hidden
                        className="text-muted-foreground/50 group-hover:text-muted-foreground size-4 shrink-0"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </TestsSection>
          )
        )}
      </TestsBody>
    </main>
  )
}
