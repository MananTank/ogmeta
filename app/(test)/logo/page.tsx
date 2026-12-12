import type { Metadata } from 'next'
import { LogoMark } from '@/components/logo-mark'

export const metadata: Metadata = {
  title: 'Logo',
  robots: { index: false },
}

/** The logo on its own, for capturing app/(app)/opengraph-image.png: use a 1200x630 window. */
export default function LogoPage() {
  return (
    <main className="flex h-screen items-center justify-center overflow-clip">
      <LogoMark className="text-foreground h-[200px] w-auto" />
    </main>
  )
}
