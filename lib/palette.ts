'use server'

import { unstable_cache } from 'next/cache'
import sharp from 'sharp'
import type { ImagePalette } from '@/lib/palette-types'

const SAMPLE_SIZE = 48
const HUE_BINS = 24
/** Channel spread, 0 to 255, below which a pixel counts as gray */
const MIN_CHROMA = 40
/** Picked hues are at least this many bins (15 degrees each) apart */
const MIN_HUE_GAP = 3
const MAX_COLORS = 4
/** A hue needs this share of the dominant hue's weight to be picked */
const MIN_WEIGHT_SHARE = 0.08
/** Below this share of colorful pixels, the image counts as monochrome */
const MIN_COLOR_SHARE = 0.04
const GRAY_BINS = 8
/** Picked grays are at least this many bins (32 levels each) apart */
const MIN_GRAY_GAP = 2
const MAX_GRAYS = 3
const MAX_IMAGE_BYTES = 10 * 1024 * 1024

/**
 * Up to four of the image's most prominent vivid colors at full brightness, or for a
 * monochrome image its most common grays. Null when the image can't be read.
 */
export const fetchImagePalette = unstable_cache(
  async (imageUrl: string) => fetchImagePalette_Uncached(imageUrl),
  ['image-palette-v3'],
  { revalidate: 60 * 60 * 24 }
)

async function fetchImagePalette_Uncached(
  imageUrl: string
): Promise<ImagePalette | null> {
  try {
    const response = await fetch(imageUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OG-Preview/1.0)' },
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) return null
    if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES) {
      return null
    }

    const { data, info } = await sharp(await response.arrayBuffer())
      .resize(SAMPLE_SIZE, SAMPLE_SIZE, { fit: 'inside' })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })

    return paletteFromPixels(data, info.channels)
  } catch {
    return null
  }
}

function paletteFromPixels(
  pixels: Buffer,
  channels: number
): ImagePalette | null {
  // Pixels grouped by hue, weighted by how vivid they are
  const bins = Array.from({ length: HUE_BINS }, () => ({
    weight: 0,
    r: 0,
    g: 0,
    b: 0,
  }))

  let colorful = 0
  for (let i = 0; i < pixels.length; i += channels) {
    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]
    const max = Math.max(r, g, b)
    const chroma = max - Math.min(r, g, b)
    if (chroma < MIN_CHROMA) continue
    colorful++

    const hue =
      max === r
        ? ((g - b) / chroma + 6) % 6
        : max === g
          ? (b - r) / chroma + 2
          : (r - g) / chroma + 4
    const bin = bins[Math.floor((hue / 6) * HUE_BINS) % HUE_BINS]
    bin.weight += chroma
    bin.r += r * chroma
    bin.g += g * chroma
    bin.b += b * chroma
  }

  if (colorful < (pixels.length / channels) * MIN_COLOR_SHARE) {
    return grayPalette(pixels, channels)
  }

  // The heaviest hues, each far enough from the ones already picked
  const byWeight = bins
    .map((bin, index) => ({ bin, index }))
    .filter((entry) => entry.bin.weight > 0)
    .toSorted((a, b) => b.bin.weight - a.bin.weight)
  const minWeight = byWeight[0].bin.weight * MIN_WEIGHT_SHARE
  const picked: typeof byWeight = []
  for (const entry of byWeight) {
    if (picked.length === MAX_COLORS || entry.bin.weight < minWeight) break
    const isDistinct = picked.every(
      (other) => hueGap(entry.index, other.index) >= MIN_HUE_GAP
    )
    if (isDistinct) picked.push(entry)
  }

  // Around the hue wheel from the dominant hue, so each color blends into a neighbor
  const dominant = picked[0].index
  const colors = picked
    .toSorted(
      (a, b) =>
        ((a.index - dominant + HUE_BINS) % HUE_BINS) -
        ((b.index - dominant + HUE_BINS) % HUE_BINS)
    )
    .map((entry) => binColor(entry.bin))
  // A single-hue image: pair its color with a lighter tint of itself
  if (colors.length === 1) colors.push(tint(colors[0]))
  return colors.map(toHex)
}

/** The most common grays, dark to light, as they are: brightening them would wash out black */
function grayPalette(pixels: Buffer, channels: number): ImagePalette {
  const bins = Array.from({ length: GRAY_BINS }, () => ({ count: 0, sum: 0 }))
  for (let i = 0; i < pixels.length; i += channels) {
    const lightness =
      0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
    const bin =
      bins[Math.min(Math.floor((lightness / 256) * GRAY_BINS), GRAY_BINS - 1)]
    bin.count++
    bin.sum += lightness
  }

  const byCount = bins
    .map((bin, index) => ({ bin, index }))
    .filter((entry) => entry.bin.count > 0)
    .toSorted((a, b) => b.bin.count - a.bin.count)
  const minCount = byCount[0].bin.count * MIN_WEIGHT_SHARE
  const picked: typeof byCount = []
  for (const entry of byCount) {
    if (picked.length === MAX_GRAYS || entry.bin.count < minCount) break
    const isDistinct = picked.every(
      (other) => Math.abs(entry.index - other.index) >= MIN_GRAY_GAP
    )
    if (isDistinct) picked.push(entry)
  }

  const grays = picked
    .map((entry) => entry.bin.sum / entry.bin.count)
    .toSorted((a, b) => a - b)
  // A flat image: pair its gray with one that contrasts with it
  if (grays.length === 1) {
    const [gray] = grays
    grays.push(gray > 128 ? gray * 0.35 : gray + (255 - gray) * 0.6)
    grays.sort((a, b) => a - b)
  }
  return grays.map((gray) => toHex([gray, gray, gray]))
}

function hueGap(a: number, b: number) {
  const gap = Math.abs(a - b)
  return Math.min(gap, HUE_BINS - gap)
}

type RGB = [number, number, number]

/** The bin's average color, brightened so its strongest channel is full */
function binColor(bin: { weight: number; r: number; g: number; b: number }) {
  const rgb: RGB = [bin.r / bin.weight, bin.g / bin.weight, bin.b / bin.weight]
  const scale = 255 / Math.max(...rgb)
  return rgb.map((channel) => channel * scale) as RGB
}

function tint(rgb: RGB): RGB {
  return rgb.map((channel) => channel + (255 - channel) * 0.5) as RGB
}

function toHex(rgb: RGB) {
  return `#${rgb
    .map((channel) => Math.round(channel).toString(16).padStart(2, '0'))
    .join('')}`
}
