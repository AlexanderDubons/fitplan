// Генерирует PNG-иконки PWA (обычные, maskable и apple-touch-icon) без внешних зависимостей.
// Запуск: npm run icons
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')

// ---------- Минимальный PNG-энкодер (RGBA, 8 бит) ----------
const CRC_TABLE = new Int32Array(256)
for (let n = 0; n < 256; n++) {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  CRC_TABLE[n] = c
}
function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([len, body, crc])
}
function encodePng(width, height, rgba) {
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0 // фильтр None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // глубина
  ihdr[9] = 6 // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// ---------- Рендер с суперсемплингом ----------
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const BG_TOP = hex('#15233f')
const BG_BOTTOM = hex('#070d1a')
const BAR = hex('#f1f5f9')
const PLATE = hex('#a3e635')

function inRoundedRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x
  const cy = y < y0 + r ? y0 + r : y > y1 - r ? y1 - r : y
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= r * r
}

// Гантель в нормализованных координатах; scale — масштаб вокруг центра (для maskable safe zone)
function dumbbellColor(x, y, scale) {
  const sx = 0.5 + (x - 0.5) / scale
  const sy = 0.5 + (y - 0.5) / scale
  const outer = [
    [0.2, 0.31],
    [0.69, 0.8],
  ]
  const inner = [
    [0.31, 0.37],
    [0.63, 0.69],
  ]
  for (const [x0, x1] of outer) {
    if (inRoundedRect(sx, sy, x0, 0.3, x1, 0.7, 0.025)) return PLATE
  }
  for (const [x0, x1] of inner) {
    if (inRoundedRect(sx, sy, x0, 0.36, x1, 0.64, 0.025)) return PLATE
  }
  if (inRoundedRect(sx, sy, 0.3, 0.465, 0.7, 0.535, 0.035)) return BAR
  return null
}

function render(size, { maskable }) {
  const scale = maskable ? 0.78 : 0.92
  const SS = 4
  const buf = Buffer.alloc(size * size * 4)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0
      let g = 0
      let b = 0
      let covered = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / size
          const y = (py + (sy + 0.5) / SS) / size
          if (!maskable && !inRoundedRect(x, y, 0, 0, 1, 1, 0.22)) continue
          let c = [
            BG_TOP[0] + (BG_BOTTOM[0] - BG_TOP[0]) * y,
            BG_TOP[1] + (BG_BOTTOM[1] - BG_TOP[1]) * y,
            BG_TOP[2] + (BG_BOTTOM[2] - BG_TOP[2]) * y,
          ]
          const fg = dumbbellColor(x, y, scale)
          if (fg) c = fg
          r += c[0]
          g += c[1]
          b += c[2]
          covered++
        }
      }
      const i = (py * size + px) * 4
      const n = covered || 1
      buf[i] = Math.round(r / n)
      buf[i + 1] = Math.round(g / n)
      buf[i + 2] = Math.round(b / n)
      buf[i + 3] = Math.round((covered / (SS * SS)) * 255)
    }
  }
  return encodePng(size, size, buf)
}

mkdirSync(outDir, { recursive: true })
const targets = [
  ['icon-512.png', 512, false],
  ['icon-maskable-512.png', 512, true],
  ['icon-192.png', 192, false],
  ['apple-touch-icon.png', 180, false],
  ['apple-touch-icon-ipad.png', 167, false],
]
for (const [name, size, maskable] of targets) {
  writeFileSync(join(outDir, name), render(size, { maskable }))
  console.log(`✓ ${name} (${size}×${size}${maskable ? ', maskable' : ''})`)
}
