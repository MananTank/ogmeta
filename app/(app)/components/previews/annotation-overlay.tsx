'use client'

import * as React from 'react'

type Box = { left: number; top: number; right: number; bottom: number }

type Part = {
  tag: string
  isMedia: boolean
  /** The element's own box */
  block: Box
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
  anchor: { x: number; y: number } | null
  /** Where the leader runs vertically out to its badge */
  column: number | null
  leader: string | null
  badge: { x: number; y: number; align: BadgeAlign }
}

/** Which of the badge's edges, or its center, sits at its x */
type BadgeAlign = 'start' | 'center' | 'end'

type Direction = 'up' | 'down'

/** From the card's edge to the rows of badges above and below it, tightest last */
const ROW_GAPS = [72, 52, 32, 20]
/** How far in from a badge's end its leader meets it, when the badge is slid aside */
const LEADER_INSET = 16
/** On sections that aren't circles, badges stay below the platform name */
const NAME_CLEARANCE = 56
/** Badges stay above the section's annotations toggle */
const TOGGLE_CLEARANCE = 64
const BADGE_HEIGHT = 22
const BADGE_SPACING = 6
/** Between badges side by side in a row */
const BADGE_GAP_X = 16
const BADGE_PADDING_X = 8
/** Badges stay this far inside the section's edge, or its circle */
const EDGE_MARGIN = 12
/** From the last letter of a text to the center of its leader's diamond */
const TEXT_ANCHOR_GAP = 9
/** From the edge of an image to the center of its leader's diamond */
const MEDIA_ANCHOR_INSET = 12
/** From the diamond marking a part to each of its points */
const DIAMOND_RADIUS = 3.5
/** Between leaders that run side by side, wide enough for their badges to step past each other */
const LEADER_SPACING = 40
/** From a leader to any badge it passes */
const LEADER_CLEARANCE = 16

/** Annotates each `[data-tag]` part inside `content` with the tag it came from */
export function AnnotationOverlay(props: {
  section: HTMLElement
  content: HTMLElement
}) {
  const [frame, setFrame] = React.useState<Frame | null>(null)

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
      attributeFilter: ['data-tag', 'src'],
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

  if (!frame || frame.parts.length === 0) return null

  const placed = layout(frame)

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
          <g key={i}>
            {item.leader && (
              <path
                d={item.leader}
                className="stroke-foreground/15 fill-none"
              />
            )}
            {item.anchor && (
              <path
                d={diamond(item.anchor.x, item.anchor.y)}
                className="stroke-foreground fill-none"
              />
            )}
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
        />
      ))}
    </div>
  )
}

const ALIGN_SHIFT: Record<BadgeAlign, string> = {
  start: '0',
  center: '-50%',
  end: '-100%',
}

function Callout(props: {
  tag: string
  x: number
  y: number
  align: BadgeAlign
}) {
  return (
    <span
      className="bg-background text-muted-foreground absolute top-0 left-0 rounded-[7px] px-2 text-xs leading-[22px] font-medium whitespace-nowrap shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05)] [corner-shape:squircle] supports-[corner-shape:squircle]:rounded-[11px]"
      style={{
        height: BADGE_HEIGHT,
        transform: `translate(${props.x}px, ${props.y}px) translate(${ALIGN_SHIFT[props.align]}, -50%)`,
      }}
    >
      {props.tag}
    </span>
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
          isMedia,
          block,
          ink,
          labelWidth:
            (context ? context.measureText(tag).width : tag.length * 7) +
            BADGE_PADDING_X * 2,
        },
      ]
    })
    .map((part) => ({
      ...part,
      block: round(part.block),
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

type Anchored = { part: Part; anchor: { x: number; y: number } }
type Routed = Anchored & { column: number }

function layout(frame: Frame): Placed[] {
  const rows: Record<Direction, Anchored[]> = { up: [], down: [] }
  for (const part of frame.parts) {
    const [up, down] = (['up', 'down'] as const).map((direction) => {
      const anchor = anchorOf(part, direction)
      return {
        direction,
        anchor,
        cost: crossingCost(frame, part, anchor, direction),
      }
    })
    const best =
      up.cost === down.cost
        ? preferredDirection(frame, part) === 'up'
          ? up
          : down
        : up.cost < down.cost
          ? up
          : down
    rows[best.direction].push({ part, anchor: best.anchor })
  }

  const routed = {
    up: route(frame, rows.up, 'up'),
    down: route(frame, rows.down, 'down'),
  }
  for (const gap of ROW_GAPS) {
    const up = placeRow(frame, routed.up, 'up', gap)
    const down = placeRow(frame, routed.down, 'down', gap)
    if (up && down) return [...up, ...down]
  }
  return frame.parts.map(placeInside)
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
 * Badges above or below the card, each on a vertical leader. Where badges would
 * overlap, one slides sideways so its leader meets it near an end, or steps out
 * to a second tier. Null when no arrangement fits.
 */
function placeRow(
  frame: Frame,
  items: Routed[],
  direction: Direction,
  gap: number
): Placed[] | null {
  const sign = direction === 'up' ? -1 : 1
  const nearEdge = crisp(
    direction === 'up' ? frame.subject.top - gap : frame.subject.bottom + gap
  )
  const ordered = items
    .toSorted((a, b) => a.column - b.column)
    .map((item) => ({
      part: item.part,
      anchor: { x: crisp(item.anchor.x), y: crisp(item.anchor.y) },
      column: crisp(item.column),
    }))

  const choices = SLOTS.length * TIERS
  let best: Placed[] | null = null
  let bestCost = Infinity
  // Every slot and tier for every badge; centered on the first tier costs nothing
  for (
    let combination = 0;
    combination < choices ** ordered.length;
    combination++
  ) {
    const picks = ordered.map(
      (_, i) => Math.floor(combination / choices ** i) % choices
    )
    const cost = picks.reduce(
      (sum, pick) =>
        sum +
        SLOTS[pick % SLOTS.length].cost +
        2 * Math.floor(pick / SLOTS.length),
      0
    )
    if (cost >= bestCost) continue

    const placed = ordered.map((item, i): Placed => {
      const slot = SLOTS[picks[i] % SLOTS.length]
      const tier = Math.floor(picks[i] / SLOTS.length)
      const edge = nearEdge + sign * tier * TIER_STEP
      const { anchor, column } = item
      // From the diamond's tip, so the line doesn't run through its hollow middle
      const leader =
        column === anchor.x
          ? `M${anchor.x} ${anchor.y + sign * DIAMOND_RADIUS}V${edge}`
          : `M${anchor.x + DIAMOND_RADIUS} ${anchor.y}H${column}V${edge}`
      return {
        part: item.part,
        anchor,
        column,
        leader,
        badge: {
          x: column + slot.shift,
          y: edge + (sign * BADGE_HEIGHT) / 2,
          align: slot.align,
        },
      }
    })
    if (isClear(frame, placed)) {
      best = placed
      bestCost = cost
    }
  }
  return best
}

/** Where a badge sits on its leader: centered, or slid so the leader meets it near one end */
const SLOTS: { align: BadgeAlign; shift: number; cost: number }[] = [
  { align: 'center', shift: 0, cost: 0 },
  { align: 'end', shift: LEADER_INSET, cost: 1 },
  { align: 'start', shift: -LEADER_INSET, cost: 1 },
]
const TIERS = 2
const TIER_STEP = BADGE_HEIGHT + 22

/** Every badge fits, none overlap, and no leader runs through another's badge */
function isClear(frame: Frame, placed: Placed[]) {
  if (!placed.every((item) => badgeFits(frame, item))) return false
  const boxes = placed.map(badgeBox)
  for (const [i, a] of boxes.entries()) {
    for (const b of boxes.slice(i + 1)) {
      const overlaps =
        a.left < b.right + BADGE_GAP_X &&
        b.left < a.right + BADGE_GAP_X &&
        a.top < b.bottom + BADGE_SPACING &&
        b.top < a.bottom + BADGE_SPACING
      if (overlaps) return false
    }
  }
  for (const [i, item] of placed.entries()) {
    if (!item.anchor || item.column === null) continue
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

/** Where there's no room round the card: the badge sits on its part */
function placeInside(part: Part): Placed {
  return {
    part,
    anchor: null,
    column: null,
    leader: null,
    badge: part.isMedia
      ? {
          x: part.ink.left + 8,
          y: part.ink.top + 8 + BADGE_HEIGHT / 2,
          align: 'start',
        }
      : { x: part.block.right - 2, y: middle(part.ink), align: 'end' },
  }
}

function badgeFits(frame: Frame, item: Placed) {
  const box = badgeBox(item)
  return [box.top, box.bottom].every((rowY) => {
    const [min, max] = rowSpan(frame, rowY)
    return box.left >= min && box.right <= max
  })
}

function diamond(x: number, y: number) {
  const r = DIAMOND_RADIUS
  return `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`
}

/** The section's usable width at height `y`, narrower toward a circle's top and bottom */
function rowSpan(frame: Frame, y: number): [number, number] {
  if (y > frame.height - TOGGLE_CLEARANCE) return [Infinity, -Infinity]
  if (!frame.isCircle) {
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
