import icon from '@/app/icon0.svg'
import { cn } from '@/lib/utils'

export function AppIcon(props: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={icon.src}
      alt=""
      width={208}
      height={208}
      draggable={false}
      className={cn('select-none', props.className)}
    />
  )
}
