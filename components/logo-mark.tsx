import { cn } from '@/lib/utils'

/** A solid "og" made of circles and straight edges. */
export function LogoMark(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 20 16"
      fill="currentColor"
      aria-hidden
      className={cn('select-none', props.className)}
    >
      <circle cx="5" cy="5" r="5" />
      <path d="M20 0H15A5 5 0 0 0 15 10H10V16H14A6 6 0 0 0 20 10Z" />
    </svg>
  )
}
