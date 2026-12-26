import { useEffect, useMemo, useRef, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  extractDominantColorsFromPixels,
  generateColorCombinations,
  generateColorShades,
  parseColorString,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
  wcagContrastRatio,
  type ExtractedSwatch,
  type RgbColor,
} from './color-converter.logic'

const QUICK_PALETTE = [
  '#10B981', '#059669', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#EF4444',
  '#F59E0B', '#EAB308', '#84CC16', '#14B8A6', '#FFFFFF', '#94A3B8', '#1E293B', '#09090B',
]

interface HoverPixelInfo {
  x: number
  y: number
  canvasPctX: number
  canvasPctY: number
  hex: string
  rgb: RgbColor
  patch: string[] // 9x9 zoomed pixel hex values around cursor
}

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> }

const COLOR_TABS = ['image-picker', 'combinations', 'converter-wcag'] as const

export default function ColorConverterTool() {
  const [tab, setTab] = useTabParam(COLOR_TABS, 'image-picker')
  const [colorInput, setColorInput] = useState('#10B981')
  const [bgInput, setBgInput] = useState('#09090B')
  const [accentInput, setAccentInput] = useState('#38BDF8')

  // Interactive image color picker state
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [imageSwatches, setImageSwatches] = useState<ExtractedSwatch[]>([])
  const [hoverPixel, setHoverPixel] = useState<HoverPixelInfo | null>(null)
  const [eyedropperArmed, setEyedropperArmed] = useState(true)
  const [pickedPixels, setPickedPixels] = useState<string[]>(['#10B981'])
  const [imageError, setImageError] = useState<string | null>(null)

  const supportsEyeDropper =
    typeof window !== 'undefined' && 'EyeDropper' in (window as unknown as Record<string, unknown>)

  const fgRgb = useMemo(() => parseColorString(colorInput) ?? { r: 16, g: 185, b: 129 }, [colorInput])
  const bgRgb = useMemo(() => parseColorString(bgInput) ?? { r: 9, g: 9, b: 11 }, [bgInput])
  const accentRgb = useMemo(() => parseColorString(accentInput) ?? { r: 56, g: 189, b: 248 }, [accentInput])

  const hex = useMemo(() => rgbToHex(fgRgb), [fgRgb])
  const hsl = useMemo(() => rgbToHsl(fgRgb), [fgRgb])
  const cmyk = useMemo(() => rgbToCmyk(fgRgb), [fgRgb])
  const contrast = useMemo(() => wcagContrastRatio(fgRgb, bgRgb), [fgRgb, bgRgb])
  const accentContrast = useMemo(() => wcagContrastRatio(accentRgb, bgRgb), [accentRgb, bgRgb])
  const fgVsAccentContrast = useMemo(() => wcagContrastRatio(fgRgb, accentRgb), [fgRgb, accentRgb])
  const shades = useMemo(() => generateColorShades(fgRgb), [fgRgb])
  const harmonies = useMemo(() => generateColorCombinations(fgRgb), [fgRgb])

  const resetColors = () => {
    setColorInput('#10B981')
    setBgInput('#09090B')
    setAccentInput('#38BDF8')
  }

  const formats = [
    { label: 'HEX', value: hex },
    { label: 'RGB', value: `rgb(${fgRgb.r}, ${fgRgb.g}, ${fgRgb.b})` },
    { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
    { label: 'CMYK', value: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)` },
  ]

  useEffect(() => {
    if (!imagePreview || !canvasRef.current) return
    const img = new Image()
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const maxDim = 900
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1))
      const w = Math.max(1, Math.round(img.width * scale))
      const h = Math.max(1, Math.round(img.height * scale))
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) {
        setImageError('2D canvas context unavailable.')
        return
      }
      ctx.drawImage(img, 0, 0, w, h)
      const pixels = ctx.getImageData(0, 0, w, h).data
      setImageSwatches(extractDominantColorsFromPixels(pixels, 8))
      setHoverPixel(null)
    }
    img.onerror = () => setImageError('Could not decode selected image.')
    img.src = imagePreview
  }, [imagePreview])

  const handleImageUpload = (file: File | null) => {
    setImageError(null)
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageError('Please select a PNG, JPG, WebP, GIF, or SVG image file.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setImagePreview(String(reader.result || ''))
      setEyedropperArmed(true)
    }
    reader.readAsDataURL(file)
  }

  const loadSampleGradientImage = () => {
    const c = document.createElement('canvas')
    c.width = 480
    c.height = 300
    const ctx = c.getContext('2d')
    if (!ctx) return
    const grad = ctx.createLinearGradient(0, 0, 480, 300)
    grad.addColorStop(0, '#0F172A')
    grad.addColorStop(0.25, '#3B82F6')
    grad.addColorStop(0.5, '#10B981')
    grad.addColorStop(0.75, '#F59E0B')
    grad.addColorStop(1, '#EF4444')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 480, 300)
    // Add crisp color blocks
    const blocks = ['#06B6D4', '#8B5CF6', '#EC4899', '#FFFFFF', '#18181B']
    blocks.forEach((col, i) => {
      ctx.fillStyle = col
      ctx.fillRect(28 + i * 88, 195, 70, 70)
    })
    setImagePreview(c.toDataURL('image/png'))
    setEyedropperArmed(true)
  }

  const sampleCanvasPixel = (clientX: number, clientY: number): HoverPixelInfo | null => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null

    const relX = (clientX - rect.left) / rect.width
    const relY = (clientY - rect.top) / rect.height
    const x = Math.max(0, Math.min(canvas.width - 1, Math.floor(relX * canvas.width)))
    const y = Math.max(0, Math.min(canvas.height - 1, Math.floor(relY * canvas.height)))

    // Extract 9x9 neighborhood for live pixel magnifier loupe
    const patch: string[] = []
    const sx = x - 4
    const sy = y - 4
    const imgData = ctx.getImageData(
      Math.max(0, sx),
      Math.max(0, sy),
      9,
      9,
    ).data

    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const px = x + dx
        const py = y + dy
        if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) {
          patch.push('#000000')
          continue
        }
        const localX = px - Math.max(0, sx)
        const localY = py - Math.max(0, sy)
        const offset = (localY * 9 + localX) * 4
        patch.push(
          rgbToHex({
            r: imgData[offset] ?? 0,
            g: imgData[offset + 1] ?? 0,
            b: imgData[offset + 2] ?? 0,
          }),
        )
      }
    }

    const centerIdx = 4 * 9 + 4
    const centerHex = patch[centerIdx] ?? '#000000'
    const centerRgb = parseColorString(centerHex) ?? { r: 0, g: 0, b: 0 }

    return {
      x,
      y,
      canvasPctX: Math.max(0, Math.min(100, relX * 100)),
      canvasPctY: Math.max(0, Math.min(100, relY * 100)),
      hex: centerHex,
      rgb: centerRgb,
      patch,
    }
  }

  const pickColor = (pickedHex: string) => {
    const upper = pickedHex.toUpperCase()
    setColorInput(upper)
    setPickedPixels((prev) => [upper, ...prev.filter((h) => h !== upper)].slice(0, 12))
  }

  const openScreenEyeDropper = async () => {
    if (!supportsEyeDropper) return
    try {
      const Ctor = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper
      const dropper = new Ctor()
      const res = await dropper.open()
      if (res?.sRGBHex) pickColor(res.sRGBHex)
    } catch {
      // User cancelled EyeDropper
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🎨</span>
          <span>Image Color Picker, Eyedropper &amp; WCAG Lab</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Pick exact colors directly on uploaded images using the cursor pixel magnifier loupe, convert HEX/RGB/HSL/CMYK side-by-side, and check WCAG 2.1 contrast.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'image-picker', label: '🎯 Image Eyedropper & Color Picker' },
            { id: 'combinations', label: '🎭 Color Combination Checker' },
            { id: 'converter-wcag', label: '🎚️ WCAG Contrast & Shade Ramp' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof COLOR_TABS)[number])}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={resetColors}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold hover:border-amber-500"
        >
          ↺ Reset Colors
        </button>
      </div>

      {tab === 'image-picker' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left: Interactive Image Eyedropper Canvas (Visible immediately at top!) */}
          <div className="lg:col-span-7 min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer hover:bg-emerald-500 transition">
                  📁 Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0] ?? null)}
                  />
                </label>
                <button
                  type="button"
                  onClick={loadSampleGradientImage}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold hover:border-emerald-500"
                >
                  ✨ Sample Palette Image
                </button>
                <button
                  type="button"
                  onClick={() => setEyedropperArmed((v) => !v)}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                    eyedropperArmed
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  {eyedropperArmed ? '🎯 Image Eyedropper: ON' : '🎯 Image Eyedropper: PAUSED'}
                </button>
                {supportsEyeDropper && (
                  <button
                    type="button"
                    onClick={openScreenEyeDropper}
                    title="Uses browser screen-wide EyeDropper API (browser locks scroll until clicked or ESC pressed)"
                    className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold hover:border-emerald-500"
                  >
                    💉 Screen Picker
                  </button>
                )}
              </div>
              {imagePreview && (
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null)
                    setImageSwatches([])
                    setHoverPixel(null)
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-red-500"
                >
                  Clear Image
                </button>
              )}
            </div>

            {imageError && (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                {imageError}
              </div>
            )}

            {imagePreview ? (
              <div className="space-y-3">
                {/* Live Pixel Bar + Zoom Loupe */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 text-xs">
                  {hoverPixel ? (
                    <div className="flex items-center gap-3 font-mono">
                      <span
                        className="h-7 w-7 rounded-md border border-slate-300 dark:border-zinc-700 shrink-0 shadow-xs"
                        style={{ backgroundColor: hoverPixel.hex }}
                      />
                      <div>
                        <div className="font-bold text-slate-900 dark:text-zinc-100">{hoverPixel.hex}</div>
                        <div className="text-[11px] text-slate-500">
                          rgb({hoverPixel.rgb.r}, {hoverPixel.rgb.g}, {hoverPixel.rgb.b}) • ({hoverPixel.x}, {hoverPixel.y})
                        </div>
                      </div>
                    </div>
                  ) : (
                    <span className="text-slate-500">
                      Move cursor over the image and click anywhere to pick that pixel color.
                    </span>
                  )}

                  {/* 9x9 Magnifier Pixel Grid */}
                  {hoverPixel && (
                    <div
                      className="grid grid-cols-9 w-16 h-16 rounded-md overflow-hidden border border-slate-400 dark:border-zinc-600 shrink-0"
                      aria-hidden="true"
                    >
                      {hoverPixel.patch.map((c, idx) => (
                        <span
                          key={idx}
                          style={{ backgroundColor: c }}
                          className={idx === 40 ? 'ring-2 ring-inset ring-white shadow-xs' : ''}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Canvas Container — capped height so right-side Inspector stays visible without scrolling! */}
                <div
                  onPaste={(e) => {
                    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'))
                    const file = item?.getAsFile() ?? null
                    if (file) handleImageUpload(file)
                  }}
                  className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-950 p-2 flex justify-center items-center"
                >
                  <canvas
                    ref={canvasRef}
                    onPointerMove={(e) => {
                      if (!eyedropperArmed) return
                      const p = sampleCanvasPixel(e.clientX, e.clientY)
                      if (p) setHoverPixel(p)
                    }}
                    onPointerLeave={() => setHoverPixel(null)}
                    onClick={(e) => {
                      if (!eyedropperArmed) return
                      const p = sampleCanvasPixel(e.clientX, e.clientY)
                      if (p) pickColor(p.hex)
                    }}
                    className={`max-w-full max-h-[420px] w-auto h-auto rounded-lg ${
                      eyedropperArmed ? 'cursor-crosshair' : 'cursor-default'
                    }`}
                  />
                </div>

                {imageSwatches.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-slate-500">
                        Extracted Image Colors (click any swatch to select)
                      </span>
                      <CopyButton text={imageSwatches.map((s) => s.hex).join(', ')} label="Copy All HEX" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {imageSwatches.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          onClick={() => pickColor(sw.hex)}
                          className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 font-mono text-xs transition ${
                            hex === sw.hex
                              ? 'border-emerald-500 bg-emerald-500/15'
                              : 'border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 hover:border-emerald-500'
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded-xs border border-slate-300 dark:border-zinc-700"
                            style={{ backgroundColor: sw.hex }}
                          />
                          <span>{sw.hex}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 p-10 cursor-pointer hover:border-emerald-500 transition text-center space-y-2">
                <span className="text-3xl">🖼️</span>
                <span className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                  Upload an image to launch the cursor pixel eyedropper
                </span>
                <span className="text-xs text-slate-500">
                  PNG, JPG, WebP, GIF, or SVG — runs 100% locally on an HTML Canvas with zoom loupe (never uploaded).
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>

          {/* Right: Live Selected Color Output & Formats (always right beside the image — no scrolling required!) */}
          <div className="lg:col-span-5 min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={hex}
                onChange={(e) => pickColor(e.target.value)}
                aria-label="Color Picker"
                className="h-12 w-16 shrink-0 cursor-pointer rounded-lg border border-slate-300 dark:border-zinc-700"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-[10px] font-bold uppercase text-slate-500">Selected Color Input</div>
                <input
                  type="text"
                  value={colorInput}
                  onChange={(e) => setColorInput(e.target.value)}
                  placeholder="#10B981, rgb(16, 185, 129), or hsl(...)"
                  className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              {formats.map((f) => (
                <div
                  key={f.label}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5"
                >
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">{f.label}</div>
                    <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">{f.value}</div>
                  </div>
                  <CopyButton text={f.value} />
                </div>
              ))}
            </div>

            {pickedPixels.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase text-slate-500">Picked Colors History</div>
                <div className="flex flex-wrap gap-1.5">
                  {pickedPixels.map((pHex) => (
                    <button
                      key={pHex}
                      type="button"
                      onClick={() => setColorInput(pHex)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[11px] transition ${
                        hex === pHex
                          ? 'border-emerald-500 bg-emerald-500/15 font-bold'
                          : 'border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 hover:border-emerald-500'
                      }`}
                    >
                      <span className="h-3.5 w-3.5 rounded-xs border border-slate-300" style={{ backgroundColor: pHex }} />
                      <span>{pHex}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-slate-500">Quick Color Swatches</div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PALETTE.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    title={swatch}
                    onClick={() => pickColor(swatch)}
                    className={`h-6 w-6 rounded-md border transition hover:scale-110 ${
                      hex === swatch ? 'ring-2 ring-emerald-500 border-white' : 'border-slate-300 dark:border-zinc-700'
                    }`}
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'combinations' && (
        <div className="space-y-6">
          {/* Interactive Trio Combination Tester */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  UI Color Combination Contrast Checker (Text + Surface + Accent)
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Test real 3-color UI pairings against WCAG AA/AAA readability standards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const prevBg = bgInput
                  setBgInput(colorInput)
                  setColorInput(prevBg)
                }}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold hover:border-emerald-500"
              >
                ⇄ Swap Primary / Background
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { label: 'Primary / Text Color', val: colorInput, hexVal: hex, setVal: setColorInput },
                { label: 'Background / Surface', val: bgInput, hexVal: rgbToHex(bgRgb), setVal: setBgInput },
                { label: 'Secondary / Accent', val: accentInput, hexVal: rgbToHex(accentRgb), setVal: setAccentInput },
              ].map((slot) => (
                <div key={slot.label} className="space-y-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3">
                  <div className="text-[11px] font-bold text-slate-500">{slot.label}</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={slot.hexVal}
                      onChange={(e) => slot.setVal(e.target.value.toUpperCase())}
                      className="h-9 w-12 shrink-0 cursor-pointer rounded border border-slate-300 dark:border-zinc-700"
                    />
                    <input
                      type="text"
                      value={slot.val}
                      onChange={(e) => slot.setVal(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-mono text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Live Card Preview & Pairwise Matrix */}
            <div className="grid gap-4 lg:grid-cols-2 items-center">
              <div
                className="rounded-2xl border p-6 space-y-3"
                style={{ backgroundColor: rgbToHex(bgRgb), color: hex, borderColor: rgbToHex(accentRgb) }}
              >
                <div className="text-xs font-bold uppercase tracking-wider" style={{ color: rgbToHex(accentRgb) }}>
                  Live UI Combination Preview
                </div>
                <div className="text-xl font-extrabold">Accessible Interface Headline</div>
                <p className="text-sm opacity-90">
                  Body copy rendered in {hex} over {rgbToHex(bgRgb)} with accent highlights in {rgbToHex(accentRgb)}.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <span
                    className="rounded-lg px-3.5 py-1.5 text-xs font-bold"
                    style={{ backgroundColor: hex, color: rgbToHex(bgRgb) }}
                  >
                    Primary Action
                  </span>
                  <span
                    className="rounded-lg border px-3.5 py-1.5 text-xs font-bold"
                    style={{ borderColor: rgbToHex(accentRgb), color: rgbToHex(accentRgb) }}
                  >
                    Secondary Button
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { label: `Primary (${hex}) on Background (${rgbToHex(bgRgb)})`, res: contrast },
                  { label: `Accent (${rgbToHex(accentRgb)}) on Background (${rgbToHex(bgRgb)})`, res: accentContrast },
                  { label: `Primary (${hex}) vs Accent (${rgbToHex(accentRgb)})`, res: fgVsAccentContrast },
                ].map((pair) => (
                  <div
                    key={pair.label}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5"
                  >
                    <span className="font-mono font-semibold text-slate-700 dark:text-zinc-200">{pair.label}</span>
                    <div className="flex items-center gap-2 font-mono">
                      <span className="font-bold">{pair.res.ratio.toFixed(2)}:1</span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          pair.res.aaaNormal
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : pair.res.aaNormal
                              ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : pair.res.aaLarge
                                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                : 'bg-red-500/15 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {pair.res.aaaNormal ? 'AAA Pass' : pair.res.aaNormal ? 'AA Pass' : pair.res.aaLarge ? 'AA Large Only' : 'Fail'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Algorithmic Color Harmony Rules */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Color Harmony Combinations for {hex} (click any swatch to apply)
            </h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {harmonies.map((h) => (
                <div
                  key={h.name}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-zinc-100">{h.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">{h.description}</div>
                  </div>
                  <div className="grid grid-flow-col auto-cols-fr gap-1.5">
                    {h.colors.map((c, idx) => (
                      <button
                        key={`${h.name}-${c}-${idx}`}
                        type="button"
                        onClick={() => (idx === 0 ? setColorInput(c) : setAccentInput(c))}
                        title={idx === 0 ? `Set Primary ${c}` : `Set Accent ${c}`}
                        className="flex flex-col items-center gap-1 group"
                      >
                        <span
                          className="h-10 w-full rounded-lg border border-slate-300/60 dark:border-zinc-700/60 group-hover:scale-105 transition"
                          style={{ backgroundColor: c }}
                        />
                        <span className="font-mono text-[10px] font-semibold">{c}</span>
                      </button>
                    ))}
                  </div>
                  <CopyButton text={h.colors.join(', ')} label="Copy Palette" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'converter-wcag' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">Selected Color &amp; Shades</h2>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={hex}
                onChange={(e) => pickColor(e.target.value)}
                className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-300 dark:border-zinc-700"
              />
              <input
                type="text"
                value={colorInput}
                onChange={(e) => setColorInput(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 font-mono text-sm"
              />
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500">Generated Shades (50–800)</span>
                <CopyButton text={shades.map((s) => `${s.label}: ${s.hex}`).join('\n')} label="Copy Ramp" />
              </div>
              <div className="grid grid-cols-9 gap-1">
                {shades.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => pickColor(s.hex)}
                    title={`${s.label}: ${s.hex}`}
                    className="flex flex-col items-center gap-1 group"
                  >
                    <span
                      className="h-7 w-full rounded border border-slate-300/60 dark:border-zinc-700/60 group-hover:scale-105 transition"
                      style={{ backgroundColor: s.hex }}
                    />
                    <span className="font-mono text-[9px] text-slate-500">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">WCAG 2.1 Contrast Checker</h2>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-semibold shrink-0">Background:</label>
              <input
                type="color"
                value={rgbToHex(bgRgb)}
                onChange={(e) => setBgInput(e.target.value)}
                className="h-9 w-12 shrink-0 cursor-pointer rounded border border-slate-300 dark:border-zinc-700"
              />
              <input
                type="text"
                value={bgInput}
                onChange={(e) => setBgInput(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono text-xs"
              />
            </div>

            <div
              className="rounded-xl p-5 border border-slate-300 dark:border-zinc-700 text-center space-y-1"
              style={{ backgroundColor: rgbToHex(bgRgb), color: hex }}
            >
              <div className="text-lg font-extrabold">Sample Accessible Heading</div>
              <div className="text-xs">Regular body text contrast preview ({contrast.ratio.toFixed(2)}:1)</div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { label: 'AA Normal (≥4.5:1)', ok: contrast.aaNormal },
                { label: 'AAA Normal (≥7.0:1)', ok: contrast.aaaNormal },
                { label: 'AA Large (≥3.0:1)', ok: contrast.aaLarge },
                { label: 'AAA Large (≥4.5:1)', ok: contrast.aaaLarge },
              ].map((b) => (
                <div
                  key={b.label}
                  className={`rounded-lg border px-3 py-2 font-semibold ${
                    b.ok
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                  }`}
                >
                  {b.ok ? '✅' : '❌'} {b.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
