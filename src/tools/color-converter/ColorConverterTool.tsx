import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import {
  parseColorString,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
  wcagContrastRatio,
} from './color-converter.logic'

export default function ColorConverterTool() {
  const [colorInput, setColorInput] = useState('#10B981')
  const [bgInput, setBgInput] = useState('#09090B')

  const fgRgb = useMemo(() => parseColorString(colorInput) ?? { r: 16, g: 185, b: 129 }, [colorInput])
  const bgRgb = useMemo(() => parseColorString(bgInput) ?? { r: 9, g: 9, b: 11 }, [bgInput])

  const hex = useMemo(() => rgbToHex(fgRgb), [fgRgb])
  const hsl = useMemo(() => rgbToHsl(fgRgb), [fgRgb])
  const cmyk = useMemo(() => rgbToCmyk(fgRgb), [fgRgb])
  const contrast = useMemo(() => wcagContrastRatio(fgRgb, bgRgb), [fgRgb, bgRgb])

  const formats = [
    { label: 'HEX', value: hex },
    { label: 'RGB', value: `rgb(${fgRgb.r}, ${fgRgb.g}, ${fgRgb.b})` },
    { label: 'HSL', value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
    { label: 'CMYK', value: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)` },
  ]

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🎨</span>
          <span>Color Converter &amp; WCAG Contrast Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert colors between HEX, RGB, HSL, and CMYK, and verify WCAG 2.1 AA/AAA text contrast accessibility.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="color"
              value={hex}
              onChange={(e) => setColorInput(e.target.value)}
              className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-slate-300 dark:border-zinc-700"
            />
            <input
              type="text"
              value={colorInput}
              onChange={(e) => setColorInput(e.target.value)}
              placeholder="#10B981, rgb(16, 185, 129), or hsl(...)"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 font-mono text-sm"
            />
          </div>

          <div className="space-y-2.5">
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
    </div>
  )
}
