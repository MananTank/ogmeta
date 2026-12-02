import type { Metadata } from 'next'
import { LogoMark } from '@/components/logo-mark'
import { LogoShader } from '@/components/logo-shader'

export const metadata: Metadata = {
  title: 'Logo',
  robots: { index: false },
}

/**
 * The logo on its own, for capturing app/(app)/opengraph-image.png: use a 1200x630
 * window. Add ?t=12 to freeze the effect 12 seconds in.
 */
export default async function LogoPage(props: {
  searchParams: Promise<{ t?: string }>
}) {
  const t = parseFloat((await props.searchParams).t ?? '')

  return (
    <main className="isolate flex h-screen items-center justify-center overflow-clip">
      <div className="relative">

        <LogoMark className="h-[200px] w-auto text-muted" />
      </div>
    </main>
  )
}
