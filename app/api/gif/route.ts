import sharp from 'sharp'
import { loopForever } from '@/lib/gif'

const MAX_GIF_BYTES = 10 * 1024 * 1024
const CACHE_CONTROL = 'public, max-age=86400, s-maxage=86400'

/**
 * Serves the GIF at `url` set to repeat forever (`mode=loop`), or its first frame as a
 * PNG (`mode=still`).
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const imageUrl = params.get('url')
  const mode = params.get('mode')
  if (!imageUrl || !/^https?:\/\//.test(imageUrl)) {
    return new Response('Missing or invalid url', { status: 400 })
  }
  if (mode !== 'loop' && mode !== 'still') {
    return new Response('mode must be loop or still', { status: 400 })
  }

  let response: Response
  try {
    response = await fetch(imageUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OG-Preview/1.0)' },
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    return new Response('Failed to fetch image', { status: 502 })
  }

  if (!response.ok) {
    return new Response('Failed to fetch image', { status: 502 })
  }
  // Serves GIFs only, so this can't be used as a general proxy
  if (!response.headers.get('content-type')?.startsWith('image/gif')) {
    return new Response('Not a GIF', { status: 415 })
  }
  if (Number(response.headers.get('content-length')) > MAX_GIF_BYTES) {
    return new Response('GIF too large', { status: 413 })
  }

  const gif = Buffer.from(await response.arrayBuffer())
  if (gif.length > MAX_GIF_BYTES) {
    return new Response('GIF too large', { status: 413 })
  }

  if (mode === 'loop') {
    return new Response(new Uint8Array(loopForever(gif)), {
      headers: { 'Content-Type': 'image/gif', 'Cache-Control': CACHE_CONTROL },
    })
  }

  try {
    const frame = await sharp(gif).png().toBuffer()
    return new Response(new Uint8Array(frame), {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': CACHE_CONTROL },
    })
  } catch {
    return new Response('Failed to decode GIF', { status: 422 })
  }
}
