import { createFilm, type Point, releaseDelay } from './film'
import { flightDuration } from './motion'

export type BubbleView = {
  units: number
  width: number
  height: number
  top: number
}

export const maxBubbles = 24
const slowTrailLimit = 16

type Bubble = {
  x: number
  y: number
  vx: number
  vy: number
  updated: number
  born: number
  radius: number
  lift: number
  phase: number
  pooled: boolean
}

export function createTrail() {
  const bubbles: Bubble[] = []
  const spheres = new Float32Array(maxBubbles * 3)
  const film = createFilm((x, y, radius, section, born) => {
    bubbles.push({
      x,
      y,
      radius,
      born,
      updated: born,
      vx: section.vx * 0.5,
      vy: section.lift * 0.6 + section.vy * 0.2,
      lift: section.lift,
      phase: section.phase,
      pooled: true,
    })
  })
  let previous: Point | null = null
  let held: Bubble | null = null
  let distance = 0
  let lastBirth = -Infinity
  let flightStart = -Infinity

  function spawned(now: number) {
    if (now - flightStart >= flightDuration) flightStart = now
    lastBirth = now
  }

  function makeRoom() {
    if (bubbles.length + film.sections < maxBubbles) return true
    const index = bubbles.findIndex((bubble) => bubble !== held)
    if (index < 0) return false
    bubbles.splice(index, 1)
    return true
  }

  function leave() {
    previous = null
    film.release()
    distance = 0
  }

  function tinyBubble(
    x: number,
    y: number,
    vx: number,
    vy: number,
    now: number
  ) {
    bubbles.push({
      x,
      y,
      vx,
      vy,
      born: now,
      updated: now,
      radius: 0.045 + 0.045 * Math.random(),
      lift: 1.1 + 0.45 * Math.random(),
      phase: Math.random() * 2 * Math.PI,
      pooled: false,
    })
  }

  return {
    spheres,
    film,
    leave,
    get flightStart() {
      return flightStart
    },
    sprout(width: number, y: number, now: number) {
      if (bubbles.length + film.sections >= maxBubbles) return
      const x = (Math.random() - 0.5) * width * 0.94
      const vx = (Math.random() - 0.5) * 1.8 - x * 0.25
      tinyBubble(x, y, vx, 1.2 + Math.random(), now)
    },
    burst(x: number, y: number, now: number) {
      leave()
      for (let i = -1; i <= 1; i++) {
        if (!makeRoom()) break
        if (i === -1) spawned(now)
        const vx = i * 1.65 + Math.random() - 0.5
        const vy = (i === 0 ? 4.2 : 2.6) + Math.random()
        tinyBubble(x, y, vx, vy, now)
      }
    },
    blow(x: number, y: number, age: number, now: number, top: number) {
      if (!held) {
        if (!makeRoom()) return
        held = {
          x,
          y,
          born: now,
          updated: now,
          radius: 0,
          vx: 0,
          vy: 0.5,
          lift: 0.95,
          phase: Math.random() * 2 * Math.PI,
          pooled: true,
        }
        bubbles.push(held)
        spawned(now)
      }
      // Hold the bottom of the growing film at the pointer. Buoyancy takes
      // over from this exact position and radius when the pointer lifts.
      held.radius = 0.045 + 0.76 * (1 - Math.exp(-0.46 * age))
      held.x = x
      held.y = Math.min(top - held.radius, y + held.radius * 0.88)
      held.born = held.updated = now
    },
    finishBlowing(cancelled: boolean) {
      if (held && cancelled) bubbles.splice(bubbles.indexOf(held), 1)
      held = null
      leave()
    },
    move(x: number, y: number, now: number) {
      const from = previous
      previous = { x, y, time: now }
      if (!from) return

      const dx = x - from.x
      const dy = y - from.y
      const travel = Math.hypot(dx, dy)
      if (!travel) return
      const dt = Math.max(1 / 120, now - from.time)
      const speed = travel / Math.min(dt, releaseDelay)
      const impulse = Math.min(1, 0.3 / travel, 0.1 / dt)
      // A second pass through the wake can bat loose bubbles out of the way.
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i]
        if (now - b.born < 0.25) continue
        const gap = Math.hypot(x - spheres[3 * i], y - spheres[3 * i + 1])
        const push = impulse * Math.max(0, 1 - gap / (0.3 + b.radius)) ** 2
        b.vx += 6 * push * dx
        b.vy += 4 * push * dy
      }

      distance += travel
      const fast = speed > 6.5 && distance >= 0.18
      const sections = film.sections
      if (
        film.move(
          from,
          previous,
          travel,
          speed,
          fast,
          maxBubbles - bubbles.length
        )
      ) {
        distance = 0
        if (film.sections > sections) spawned(now)
        return
      }

      // Space bubbles by stroke length, not the mouse's polling rate.
      const interval = 0.085 + 0.22 * (bubbles.length / slowTrailLimit) ** 2
      if (
        distance < 0.32 ||
        now - lastBirth < interval ||
        bubbles.length + film.sections >= slowTrailLimit
      )
        return
      spawned(now)
      bubbles.push({
        x,
        y,
        vx: Math.tanh(dx / dt / 6) * 1.75 + (Math.sign(x) - x) * 1.25,
        vy: Math.tanh(dy / dt / 6) * 0.9,
        updated: now,
        born: now,
        radius: 0.055 + 0.05 * Math.random() + 0.04 * (speed / 9),
        lift: 0.8 + 0.42 * Math.random(),
        phase: Math.random() * 2 * Math.PI,
        pooled: false,
      })
      distance = 0
    },
    sample(now: number, reduced: boolean, view: BubbleView) {
      if (reduced) {
        held = null
        flightStart = -Infinity
        bubbles.length = 0
        film.clear()
        leave()
      }
      film.sample(now)
      let count = 0
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i]
        const age = now - b.born
        const drag = Math.exp(-5 * (now - b.updated))
        b.updated = now
        b.x += (b.vx * (1 - drag)) / 5
        b.y += (b.vy * (1 - drag)) / 5
        b.vx *= drag
        b.vy *= drag
        const rise = 1 - Math.exp(-5 * age)
        const y = b.y + b.lift * (age - 0.12 * rise)
        if (y > view.top + b.radius) continue

        bubbles[count] = b
        const sway = 0.16 * rise * Math.sin(b.phase + age * (2.2 + b.lift))
        const offset = count++ * 3
        const limit = view.width / 2 - b.radius
        spheres[offset] = Math.max(-limit, Math.min(limit, b.x + sway))
        spheres[offset + 1] = y
        spheres[offset + 2] = b.pooled
          ? b.radius
          : b.radius * (1 - Math.exp(-18 * age))
      }
      bubbles.length = count
      return count
    },
  }
}
