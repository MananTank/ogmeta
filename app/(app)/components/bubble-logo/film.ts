export const maxFilmSamples = 96
export const falloff = 44
export const filmDepth = 1.46
export const releaseDelay = 0.075
const poolTime = 0.56

export type Point = { x: number; y: number; time: number }

type Film = {
  points: (Point & { weight: number })[]
  last: number
  lift: number
  phase: number
  vx: number
  vy: number
}

export function createFilm(
  pool: (x: number, y: number, radius: number, film: Film, born: number) => void
) {
  const films: Film[] = []
  const samples = new Float32Array(maxFilmSamples * 3)
  const bounds = new Float32Array(4)
  let count = 0
  let current: Film | null = null
  let distance = 0

  return {
    samples,
    bounds,
    get count() {
      return count
    },
    get sections() {
      return films.length
    },
    release() {
      current = null
    },
    move(
      from: Point,
      to: Point,
      travel: number,
      speed: number,
      start: boolean,
      capacity: number
    ) {
      if (current && (to.time - current.last >= releaseDelay || speed < 3))
        current = null
      if (!current && !start) return false

      // Interpolate along each pointer segment. Faster strokes spread the
      // film thinner, without leaving holes on low-refresh displays.
      const spacing = Math.max(0.11, Math.min(0.23, speed / 64))
      const dt = Math.min(releaseDelay, to.time - from.time)
      const dx = (to.x - from.x) / travel
      const dy = (to.y - from.y) / travel
      let cursor = current ? Math.max(0, spacing - distance) : 0
      while (cursor <= travel && count < maxFilmSamples) {
        const time = to.time - dt * (1 - cursor / travel)
        // Flicks split sooner. As the pool fills, keep the film connected
        // longer so a continuous swipe doesn't exhaust the droplet budget.
        const split = speed > 14 && capacity - films.length > 12
        if (
          !current ||
          current.points.length >= (split ? 12 : 24) ||
          time - current.points[0].time > 0.38
        ) {
          if (films.length >= capacity) break
          current = {
            points: [],
            last: time,
            lift: 1.15 + 0.42 * Math.random(),
            phase: Math.random() * Math.PI * 2,
            vx: dx,
            vy: dy,
          }
          films.push(current)
        }
        const radius =
          current.points.length === 0
            ? 0.18
            : 0.13 - 0.055 * Math.min(1, speed / 16)
        current.points.push({
          x: from.x + dx * cursor,
          y: from.y + dy * cursor,
          time,
          weight: Math.exp(falloff * radius * radius),
        })
        current.vx = dx
        current.vy = dy
        current.last = time
        count++
        cursor += spacing
      }
      distance = Math.max(0, travel - cursor + spacing)
      return true
    },
    clear() {
      current = null
      count = films.length = 0
    },
    sample(now: number) {
      if (!films.length) return
      let active = 0
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity
      count = 0
      for (const film of films) {
        const start = count
        const born = film.last + releaseDelay + poolTime
        const time = Math.min(now, born)
        const released = Math.max(0, time - film.last - releaseDelay)
        const tension =
          Math.exp(-12 * released * released) * (1 - (released / poolTime) ** 4)
        let mass = 0,
          cx = 0,
          cy = 0
        for (const point of film.points) {
          const age = time - point.time
          const rise = 1 - Math.exp(-6 * age)
          const phase =
            film.phase + 11 * (point.time - film.points[0].time) + 2.5 * age
          const x = point.x + 0.13 * rise * Math.cos(phase)
          const y = point.y + age * film.lift + 0.14 * rise * Math.sin(phase)
          const w = point.weight * (1 - Math.exp(-90 * age))
          cx += x * w
          cy += y * w
          mass += w
          samples[3 * count] = x
          samples[3 * count + 1] = y
          samples[3 * count + 2] = w
          count++
        }
        if (mass) {
          cx /= mass
          cy /= mass
        }
        if (now >= born) {
          // Coincident Gaussian fields add. Match that radius at handoff.
          pool(cx, cy, Math.sqrt(Math.log(mass) / falloff), film, born)
          if (current === film) current = null
          count = start
          continue
        }
        films[active++] = film
        for (let i = start * 3; i < count * 3; i += 3) {
          const x = cx + (samples[i] - cx) * tension
          const y = cy + (samples[i + 1] - cy) * tension
          samples[i] = x
          samples[i + 1] = y
          minX = Math.min(minX, x)
          minY = Math.min(minY, y)
          maxX = Math.max(maxX, x)
          maxY = Math.max(maxY, y)
        }
      }
      films.length = active
      if (!count) return
      bounds[0] = minX - 0.5
      bounds[1] = minY - 0.5
      bounds[2] = maxX + 0.5
      bounds[3] = maxY + 0.5
    },
  }
}
