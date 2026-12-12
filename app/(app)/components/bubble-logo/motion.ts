const gustInterval = 2.8
const riseDuration = 3.75
const stagger = 0.35
export const flightDuration = riseDuration + stagger

// Release the pair a little apart, then let the O replenish each one.
export function sampleBubbleFlight(
  elapsed: number,
  flight: Float32Array,
  top: number
) {
  flight.fill(0)
  if (elapsed >= flightDuration) return false
  for (let i = 0; i < 2; i++) {
    const age = elapsed - i * stagger
    if (age <= 0 || age >= riseDuration) continue
    const emergence = Math.max(0, Math.min(1, (age - 0.55) / 1.5))
    const lift = age - 0.55 * (1 - Math.exp(-age / 0.55))
    flight[i * 3] = 0.48 + 0.52 * emergence * emergence * (3 - 2 * emergence)
    flight[i * 3 + 1] =
      (1 - Math.exp(-lift * 2)) *
      (0.2 * Math.sin(2.6 * age + i * 1.7) + (i ? 0.12 : -0.16))
    // Even on tall screens the pair should clear the canvas before recycling.
    const speed = Math.max(i ? 1.85 : 1.55, (top + 0.5) / (riseDuration - 0.55))
    flight[i * 3 + 2] = lift * speed
  }
  return true
}

// Sample by time so pausing, dragging and resetting don't disturb the motion.
// Return the lift and write the four deformation modes into the GPU buffer.
export function sampleBubble(time: number, seed: number, wave: Float32Array) {
  const current = Math.floor(time / gustInterval)
  let lift = 0.27 * Math.sin(0.91 * time + seed)
  let stretch = 0.12 * Math.sin(1.7 * time + seed)
  let tilt = 0.18 * Math.cos(1.32 * time - seed)
  let rippleX = 0
  let rippleY = 0

  // Nearby gusts overlap. Their timing, direction and strength vary per letter.
  for (let i = current - 2; i <= current + 2; i++) {
    const center = i * gustInterval + 0.58 * Math.sin(2.14 * i + seed)
    const age = (time - center) * (1 + 0.19 * Math.sin(1.65 * i - seed))
    const push = Math.cos(2.48 * i + seed)
    const lean = Math.sin(1.82 * i + seed + 0.7)
    lift += 0.76 * push * Math.exp(-0.85 * age * age)

    // A soft onset, then a damped rebound just after the lift changes direction.
    const t = Math.max(0, age + 0.55)
    const response = 16 * t * t * Math.exp(-3 * t)
    stretch -= 0.78 * push * response * Math.cos(3.5 * age - 0.75)
    tilt += 0.6 * lean * response * Math.sin(2.7 * age - 0.4)
    rippleX += 0.36 * lean * response * Math.cos(4.7 * age)
    rippleY += 0.32 * push * response * Math.sin(5.1 * age - 0.9)
  }

  wave[0] = stretch
  wave[1] = tilt
  wave[2] = rippleX
  wave[3] = rippleY
  return lift
}
