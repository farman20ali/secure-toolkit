export interface RgbColor {
  r: number
  g: number
  b: number
}

export interface HslColor {
  h: number
  s: number
  l: number
}

export interface CmykColor {
  c: number
  m: number
  y: number
  k: number
}

export function parseColorString(raw: string): RgbColor | null {
  const s = raw.trim()
  const hexMatch = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hexMatch) {
    let hex = hexMatch[1]!
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('')
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
    }
  }

  const rgbMatch = s.match(/^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i)
  if (rgbMatch) {
    const r = Math.min(255, Number(rgbMatch[1]))
    const g = Math.min(255, Number(rgbMatch[2]))
    const b = Math.min(255, Number(rgbMatch[3]))
    return { r, g, b }
  }

  const hslMatch = s.match(/^hsl\(\s*(\d{1,3})\s*,\s*(\d{1,3})%?\s*,\s*(\d{1,3})%?\s*\)$/i)
  if (hslMatch) {
    return hslToRgb({
      h: Number(hslMatch[1]) % 360,
      s: Math.min(100, Number(hslMatch[2])),
      l: Math.min(100, Number(hslMatch[3])),
    })
  }
  return null
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0)
        break
      case gn:
        h = (bn - rn) / d + 2
        break
      case bn:
        h = (rn - gn) / d + 4
        break
    }
    h /= 6
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

export function hslToRgb({ h, s, l }: HslColor): RgbColor {
  const sn = s / 100
  const ln = l / 100
  const c = (1 - Math.abs(2 * ln - 1)) * sn
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = ln - c / 2
  let r = 0, g = 0, b = 0
  if (h < 60) [r, g, b] = [c, x, 0]
  else if (h < 120) [r, g, b] = [x, c, 0]
  else if (h < 180) [r, g, b] = [0, c, x]
  else if (h < 240) [r, g, b] = [0, x, c]
  else if (h < 300) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  }
}

export function rgbToCmyk({ r, g, b }: RgbColor): CmykColor {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const k = 1 - Math.max(rn, gn, bn)
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 }
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  }
}

export function relativeLuminance({ r, g, b }: RgbColor): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function wcagContrastRatio(fg: RgbColor, bg: RgbColor): {
  ratio: number
  aaNormal: boolean
  aaaNormal: boolean
  aaLarge: boolean
  aaaLarge: boolean
} {
  const l1 = relativeLuminance(fg)
  const l2 = relativeLuminance(bg)
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
  return {
    ratio,
    aaNormal: ratio >= 4.5,
    aaaNormal: ratio >= 7,
    aaLarge: ratio >= 3,
    aaaLarge: ratio >= 4.5,
  }
}

export function generateColorShades(rgb: RgbColor): { label: string; hex: string }[] {
  const hsl = rgbToHsl(rgb)
  const steps = [95, 85, 72, 58, 45, 35, 25, 16, 9]
  const labels = ['50', '100', '200', '300', '400', '500', '600', '700', '800']
  return steps.map((l, idx) => ({
    label: labels[idx]!,
    hex: rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l })),
  }))
}

export interface ExtractedSwatch {
  hex: string
  rgb: RgbColor
  percent: number
}

/**
 * Pure client-side Canvas RGBA pixel quantizer to extract distinct dominant/accent colors
 * from an image without any external API requests.
 */
export function extractDominantColorsFromPixels(
  rgba: Uint8ClampedArray,
  maxColors = 8,
): ExtractedSwatch[] {
  const buckets = new Map<string, { rSum: number; gSum: number; bSum: number; count: number }>()
  let totalPixels = 0

  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const a = rgba[i + 3]!
    if (a < 128) continue
    const r = rgba[i]!
    const g = rgba[i + 1]!
    const b = rgba[i + 2]!
    // Finer 32-level per-channel quantization preserves true hues accurately
    const key = `${r >> 3},${g >> 3},${b >> 3}`
    totalPixels++
    const entry = buckets.get(key)
    if (entry) {
      entry.rSum += r
      entry.gSum += g
      entry.bSum += b
      entry.count++
    } else {
      buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 })
    }
  }

  if (totalPixels === 0) return []

  const scored = Array.from(buckets.values())
    .map((b) => {
      const avgR = b.rSum / b.count
      const avgG = b.gSum / b.count
      const avgB = b.bSum / b.count
      const maxC = Math.max(avgR, avgG, avgB)
      const minC = Math.min(avgR, avgG, avgB)
      const satBoost = maxC > 0 ? (maxC - minC) / 255 : 0
      return { ...b, score: b.count * (1 + satBoost * 0.4) }
    })
    .sort((a, b) => b.score - a.score)

  const chosen: { rgb: RgbColor; count: number }[] = []

  for (const b of scored) {
    const avg: RgbColor = {
      r: Math.round(b.rSum / b.count),
      g: Math.round(b.gSum / b.count),
      b: Math.round(b.bSum / b.count),
    }
    const tooClose = chosen.some(
      (c) => Math.hypot(c.rgb.r - avg.r, c.rgb.g - avg.g, c.rgb.b - avg.b) < 28,
    )
    if (!tooClose) {
      chosen.push({ rgb: avg, count: b.count })
      if (chosen.length >= maxColors) break
    }
  }

  return chosen.map((c) => ({
    hex: rgbToHex(c.rgb),
    rgb: c.rgb,
    percent: Number(((c.count / totalPixels) * 100).toFixed(1)),
  }))
}

export interface ColorHarmonyGroup {
  name: string
  description: string
  colors: string[]
}

export function generateColorCombinations(rgb: RgbColor): ColorHarmonyGroup[] {
  const hsl = rgbToHsl(rgb)
  const shiftHue = (delta: number, lDelta = 0, sDelta = 0) =>
    rgbToHex(
      hslToRgb({
        h: ((hsl.h + delta) % 360 + 360) % 360,
        s: Math.max(0, Math.min(100, hsl.s + sDelta)),
        l: Math.max(5, Math.min(95, hsl.l + lDelta)),
      }),
    )

  const baseHex = rgbToHex(rgb)
  return [
    {
      name: 'Complementary',
      description: 'Maximum contrast opposite hues (180° apart) for CTAs and focal highlights.',
      colors: [baseHex, shiftHue(180)],
    },
    {
      name: 'Analogous',
      description: 'Adjacent harmonious hues (-30°, 0°, +30°) for cohesive surfaces and gradients.',
      colors: [shiftHue(-30), baseHex, shiftHue(30)],
    },
    {
      name: 'Triadic',
      description: 'Three evenly spaced hues (120° apart) balancing vibrant visual variety.',
      colors: [baseHex, shiftHue(120), shiftHue(240)],
    },
    {
      name: 'Split-Complementary',
      description: 'Base hue paired with the two colors flanking its complement (+150°, +210°).',
      colors: [baseHex, shiftHue(150), shiftHue(210)],
    },
    {
      name: 'Tetradic (Square)',
      description: 'Four balanced hues spaced 90° apart for multi-series dashboards and charts.',
      colors: [baseHex, shiftHue(90), shiftHue(180), shiftHue(270)],
    },
    {
      name: 'Monochromatic',
      description: 'Lightness & tint variations of the exact same hue for cards and borders.',
      colors: [shiftHue(0, -22), baseHex, shiftHue(0, 22)],
    },
  ]
}
