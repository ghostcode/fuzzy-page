import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public/icons')
mkdirSync(outDir, { recursive: true })

const crcTable = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  crcTable[n] = c >>> 0
}

function crc32(buffer) {
  let crc = 0xffffffff
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function makePng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  const radius = size * 0.22
  const outer = size * 0.34
  const inner = size * 0.15

  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1)
    raw[rowStart] = 0
    for (let x = 0; x < size; x += 1) {
      // Rounded-square mask with a one-pixel anti-aliased edge.
      const dx = Math.max(Math.abs(x + 0.5 - size / 2) - (size / 2 - radius - 1), 0)
      const dy = Math.max(Math.abs(y + 0.5 - size / 2) - (size / 2 - radius - 1), 0)
      const corner = Math.hypot(dx, dy) - radius
      const shapeAlpha = 1 - smoothstep(-1, 1, corner)

      const distance = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2)
      const orbAlpha = 1 - smoothstep(inner, outer, distance)

      const bg = [24, 29, 41]
      const fg = [238, 242, 255]
      const alpha = shapeAlpha
      const pixel = [0, 1, 2].map((i) => fg[i] * orbAlpha + bg[i] * (1 - orbAlpha))

      const offset = rowStart + 1 + x * 4
      pixel.forEach((value, i) => { raw[offset + i] = Math.round(value) })
      raw[offset + 3] = Math.round(alpha * 255)
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

for (const size of [16, 32, 48, 128]) {
  writeFileSync(resolve(outDir, `icon-${size}.png`), makePng(size))
}

console.log('icons generated -> public/icons')
