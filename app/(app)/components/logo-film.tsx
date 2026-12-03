import { PrismFill } from '@/app/(app)/components/prism-fill'
import { LOGO_MASK } from '@/components/logo-mark'
import type { ImagePalette } from '@/lib/palette-types'

/** The logo filled with the Prism Film shader, which fades in over the logo's shape. */
export function LogoFilm(props: { palette: ImagePalette | null }) {
  return (
    <div
      aria-hidden
      className="bg-muted relative aspect-[31.68/16] h-36"
      style={{ maskImage: LOGO_MASK, maskSize: '100% 100%' }}
    >
      <PrismFill
        background="var(--muted, #F0F0F0)"
        palette={props.palette}
        size={150}
      />
    </div>
  )
}
