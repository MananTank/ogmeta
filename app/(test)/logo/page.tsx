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
      {/* Center the letters and let the tail of the g hang below: 3 of 16 units */}
      <div className="relative translate-y-[18.75%]">
        <LogoShader
          className="absolute -inset-[125%] -z-10 size-[350%] max-w-none"
          frozenAt={Number.isFinite(t) ? t : undefined}
        />
        <LogoMark className="h-[200px] w-auto text-black" />
      </div>
    </main>
  )
}
