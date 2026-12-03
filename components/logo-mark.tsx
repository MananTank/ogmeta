import { cn } from '@/lib/utils'

const TAIL_PATH =
  'M31.68 0H20.8A5.12 5.12 0 0 0 20.8 10.24H15.68V16H25.92A5.76 5.76 0 0 0 31.68 10.24Z'

/** LogoMark's shape as a CSS mask-image. Use it on a box with LogoMark's aspect ratio. */
export const LOGO_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 31.68 16"><circle cx="8" cy="8" r="8"/><path d="${TAIL_PATH}"/></svg>`
)}")`

/**
 * A solid "og" made of circles and straight edges, with both letters at full height and width.
 * The o touches the bowl of the g and the corner of its tail.
 */
export function LogoMark(props: { className?: string }) {
  return (
    <svg
      viewBox="0 0 31.68 16"
      fill="currentColor"
      aria-hidden
      className={cn('select-none', props.className)}
    >
      <circle cx="8" cy="8" r="8" />
      <path d={TAIL_PATH} />
    </svg>
  )
}
