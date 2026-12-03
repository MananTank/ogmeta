const NETSCAPE = Buffer.from('NETSCAPE2.0')
/** The Netscape application extension, set to repeat forever */
const LOOP_FOREVER = Buffer.from([
  0x21,
  0xff,
  0x0b,
  ...NETSCAPE,
  0x03,
  0x01,
  0x00,
  0x00,
  0x00,
])

/**
 * The GIF set to repeat forever. Browsers play a GIF only as many times as its Netscape
 * extension says, and once when it has none.
 */
export function loopForever(gif: Buffer): Buffer {
  if (gif.length < 13 || gif.toString('ascii', 0, 3) !== 'GIF') return gif

  const name = gif.indexOf(NETSCAPE)
  // Extension introducer, application label, block size, name, then a 3-byte sub-block
  // of id 1 holding the little-endian repeat count
  if (
    name >= 3 &&
    gif[name - 3] === 0x21 &&
    gif[name - 2] === 0xff &&
    gif[name - 1] === 0x0b &&
    gif[name + NETSCAPE.length] === 0x03 &&
    gif[name + NETSCAPE.length + 1] === 0x01
  ) {
    const patched = Buffer.from(gif)
    patched.writeUInt16LE(0, name + NETSCAPE.length + 2)
    return patched
  }

  // The extension goes right after the logical screen descriptor and global color table
  const flags = gif[10]
  const colorTableSize = flags & 0x80 ? 3 * 2 ** ((flags & 0x07) + 1) : 0
  const insertAt = 13 + colorTableSize
  return Buffer.concat([
    gif.subarray(0, insertAt),
    LOOP_FOREVER,
    gif.subarray(insertAt),
  ])
}
