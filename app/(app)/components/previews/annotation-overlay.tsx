'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import type { ChainLink } from './tags'

type Box = { left: number; top: number; right: number; bottom: number }

type Part = {
  tag: string
  /** Every tag the platform tries for this part, in order */
  chain: ChainLink[]
  isMedia: boolean
  /** What it draws: the whole image, or the extent of its text */
  ink: Box
  labelWidth: number
}

type Frame = {
  width: number
  height: number
  isCircle: boolean
  /** The preview card the parts belong to */
  subject: Box
  parts: Part[]
}

type Placed = {
  part: Part
  anchor: { x: number; y: number }
  /** Where the leader runs vertically out to its badge */
  column: number
  leader: string
  badge: { x: number; y: number; align: BadgeAlign }
  /** Away from the card, where the badge's fallback chain opens */
  direction: Direction
}

/** Which of the badge's edges, or its center, sits at its x */
type BadgeAlign = 'start' | 'center' | 'end'

type Direction = 'up' | 'down'

/** How far badges may reach: inside the section's circle, or anywhere in its box */
type Fit = 'circle' | 'section'

const FITS: Fit[] = ['circle', 'section']

/** From the card's edge to the rows of badges above and below it, tightest last */
const ROW_GAPS = [72, 52, 32, 20]
/** How far in from a badge's end its leader meets it, when the badge is slid aside */
const LEADER_INSET = 16
/** On sections that aren't circles, badges stay below the platform name */
const NAME_CLEARANCE = 80
/** Badges stay above the section's annotations toggle, further on sections that aren't circles */
const TOGGLE_CLEARANCE = { circle: 64, box: 88 }
const BADGE_HEIGHT = 22
/** Between badges side by side in a row */
const BADGE_GAP = 16
const BADGE_PADDING_X = 8
/** Badges stay this far inside the section's edge, or its circle */
const EDGE_MARGIN = 12
/** From the last letter of a text to the center of its leader's diamond */
const TEXT_ANCHOR_GAP = 9
/** From the edge of an image to the center of its leader's diamond */
const MEDIA_ANCHOR_INSET = 12
/** From the diamond marking a part to each of its points */
const DIAMOND_RADIUS = 3.5
/** Between leaders that run side by side: room for their badges to slide apart, one each way */
const LEADER_SPACING = 2 * LEADER_INSET + BADGE_GAP
/** From a leader to any badge it passes */
const LEADER_CLEARANCE = 16
/** Between a badge and its fallback chain */
const CHAIN_CARD_GAP = 6

/** Annotates each `[data-tag]` part inside `content` with the tag it came from */
export function AnnotationOverlay(props: {
  section: HTMLElement
  content: HTMLElement
}) {
  const [frame, setFrame] = React.useState<Frame | null>(null)
  /** The badge whose fallback chain is open */
  const [active, setActive] = React.useState<number | null>(null)

  React.useLayoutEffect(() => {
    const section = props.section
    const content = props.content

    const context = document.createElement('canvas').getContext('2d')
    const observed = new Set<Element>()
    let raf = 0
    let ignore = false

    const update = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        if (ignore) return
        const tagged = new Set(content.querySelectorAll('[data-tag]'))
        for (const element of observed) {
          if (!tagged.has(element)) {
            resizeObserver.unobserve(element)
            observed.delete(element)
          }
        }
        for (const element of tagged) {
          if (!observed.has(element)) {
            resizeObserver.observe(element)
            observed.add(element)
          }
        }
        const next = measure(section, content, context)
        setFrame((prev) =>
          JSON.stringify(prev) === JSON.stringify(next) ? prev : next
        )
      })
    }

    const resizeObserver = new ResizeObserver(update)
    resizeObserver.observe(section)
    resizeObserver.observe(content)
    const mutationObserver = new MutationObserver(update)
    mutationObserver.observe(content, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['data-tag', 'data-chain', 'src'],
    })
    document.fonts.ready.then(update)
    update()

    return () => {
      ignore = true
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      mutationObserver.disconnect()
    }
  }, [props.section, props.content])

  const placed = React.useMemo(() => (frame ? layout(frame) : []), [frame])

  if (!frame || placed.length === 0) return null

  const activeItem = active === null ? null : placed[active]

  return (
    <div
      // A new set of parts fades in again rather than jumping in
      key={frame.parts.map((part) => part.tag).join()}
      aria-hidden
      className="animate-in fade-in pointer-events-none absolute inset-0 z-10 duration-200 ease-out motion-reduce:animate-none"
    >
      <svg
        className="absolute inset-0 overflow-visible"
        width={frame.width}
        height={frame.height}
        viewBox={`0 0 ${frame.width} ${frame.height}`}
      >
        {placed.map((item, i) => (
          <g
            key={i}
            className={cn(
              'transition-opacity duration-150 ease-out motion-reduce:transition-none',
              active !== null && active !== i && 'opacity-30'
            )}
          >
            <path
              d={item.leader}
              className={cn(
                'fill-none transition-[stroke] duration-150 ease-out motion-reduce:transition-none',
                active === i ? 'stroke-foreground/40' : 'stroke-foreground/15'
              )}
            />
            <path
              d={diamond(item.anchor.x, item.anchor.y)}
              className="stroke-foreground fill-none"
            />
          </g>
        ))}
      </svg>
      {placed.map((item, i) => (
        <Callout
          key={i}
          tag={item.part.tag}
          x={item.badge.x}
          y={item.badge.y}
          align={item.badge.align}
          isActive={active === i}
          isDimmed={active !== null && active !== i}
          onActiveChange={(isActive) =>
            setActive((current) =>
              isActive ? i : current === i ? null : current
            )
          }
        />
      ))}
      {activeItem && <ChainCard key={active} item={activeItem} />}
    </div>
  )
}

const ALIGN_SHIFT: Record<BadgeAlign, string> = {
  start: '0',
  center: '-50%',
  end: '-100%',
}

const CARD_SHADOW =
  'shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05)] [corner-shape:squircle]'

function Callout(props: {
  tag: string
  x: number
  y: number
  align: BadgeAlign
  isActive: boolean
  isDimmed: boolean
  onActiveChange: (isActive: boolean) => void
}) {
  return (
    <span
      // Hover opens the chain with a mouse; a tap toggles it on touch
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') props.onActiveChange(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') props.onActiveChange(false)
      }}
      onClick={(event) => {
        if ((event.nativeEvent as PointerEvent).pointerType !== 'mouse') {
          props.onActiveChange(!props.isActive)
        }
      }}
      className={cn(
        'bg-background text-muted-foreground pointer-events-auto absolute top-0 left-0 cursor-default rounded-[7px] px-2 text-xs leading-[22px] font-medium whitespace-nowrap transition-opacity duration-150 ease-out supports-[corner-shape:squircle]:rounded-[11px] motion-reduce:transition-none',
        CARD_SHADOW,
        props.isDimmed && 'opacity-30'
      )}
      style={{
        height: BADGE_HEIGHT,
        transform: `translate(${props.x}px, ${props.y}px) translate(${ALIGN_SHIFT[props.align]}, -50%)`,
      }}
    >
      {props.tag}
    </span>
  )
}

/** Every tag the platform tries for a part, in order, opening away from the card */
function ChainCard(props: { item: Placed }) {
  const { badge, direction, part } = props.item
  const usedIndex = part.chain.findIndex((link) => link.name === part.tag)
  const top =
    direction === 'up'
      ? badge.y - BADGE_HEIGHT / 2 - CHAIN_CARD_GAP
      : badge.y + BADGE_HEIGHT / 2 + CHAIN_CARD_GAP
  const originX =
    badge.align === 'start'
      ? 'left'
      : badge.align === 'end'
        ? 'right'
        : 'center'

  return (
    <div
      className="absolute top-0 left-0 z-10"
      style={{
        transform: `translate(${badge.x}px, ${top}px) translate(${ALIGN_SHIFT[badge.align]}, ${direction === 'up' ? '-100%' : '0'})`,
      }}
    >
      <div
        className={cn(
          'bg-background animate-in fade-in zoom-in-95 min-w-52 rounded-[9px] p-1 text-xs whitespace-nowrap duration-150 ease-out supports-[corner-shape:squircle]:rounded-[14px] motion-reduce:animate-none',
          CARD_SHADOW
        )}
        style={{
          transformOrigin: `${originX} ${direction === 'up' ? 'bottom' : 'top'}`,
        }}
      >
        <ol className="relative">
          {part.chain.length > 1 && (
            <span
              aria-hidden
              className="bg-foreground/15 absolute top-3 bottom-3 left-[12.5px] w-px"
            />
          )}
          {part.chain.map((link, i) => {
            const isUsed = i === usedIndex
            return (
              <li
                key={link.name}
                className="flex h-6 items-center gap-2.5 pr-1.5 pl-2"
              >
                <svg
                  aria-hidden
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  className="relative shrink-0"
                >
                  <path
                    d={diamond(5, 5)}
                    className={cn(
                      isUsed
                        ? 'fill-foreground stroke-foreground'
                        : link.isSet
                          ? 'fill-background stroke-foreground/50'
                          : 'fill-background stroke-foreground/25'
                    )}
                  />
                </svg>
                <span
                  className={cn(
                    'font-medium',
                    isUsed
                      ? 'text-foreground'
                      : link.isSet
                        ? 'text-muted-foreground'
                        : 'text-muted-foreground/50 decoration-muted-foreground/40 line-through'
                  )}
                >
                  {link.name}
                </span>
                <span className="text-muted-foreground/60 ml-auto pl-5 text-[11px]">
                  {isUsed ? 'used' : link.isSet ? 'fallback' : 'not set'}
                </span>
              </li>
            )
          })}
        </ol>
        {part.chain.length === 1 && (
          <p className="text-muted-foreground px-2 pt-0.5 pb-1 text-[11px] font-medium">
            No fallback
          </p>
        )}
      </div>
    </div>
  )
}

function measure(
  section: HTMLElement,
  content: HTMLElement,
  context: CanvasRenderingContext2D | null
): Frame {
  const origin = section.getBoundingClientRect()
  const local = (rect: Box): Box => ({
    left: rect.left - origin.left,
    top: rect.top - origin.top,
    right: rect.right - origin.left,
    bottom: rect.bottom - origin.top,
  })

  const sectionStyle = getComputedStyle(section)
  // `rounded-full` computes to a huge radius
  const isCircle =
    parseFloat(sectionStyle.borderTopLeftRadius) >= origin.width / 2
  if (context) context.font = `500 12px ${sectionStyle.fontFamily}`

  const subject = union(
    [...content.children].map((child) => local(child.getBoundingClientRect()))
  )

  const range = document.createRange()
  const parts = [...content.querySelectorAll<HTMLElement>('[data-tag]')]
    .flatMap((element): Part[] => {
      const tag = element.dataset.tag
      const rect = element.getBoundingClientRect()
      if (!tag || rect.width === 0 || rect.height === 0) return []

      const isMedia =
        element instanceof HTMLImageElement ||
        element instanceof HTMLVideoElement
      const block = local(rect)
      let ink = block
      // Text on its own background (a pill over an image) is marked from the pill's edge, not its letters
      const hasBackground =
        getComputedStyle(element).backgroundColor !== 'rgba(0, 0, 0, 0)'
      if (!isMedia && !hasBackground) {
        // Lines stay as tall as their box; only the width shrinks to the text
        range.selectNodeContents(element)
        const text = range.getBoundingClientRect()
        if (text.width > 0) {
          ink = {
            ...block,
            left: Math.max(text.left, rect.left) - origin.left,
            right: Math.min(text.right, rect.right) - origin.left,
          }
        }
      }

      return [
        {
          tag,
          chain: readChain(element, tag),
          isMedia,
          ink,
          labelWidth:
            (context ? context.measureText(tag).width : tag.length * 7) +
            BADGE_PADDING_X * 2,
        },
      ]
    })
    .map((part) => ({
      ...part,
      ink: round(part.ink),
      labelWidth: Math.ceil(part.labelWidth),
    }))

  return {
    width: Math.round(origin.width),
    height: Math.round(origin.height),
    isCircle,
    subject: round(subject),
    parts,
  }
}

/** A part's fallback chain, or just its own tag when it has none */
function readChain(element: HTMLElement, tag: string): ChainLink[] {
  try {
    const chain: unknown = JSON.parse(element.dataset.chain ?? '')
    if (Array.isArray(chain) && chain.length > 0) return chain
  } catch {}
  return [{ name: tag, isSet: true }]
}

type Anchored = { part: Part; anchor: { x: number; y: number } }
type Routed = Anchored & { column: number }
type Option = Anchored & { direction: Direction; cost: number }

/**
 * Badges always sit outside the card. Each part goes to the side its leader
 * crosses least; when the rows don't fit, parts swap sides, fewest first, and
 * then badges may reach past the circle.
 */
function layout(frame: Frame): Placed[] {
  const options = frame.parts.map((part) =>
    (['up', 'down'] as const)
      .map((direction): Option => {
        const anchor = anchorOf(part, direction)
        return {
          part,
          anchor,
          direction,
          cost: crossingCost(frame, part, anchor, direction),
        }
      })
      .toSorted(
        (a, b) =>
          a.cost - b.cost ||
          (a.direction === preferredDirection(frame, part) ? -1 : 1)
      )
  )

  const assignments = Array.from({ length: 2 ** options.length }, (_, mask) => {
    const picked = options.map((pair, i) => pair[(mask >> i) & 1])
    const rows = (direction: Direction) =>
      route(
        frame,
        picked.filter((option) => option.direction === direction),
        direction
      )
    return {
      routed: { up: rows('up'), down: rows('down') },
      cost: picked.reduce((sum, option) => sum + option.cost, 0),
      swaps: picked.filter((option, i) => option !== options[i][0]).length,
    }
  }).toSorted((a, b) => a.cost - b.cost || a.swaps - b.swaps)

  for (const fit of FITS) {
    for (const { routed } of assignments) {
      for (const gap of ROW_GAPS) {
        const up = placeRow(frame, routed.up, 'up', gap, fit)
        const down = up && placeRow(frame, routed.down, 'down', gap, fit)
        if (up && down) return [...up, ...down]
      }
    }
  }

  const { routed } = assignments[0]
  const gap = ROW_GAPS[ROW_GAPS.length - 1]
  return (['up', 'down'] as const).flatMap((direction) =>
    packRow(frame, routed[direction], direction, gap)
  )
}

/**
 * Where no arrangement is clear: badges side by side in leader order, pulled
 * back inside the section, with leaders bending across to any badge that slid
 * off them.
 */
function packRow(
  frame: Frame,
  items: Routed[],
  direction: Direction,
  gap: number
): Placed[] {
  const ordered = items.toSorted((a, b) => a.column - b.column)
  const placed = placeBadges(
    frame,
    ordered,
    direction,
    gap,
    ordered.map(() => 0)
  )
  const lefts: number[] = []
  let right = -Infinity
  for (const item of placed) {
    const left = Math.max(badgeBox(item).left, right + BADGE_GAP)
    lefts.push(left)
    right = left + item.part.labelWidth
  }
  const shift = Math.min(0, frame.width - EDGE_MARGIN - right)

  const sign = direction === 'up' ? -1 : 1
  const edge = rowEdge(frame, direction, gap)
  const bend = crisp(edge - (sign * gap) / 2)
  return placed.map((item, i) => {
    const width = item.part.labelWidth
    const x = Math.max(EDGE_MARGIN, lefts[i] + shift) + width / 2
    const meets = Math.abs(x - item.column) <= width / 2 - LEADER_INSET
    return {
      ...item,
      leader: meets
        ? item.leader
        : `${leaderStart(item.anchor, item.column, sign)}V${bend}H${crisp(x)}V${edge}`,
      badge: { ...item.badge, x, align: 'center' },
    }
  })
}

/**
 * Moves each leader's vertical run right until it clears the text it would
 * cross and the leaders already running beside it. Leaders nearest the card's
 * edge go first, so those from deeper in run outside them and never cross.
 * Images move their marker along instead; text steps out to it sideways.
 */
function route(
  frame: Frame,
  items: Anchored[],
  direction: Direction
): Routed[] {
  const isAhead = (y: number, from: number) =>
    direction === 'up' ? y < from : y > from
  const routed: Routed[] = []
  const ordered = items.toSorted((a, b) =>
    direction === 'up' ? a.anchor.y - b.anchor.y : b.anchor.y - a.anchor.y
  )
  for (const item of ordered) {
    let column = item.anchor.x
    let moved = true
    // Only ever moves right, so it settles
    while (moved) {
      moved = false
      for (const other of frame.parts) {
        if (other === item.part || other.isMedia) continue
        const edge = direction === 'up' ? other.ink.bottom : other.ink.top
        const isInPath =
          other.ink.left - DIAMOND_RADIUS < column &&
          column < other.ink.right + TEXT_ANCHOR_GAP
        if (isAhead(edge, item.anchor.y) && isInPath) {
          column = other.ink.right + TEXT_ANCHOR_GAP
          moved = true
        }
      }
      for (const other of routed) {
        const isBeside = Math.abs(column - other.column) < LEADER_SPACING
        if (isAhead(other.anchor.y, item.anchor.y) && isBeside) {
          column = other.column + LEADER_SPACING
          moved = true
        }
      }
    }
    const canSlide =
      item.part.isMedia && column <= item.part.ink.right - MEDIA_ANCHOR_INSET
    routed.push({
      part: item.part,
      anchor: canSlide ? { ...item.anchor, x: column } : item.anchor,
      column,
    })
  }
  return routed
}

/** Images are marked just inside the edge the leader leaves from; text just past its last letter */
function anchorOf(part: Part, direction: Direction) {
  if (part.isMedia) {
    return {
      x: part.ink.left + (part.ink.right - part.ink.left) * 0.75,
      y:
        direction === 'up'
          ? part.ink.top + MEDIA_ANCHOR_INSET
          : part.ink.bottom - MEDIA_ANCHOR_INSET,
    }
  }
  return { x: part.ink.right + TEXT_ANCHOR_GAP, y: middle(part.ink) }
}

/** What a vertical leader would run through on its way out of the card. Images count double. */
function crossingCost(
  frame: Frame,
  part: Part,
  anchor: { x: number; y: number },
  direction: Direction
) {
  let cost = 0
  for (const other of frame.parts) {
    if (other === part) continue
    const isAhead =
      direction === 'up'
        ? other.ink.bottom <= anchor.y
        : other.ink.top >= anchor.y
    const isInPath = other.ink.left <= anchor.x && anchor.x <= other.ink.right
    if (isAhead && isInPath) cost += other.isMedia ? 2 : 1
  }
  return cost
}

/** With nothing in the way either side, a part goes to its nearer edge of the card, up when centered */
function preferredDirection(frame: Frame, part: Part): Direction {
  return middle(part.ink) - middle(frame.subject) > 1 ? 'down' : 'up'
}

/**
 * A row of badges above or below the card, each on a vertical leader. Where
 * badges would overlap, one slides sideways so its leader meets it near an end.
 * Null when no arrangement fits.
 */
function placeRow(
  frame: Frame,
  items: Routed[],
  direction: Direction,
  gap: number,
  fit: Fit
): Placed[] | null {
  const ordered = items.toSorted((a, b) => a.column - b.column)
  const choices = SLOTS.length
  let best: Placed[] | null = null
  let bestCost = Infinity
  // Every slot for every badge; centered costs nothing
  for (
    let combination = 0;
    combination < choices ** ordered.length;
    combination++
  ) {
    const picks = ordered.map(
      (_, i) => Math.floor(combination / choices ** i) % choices
    )
    const cost = picks.reduce((sum, pick) => sum + SLOTS[pick].cost, 0)
    if (cost >= bestCost) continue

    const placed = placeBadges(frame, ordered, direction, gap, picks)
    if (isClear(frame, placed, fit)) {
      best = placed
      bestCost = cost
    }
  }
  return best
}

/** Badges `gap` past the card's edge, each in the slot `picks` gives it */
function placeBadges(
  frame: Frame,
  items: Routed[],
  direction: Direction,
  gap: number,
  picks: number[]
): Placed[] {
  const sign = direction === 'up' ? -1 : 1
  const edge = rowEdge(frame, direction, gap)
  return items.map((item, i): Placed => {
    const slot = SLOTS[picks[i]]
    const anchor = { x: crisp(item.anchor.x), y: crisp(item.anchor.y) }
    const column = crisp(item.column)
    return {
      part: item.part,
      anchor,
      column,
      leader: `${leaderStart(anchor, column, sign)}V${edge}`,
      badge: {
        x: column + slot.shift,
        y: edge + (sign * BADGE_HEIGHT) / 2,
        align: slot.align,
      },
      direction,
    }
  })
}

/** The line a row of badges sits on, `gap` past the card */
function rowEdge(frame: Frame, direction: Direction, gap: number) {
  return crisp(
    direction === 'up' ? frame.subject.top - gap : frame.subject.bottom + gap
  )
}

/** A leader up to where it turns toward the row. From the diamond's tip, so the line doesn't run through its hollow middle */
function leaderStart(
  anchor: { x: number; y: number },
  column: number,
  sign: number
) {
  return column === anchor.x
    ? `M${anchor.x} ${anchor.y + sign * DIAMOND_RADIUS}`
    : `M${anchor.x + DIAMOND_RADIUS} ${anchor.y}H${column}`
}

/** Where a badge sits on its leader: centered, or slid so the leader meets it near one end */
const SLOTS: { align: BadgeAlign; shift: number; cost: number }[] = [
  { align: 'center', shift: 0, cost: 0 },
  { align: 'end', shift: LEADER_INSET, cost: 1 },
  { align: 'start', shift: -LEADER_INSET, cost: 1 },
]

/** Every badge fits, none overlap, and no leader runs past another's badge */
function isClear(frame: Frame, placed: Placed[], fit: Fit) {
  if (!placed.every((item) => badgeFits(frame, item, fit))) return false
  const boxes = placed.map(badgeBox)
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      if (a.left < b.right + BADGE_GAP && b.left < a.right + BADGE_GAP) {
        return false
      }
    }
  }
  for (const [i, item] of placed.entries()) {
    const from = Math.min(item.anchor.y, item.badge.y)
    const to = Math.max(item.anchor.y, item.badge.y)
    for (const [j, box] of boxes.entries()) {
      if (i === j) continue
      const isAcross =
        item.column > box.left - LEADER_CLEARANCE &&
        item.column < box.right + LEADER_CLEARANCE
      if (isAcross && box.bottom > from && box.top < to) return false
    }
  }
  return true
}

function badgeBox(item: Placed): Box {
  const { x, y, align } = item.badge
  const width = item.part.labelWidth
  const left =
    align === 'start' ? x : align === 'center' ? x - width / 2 : x - width
  return {
    left,
    right: left + width,
    top: y - BADGE_HEIGHT / 2,
    bottom: y + BADGE_HEIGHT / 2,
  }
}

function badgeFits(frame: Frame, item: Placed, fit: Fit) {
  const box = badgeBox(item)
  return [box.top, box.bottom].every((rowY) => {
    const [min, max] = rowSpan(frame, rowY, fit)
    return box.left >= min && box.right <= max
  })
}

function diamond(x: number, y: number) {
  const r = DIAMOND_RADIUS
  return `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`
}

/** The section's usable width at height `y`, narrower toward a circle's top and bottom */
function rowSpan(frame: Frame, y: number, fit: Fit): [number, number] {
  const toggleClearance = frame.isCircle
    ? TOGGLE_CLEARANCE.circle
    : TOGGLE_CLEARANCE.box
  if (y > frame.height - toggleClearance) return [Infinity, -Infinity]
  if (!frame.isCircle || fit === 'section') {
    return y >= NAME_CLEARANCE
      ? [EDGE_MARGIN, frame.width - EDGE_MARGIN]
      : [Infinity, -Infinity]
  }
  const radius = frame.width / 2
  const half = Math.sqrt(Math.max(0, radius ** 2 - (y - frame.height / 2) ** 2))
  return [radius - half + EDGE_MARGIN, radius + half - EDGE_MARGIN]
}

function middle(box: Box) {
  return (box.top + box.bottom) / 2
}

function union(boxes: Box[]): Box {
  if (boxes.length === 0) return { left: 0, top: 0, right: 0, bottom: 0 }
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  }
}

function round(box: Box): Box {
  return {
    left: Math.round(box.left * 2) / 2,
    top: Math.round(box.top * 2) / 2,
    right: Math.round(box.right * 2) / 2,
    bottom: Math.round(box.bottom * 2) / 2,
  }
}

/** Centers a 1px line on a pixel so it stays sharp */
function crisp(value: number) {
  return Math.round(value) + 0.5
}
