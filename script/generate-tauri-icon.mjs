import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const ICONS_DIR = path.resolve('src-tauri/icons')
fs.mkdirSync(ICONS_DIR, { recursive: true })

function clamp(v, min = 0, max = 1) {
  return v < min ? min : v > max ? max : v
}

function sdRoundedBox(px, py, cx, cy, bx, by, r) {
  const dx = Math.abs(px - cx) - bx + r
  const dy = Math.abs(py - cy) - by + r
  const ox = Math.max(dx, 0)
  const oy = Math.max(dy, 0)
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r
}

function shieldDistance(x, y, size) {
  const scale = size / 1024
  const cx = 512 * scale
  const cy = 512 * scale
  const nx = (x - cx) / (310 * scale)
  const ny = (y - cy) / (330 * scale)
  if (ny < -0.92 || ny > 0.96) return 1
  const halfWidth = ny < 0.08 ? 0.86 : 0.86 * (1 - ((ny - 0.08) / 0.88) ** 1.35)
  const dx = Math.abs(nx) - halfWidth
  const dyTop = -0.92 - ny
  const dyBot = ny - 0.96
  return Math.max(dx, dyTop, dyBot)
}

function renderRgbaPixels(size) {
  const pixels = Buffer.alloc(size * size * 4)
  const scale = size / 1024
  const center = size / 2

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const boxDist = sdRoundedBox(x, y, center, center, 470 * scale, 470 * scale, 210 * scale)
      if (boxDist > 1.2) {
        pixels[idx] = 0
        pixels[idx + 1] = 0
        pixels[idx + 2] = 0
        pixels[idx + 3] = 0
        continue
      }

      const alpha = Math.round(clamp(1 - boxDist / 1.2) * 255)
      const bgMix = y / size
      let r = Math.round(24 - bgMix * 10)
      let g = Math.round(24 - bgMix * 8)
      let b = Math.round(28 - bgMix * 6)

      if (boxDist > -20 * scale) {
        r = 39
        g = 52
        b = 48
      }

      const outerS = shieldDistance(x, y, size)
      const innerS = shieldDistance((x - center) * 1.45 + center, (y - center) * 1.45 + center, size)

      if (outerS <= 0 && innerS >= 0) {
        const t = clamp((y - 200 * scale) / (620 * scale))
        r = Math.round(52 * (1 - t) + 5 * t)
        g = Math.round(211 * (1 - t) + 150 * t)
        b = Math.round(153 * (1 - t) + 105 * t)
      } else if (innerS < 0) {
        const distCircle = Math.hypot(x - center, y - 475 * scale)
        const inStem = Math.abs(x - center) <= 22 * scale && y >= 475 * scale && y <= 575 * scale
        if (distCircle <= 44 * scale || inStem) {
          r = 52
          g = 211
          b = 153
        }
      }

      pixels[idx] = r
      pixels[idx + 1] = g
      pixels[idx + 2] = b
      pixels[idx + 3] = alpha
    }
  }
  return pixels
}

function crc32(buf) {
  let c = -1
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ -1) >>> 0
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const t = Buffer.from(type)
  const crcBuf = Buffer.concat([t, data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(crcBuf), 0)
  return Buffer.concat([len, t, data, crc])
}

function encodePng(size) {
  const rgba = renderRgbaPixels(size)
  const raw = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const srcOff = y * size * 4
    const dstOff = y * (size * 4 + 1)
    raw[dstOff] = 0
    rgba.copy(raw, dstOff + 1, srcOff, srcOff + size * 4)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function encodeBmpFrameForIco(size) {
  const rgba = renderRgbaPixels(size)
  const andRowBytes = Math.ceil(size / 32) * 4
  const andMaskSize = andRowBytes * size
  const xorSize = size * size * 4
  const header = Buffer.alloc(40)
  header.writeUInt32LE(40, 0) // biSize
  header.writeInt32LE(size, 4) // biWidth
  header.writeInt32LE(size * 2, 8) // biHeight (XOR + AND)
  header.writeUInt16LE(1, 12) // biPlanes
  header.writeUInt16LE(32, 14) // biBitCount
  header.writeUInt32LE(0, 16) // BI_RGB
  header.writeUInt32LE(xorSize + andMaskSize, 20)

  const xorData = Buffer.alloc(xorSize)
  for (let y = 0; y < size; y++) {
    const srcY = size - 1 - y // Bottom-up DIB
    for (let x = 0; x < size; x++) {
      const sIdx = (srcY * size + x) * 4
      const dIdx = (y * size + x) * 4
      xorData[dIdx] = rgba[sIdx + 2] // B
      xorData[dIdx + 1] = rgba[sIdx + 1] // G
      xorData[dIdx + 2] = rgba[sIdx] // R
      xorData[dIdx + 3] = rgba[sIdx + 3] // A
    }
  }
  const andMask = Buffer.alloc(andMaskSize, 0)
  return Buffer.concat([header, xorData, andMask])
}

function buildMultiResIco() {
  const dibSizes = [16, 24, 32, 48, 64]
  const frames = [
    ...dibSizes.map((s) => ({ size: s, data: encodeBmpFrameForIco(s) })),
    { size: 256, data: encodePng(256) },
  ]
  const count = frames.length
  const icoHeader = Buffer.alloc(6)
  icoHeader.writeUInt16LE(0, 0)
  icoHeader.writeUInt16LE(1, 2)
  icoHeader.writeUInt16LE(count, 4)

  const entries = []
  let offset = 6 + count * 16
  for (const frame of frames) {
    const entry = Buffer.alloc(16)
    entry[0] = frame.size >= 256 ? 0 : frame.size
    entry[1] = frame.size >= 256 ? 0 : frame.size
    entry[2] = 0
    entry[3] = 0
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(frame.data.length, 8)
    entry.writeUInt32LE(offset, 12)
    entries.push(entry)
    offset += frame.data.length
  }
  return Buffer.concat([icoHeader, ...entries, ...frames.map((f) => f.data)])
}

function buildIcns() {
  const specs = [
    { type: 'icp4', size: 16 },
    { type: 'icp5', size: 32 },
    { type: 'icp6', size: 64 },
    { type: 'ic07', size: 128 },
    { type: 'ic08', size: 256 },
    { type: 'ic09', size: 512 },
  ]
  const chunks = specs.map(({ type, size }) => {
    const data = encodePng(size)
    const hdr = Buffer.alloc(8)
    hdr.write(type, 0, 4, 'ascii')
    hdr.writeUInt32BE(8 + data.length, 4)
    return Buffer.concat([hdr, data])
  })
  const totalLen = 8 + chunks.reduce((acc, c) => acc + c.length, 0)
  const fileHdr = Buffer.alloc(8)
  fileHdr.write('icns', 0, 4, 'ascii')
  fileHdr.writeUInt32BE(totalLen, 4)
  return Buffer.concat([fileHdr, ...chunks])
}

if (!process.argv.includes('--sync-config')) {
  fs.writeFileSync(path.join(ICONS_DIR, '32x32.png'), encodePng(32))
  fs.writeFileSync(path.join(ICONS_DIR, '128x128.png'), encodePng(128))
  fs.writeFileSync(path.join(ICONS_DIR, '128x128@2x.png'), encodePng(256))
  fs.writeFileSync(path.join(ICONS_DIR, 'icon.png'), encodePng(512))
  fs.writeFileSync(path.join(ICONS_DIR, 'icon.ico'), buildMultiResIco())
  fs.writeFileSync(path.join(ICONS_DIR, 'icon.icns'), buildIcns())
  console.log('Generated all Tauri icons (32x32.png, 128x128.png, 128x128@2x.png, icon.png, icon.ico, icon.icns)')
}

const confPath = path.resolve('src-tauri/tauri.conf.json')
const cfg = JSON.parse(fs.readFileSync(confPath, 'utf8'))
cfg.bundle.icon = [
  'icons/32x32.png',
  'icons/128x128.png',
  'icons/128x128@2x.png',
  'icons/icon.icns',
  'icons/icon.ico',
]
fs.writeFileSync(confPath, JSON.stringify(cfg, null, 2) + '\n')
console.log('Synced src-tauri/tauri.conf.json bundle.icon')
