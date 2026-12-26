import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { useTabParam } from '../../lib/useTabParam'
import { generateSvgPlaceholder, sanitizeSvgSafe } from './svg-studio.logic'

const SVG_STUDIO_TABS = ['placeholder', 'sanitizer'] as const

const INITIAL_UNSAFE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="100" onload="alert(1)">\n  <script>alert("xss")</script>\n  <rect width="220" height="100" fill="#10b981" rx="14" />\n  <text x="110" y="55" fill="#ffffff" font-family="sans-serif" font-size="14" font-weight="bold" text-anchor="middle">SVG Preview</text>\n</svg>'

export default function SvgStudioTool() {
  const [tab, setTab] = useTabParam(SVG_STUDIO_TABS, 'placeholder')

  const [width, setWidth] = useState(400)
  const [height, setHeight] = useState(220)
  const [bgColor, setBgColor] = useState('#0F172A')
  const [textColor, setTextColor] = useState('#10B981')
  const [text, setText] = useState('Secure Toolkit')

  const [rawSvg, setRawSvg] = useState(INITIAL_UNSAFE_SVG)
  const [insistUnsafePreview, setInsistUnsafePreview] = useState(false)

  const generatedSvg = useMemo(
    () => generateSvgPlaceholder({ width, height, bgColor, textColor, text }),
    [width, height, bgColor, textColor, text],
  )
  const sanitizedRes = useMemo(() => sanitizeSvgSafe(rawSvg), [rawSvg])

  const svgDataUri = useMemo(() => `data:image/svg+xml;utf8,${encodeURIComponent(generatedSvg)}`, [generatedSvg])
  const sanitizedPreviewUri = useMemo(
    () => (sanitizedRes.sanitized ? `data:image/svg+xml;utf8,${encodeURIComponent(sanitizedRes.sanitized)}` : ''),
    [sanitizedRes.sanitized],
  )

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🖼️</span>
          <span>SVG Placeholder, Live Preview &amp; XSS Sanitizer</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Generate custom SVG placeholders, preview SVGs safely, or inspect &amp; strip embedded scripts, foreignObjects, and event handlers from untrusted SVGs.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
        <div className="flex gap-4">
          {[
            { id: 'placeholder', label: 'SVG Placeholder Generator' },
            { id: 'sanitizer', label: 'SVG Live Preview & XSS Sanitizer' },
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
        <button
          type="button"
          onClick={() => {
            if (tab === 'placeholder') {
              setWidth(400)
              setHeight(220)
              setBgColor('#0F172A')
              setTextColor('#10B981')
              setText('Secure Toolkit')
            } else {
              setRawSvg(INITIAL_UNSAFE_SVG)
              setInsistUnsafePreview(false)
            }
          }}
          className="mb-2 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset {tab === 'placeholder' ? 'Placeholder' : 'SVG'}
        </button>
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
            <div className="space-y-2 min-w-0">
              <span className="text-xs font-bold uppercase text-slate-500">Raw SVG Input</span>
              <textarea
                rows={9}
                value={rawSvg}
                onChange={(e) => {
                  setRawSvg(e.target.value)
                  setInsistUnsafePreview(false)
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>
            <div className="min-w-0 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Sanitized Safe SVG Code</span>
                <CopyButton text={sanitizedRes.sanitized} label="Copy Safe SVG" />
              </div>
              <pre className="h-52 w-full max-w-full overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {sanitizedRes.sanitized}
              </pre>
            </div>
          </div>

          {sanitizedRes.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="font-bold">⚠️ Security Warning: Untrusted / Unsafe SVG Content Detected</div>
              <ul className="list-disc pl-5 space-y-0.5">
                {sanitizedRes.warnings.map((w, i) => (
                  <li key={i}>🛡️ {w}</li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!insistUnsafePreview ? (
                  <button
                    type="button"
                    onClick={() => setInsistUnsafePreview(true)}
                    className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
                  >
                    I Understand Risk — Render Raw Unsafe SVG Preview Anyway
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setInsistUnsafePreview(false)}
                    className="rounded-lg border border-slate-400 px-3 py-1.5 font-semibold"
                  >
                    Hide Raw Unsafe Preview
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Visual Previews */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-emerald-600 dark:text-emerald-400">
                  ✅ Safe Sanitized SVG Preview
                </span>
                {sanitizedPreviewUri && <CopyButton text={sanitizedPreviewUri} label="Copy Safe Data URI" />}
              </div>
              {sanitizedPreviewUri ? (
                <div className="flex min-h-40 items-center justify-center rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4">
                  <img src={sanitizedPreviewUri} alt="Sanitized SVG Preview" className="max-h-56 max-w-full" />
                </div>
              ) : (
                <div className="text-xs text-slate-500">Enter an SVG to preview it safely.</div>
              )}
            </div>

            {sanitizedRes.warnings.length > 0 && insistUnsafePreview && (
              <div className="rounded-2xl border border-rose-500/40 bg-rose-500/5 p-4 space-y-3">
                <div className="text-xs font-bold uppercase text-rose-600 dark:text-rose-400">
                  🚨 Raw Unsafe SVG Preview (Sandbox-Isolated)
                </div>
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                  You insisted on previewing an unsafe SVG containing active vectors ({sanitizedRes.warnings.length} flagged issues). Rendered inside <code>sandbox=&quot;&quot;</code> — scripts cannot access this page, but never open or serve the raw file directly!
                </div>
                <iframe
                  title="Isolated Raw SVG Preview"
                  sandbox=""
                  srcDoc={`<!doctype html><html><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc;">${rawSvg}</body></html>`}
                  className="h-44 w-full rounded-xl border border-rose-500/30 bg-white"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
