import type { Metadata } from 'next'
import { BubbleLogo } from '@/app/(app)/components/bubble-logo/bubble-logo'

export const metadata: Metadata = {
  title: 'Branding',
  robots: { index: false },
}

export default function BrandingPage() {
  return (
    <main className="relative flex h-dvh items-center justify-center overflow-clip">
      <div className="aspect-[2.25] h-(--logo-height) [--logo-height:min(22.5rem,40vw,60dvh)]">
        <BubbleLogo fullPage />
      </div>
    </main>
  )
}
