import { cn } from '@/lib/utils'

/**
 * A solid "og" made of circles and straight edges, with both letters at full height.
 * The o touches the bowl of the g and the corner of its tail.
 */
export function LogoMark(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 25.92 16"
      fill="currentColor"
      aria-hidden
      className={cn('select-none', props.className)}
    >
      <circle cx="8" cy="8" r="8" />
      <path d="M25.92 0H20.8A5.12 5.12 0 0 0 20.8 10.24H15.68V16H20.16A5.76 5.76 0 0 0 25.92 10.24Z" />
    </svg>
  )
}
