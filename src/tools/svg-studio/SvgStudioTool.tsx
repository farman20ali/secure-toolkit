import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { useTabParam } from '../../lib/useTabParam'
import { generateSvgPlaceholder, sanitizeSvgSafe } from './svg-studio.logic'

const SVG_STUDIO_TABS = ['placeholder', 'sanitizer'] as const

export default function SvgStudioTool() {
  const [tab, setTab] = useTabParam(SVG_STUDIO_TABS, 'placeholder')

  const [width, setWidth] = useState(400)
  const [height, setHeight] = useState(220)
  const [bgColor, setBgColor] = useState('#0F172A')
  const [textColor, setTextColor] = useState('#10B981')
  const [text, setText] = useState('Secure Toolkit')

  const [rawSvg, setRawSvg] = useState(
    '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="80" onload="alert(1)">\n  <script>alert("xss")</script>\n  <rect width="160" height="80" fill="#10b981" rx="12" />\n</svg>',
  )

  const generatedSvg = useMemo(
    () => generateSvgPlaceholder({ width, height, bgColor, textColor, text }),
    [width, height, bgColor, textColor, text],
  )
  const sanitizedRes = useMemo(() => sanitizeSvgSafe(rawSvg), [rawSvg])

  const svgDataUri = useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(generatedSvg)}`, [generatedSvg])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🖼️</span>
          <span>SVG Placeholder &amp; XSS Sanitizer</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Generate custom SVG placeholders or strip embedded scripts, foreignObjects, and event handlers from untrusted SVGs.
        </p>
      </header>

      <div className="flex gap-4 border-b border-slate-200 dark:border-zinc-800">
        {[
          { id: 'placeholder', label: 'SVG Placeholder Generator' },
          { id: 'sanitizer', label: 'SVG XSS Sanitizer' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'placeholder' | 'sanitizer')}
            className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition ${
              tab === t.id
                ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'placeholder' ? (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Width (px)</label>
                <input
                  type="number"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value) || 100)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Height (px)</label>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value) || 100)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Background</label>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="h-9 w-full rounded" />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Text Color</label>
                <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-9 w-full rounded" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Overlay Text</label>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <CopyButton text={generatedSvg} label="Copy SVG Markup" />
              <CopyButton text={svgDataUri} label="Copy Data URI" />
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4 overflow-hidden">
            <img src={svgDataUri} alt="SVG Preview" className="max-w-full rounded-xl border border-slate-200 dark:border-zinc-800 mx-auto" />
            <pre className="w-full max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
              {generatedSvg}
            </pre>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={9}
              value={rawSvg}
              onChange={(e) => setRawSvg(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Sanitized Safe SVG</span>
                <CopyButton text={sanitizedRes.sanitized} />
              </div>
              <pre className="h-52 w-full max-w-full overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {sanitizedRes.sanitized}
              </pre>
            </div>
          </div>
          {sanitizedRes.warnings.map((w, i) => (
            <div key={i} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              🛡️ {w}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
