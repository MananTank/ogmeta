import type { OGTestOptions } from '@/tests/og-test-data'

export type OgTestFixture = {
  /** Shown in the tests list instead of the slug */
  name: string
  config: OGTestOptions
}

/** Deliberately invalid input for URL validation in previews / UI tests. */
export const OG_TEST_INVALID_URL_INPUT = 'not-a-valid-url'

export const OG_TEST_FIXTURES: Record<string, OgTestFixture> = {
  // Length variations
  'complete-short': {
    name: 'All tags, short text',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'short',
        image: '1200/630',
        site: '@example',
      },
    },
  },
  'complete-long': {
    name: 'All tags, long text',
    config: {
      title: 'long',
      desc: 'long',
      og: {
        title: 'long',
        desc: 'long',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'long',
        card: 'summary_large_image',
        description: 'long',
        image: '1200/630',
        site: '@example',
      },
    },
  },
  // Image variations
  'image-square': {
    name: 'Square image',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1/1',
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'short',
        image: '1/1',
      },
    },
  },
  'image-broken': {
    name: 'Broken image link',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: 'broken',
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'short',
        image: 'broken',
      },
    },
  },
  'image-none': {
    name: 'No image',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: 'none', // missing
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'none',
        image: 'none', // missing
      },
    },
  },
  // Video variations
  video: {
    name: 'Video',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        video: '1200/630',
        type: 'video.other',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'short',
        image: '1200/630',
      },
    },
  },
  'video-no-image': {
    name: 'Video without image',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: 'none',
        video: '1200/630',
        type: 'video.other',
      },
      twitter: 'none',
    },
  },
  'video-broken': {
    name: 'Broken video link',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        video: 'broken',
        type: 'video.other',
      },
      twitter: 'none',
    },
  },
  // Partial Data
  'only-twitter': {
    name: 'Twitter tags only',
    config: {
      title: 'none',
      desc: 'none',
      og: 'none',
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'short',
        image: '1200/630',
      },
    },
  },
  'no-meta': {
    name: 'No metadata at all',
    config: {
      title: 'none',
      desc: 'none',
      og: 'none',
      twitter: 'none',
    },
  },
  'only-title': {
    name: 'Page title only',
    config: {
      title: 'short',
      desc: 'none',
      og: 'none',
      twitter: 'none',
    },
  },
  'only-desc': {
    name: 'Meta description only',
    config: {
      title: 'none',
      desc: 'short',
      og: 'none',
      twitter: 'none',
    },
  },
  'only-meta': {
    name: 'Page title and description only',
    config: {
      title: 'short',
      desc: 'short',
      og: 'none',
      twitter: 'none',
    },
  },
  'only-og': {
    name: 'Open Graph tags only',
    config: {
      title: 'none',
      desc: 'none',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: 'none',
    },
  },
  'no-og-title': {
    name: 'No og:title or twitter:title',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'none', // missing
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'none', // missing
        card: 'summary_large_image',
        description: 'short',
        image: '1200/630',
      },
    },
  },
  'no-og-description': {
    name: 'No og:description',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'none', // missing
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'none',
        card: 'summary_large_image',
        description: 'none', // missing
        image: '1200/630',
      },
    },
  },
  'no-twitter': {
    name: 'No Twitter tags',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: 'none',
    },
  },
  'no-twitter-description': {
    name: 'No twitter:description',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'none',
        image: '1200/630',
      },
    },
  },
  // Twitter Card variations
  'twitter-card-summary': {
    name: 'Summary card',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary',
        description: 'short',
        image: '1200/630',
      },
    },
  },
  'twitter-card-none': {
    name: 'No twitter:card',
    config: {
      title: 'long',
      desc: 'long',
      og: {
        title: 'long',
        desc: 'long',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'long',
        card: 'none',
        description: 'long',
        image: '1200/630',
        site: '@example',
      },
    },
  },
  'twitter-card-large-image': {
    name: 'Large image card',
    config: {
      title: 'short',
      desc: 'short',
      og: {
        title: 'short',
        desc: 'short',
        image: '1200/630',
        type: 'website',
      },
      twitter: {
        title: 'short',
        card: 'summary_large_image',
        description: 'short',
        image: '1200/630',
      },
    },
  },
}
