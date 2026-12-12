import { createFilm, filmDepth, type Point, releaseDelay } from './film'

// Preserve the original logo scale (2.12 scene units per CSS logo height).
export const viewWidth = 2.12 * 2.25 * 1.6
export const viewHeight = 2.12 * 3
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
  const spheres = new Float32Array(maxBubbles * 4)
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
  let distance = 0
  let lastBirth = -Infinity

  function leave() {
    previous = null
    film.release()
    distance = 0
  }

  return {
    spheres,
    film,
    leave,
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
        const gap = Math.hypot(x - spheres[4 * i], y - spheres[4 * i + 1])
        const push = impulse * Math.max(0, 1 - gap / (0.3 + b.radius)) ** 2
        b.vx += 6 * push * dx
        b.vy += 4 * push * dy
      }

      distance += travel
      const fast = speed > 6.5 && distance >= 0.18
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
        lastBirth = now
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
      lastBirth = now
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
    sample(now: number, reduced: boolean) {
      if (reduced) {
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
        if (y > viewHeight / 2 + 0.45) continue

        bubbles[count] = b
        const sway = 0.16 * rise * Math.sin(b.phase + age * (2.2 + b.lift))
        const offset = count++ * 4
        const limit = viewWidth / 2 - b.radius
        spheres[offset] = Math.max(-limit, Math.min(limit, b.x + sway))
        spheres[offset + 1] = y
        // Drift into the letters' depth plane and emerge above the logo.
        spheres[offset + 2] =
          (b.pooled ? filmDepth : 1.32) * Math.exp(-3 * age * age)
        spheres[offset + 3] = b.pooled
          ? b.radius
          : b.radius * (1 - Math.exp(-18 * age))
      }
      bubbles.length = count
      return count
    },
  }
}
