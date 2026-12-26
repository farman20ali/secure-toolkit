import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  binaryToText,
  convertCases,
  renderAsciiBanner,
  slugifyText,
  textToBinary,
  textToNato,
  textToUnicodeEntities,
  toNumeronym,
  type AsciiBannerStyle,
} from './text-transformer.logic'

const TRANSFORMER_TABS = ['case', 'slug-numeronym', 'nato', 'binary', 'unicode', 'ascii'] as const
type TransformerTab = (typeof TRANSFORMER_TABS)[number]

export default function TextTransformerTool() {
  const [tab, setTab] = useTabParam(TRANSFORMER_TABS, 'case')
  const [input, setInput] = useState('Secure Toolkit 2026')
  const [slugSep, setSlugSep] = useState('-')
  const [binaryInput, setBinaryInput] = useState('01001000 01101001')
  const [fillChar, setFillChar] = useState('█')
  const [bannerStyle, setBannerStyle] = useState<AsciiBannerStyle>('block')
  const [bannerScale, setBannerScale] = useState<1 | 2 | 3>(1)

  const cases = useMemo(() => convertCases(input), [input])
  const slug = useMemo(() => slugifyText(input, slugSep), [input, slugSep])
  const numeronym = useMemo(() => toNumeronym(input), [input])
  const nato = useMemo(() => textToNato(input), [input])
  const binaryOut = useMemo(() => textToBinary(input), [input])
  const decodedBinary = useMemo(() => {
    try {
      return { ok: true as const, value: binaryToText(binaryInput) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [binaryInput])
  const unicodeOut = useMemo(() => textToUnicodeEntities(input), [input])
  const asciiBanner = useMemo(
    () => renderAsciiBanner(input, fillChar || '█', bannerStyle, bannerScale),
    [input, fillChar, bannerStyle, bannerScale],
  )

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>✍️</span>
          <span>Text Transformer Suite</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Case converter, URL slugifier, numeronyms, NATO phonetic alphabet, text ↔ binary, Unicode escapes, and ASCII banner art.
        </p>
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Input Text
          </label>
          <button
            type="button"
            onClick={() => {
              setInput('Secure Toolkit 2026')
              setSlugSep('-')
              setBinaryInput('01001000 01101001')
              setFillChar('█')
              setBannerStyle('block')
              setBannerScale(1)
            }}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
          >
            ↺ Reset
          </button>
        </div>
        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type or paste text to transform..."
          className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3.5 font-mono text-sm"
        />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {(
          [
            { id: 'case', label: 'Case Converter' },
            { id: 'slug-numeronym', label: 'Slugify & Numeronym' },
            { id: 'nato', label: 'NATO Phonetic' },
            { id: 'binary', label: 'Text ↔ Binary' },
            { id: 'unicode', label: 'Unicode / Escapes' },
            { id: 'ascii', label: 'ASCII Banner Art' },
          ] as { id: TransformerTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'case' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(cases).map(([label, val]) => (
            <div
              key={label}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 px-4 py-3"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-slate-500">{label}</div>
                <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                  {val || '—'}
                </div>
              </div>
              <CopyButton text={val} />
            </div>
          ))}
        </div>
      )}

      {tab === 'slug-numeronym' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">URL Slug</span>
              <div className="flex items-center gap-2 text-xs">
                <span>Separator:</span>
                <select
                  value={slugSep}
                  onChange={(e) => setSlugSep(e.target.value)}
                  className="rounded border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1 font-mono"
                >
                  <option value="-">- (dash)</option>
                  <option value="_">_ (underscore)</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3">
              <span className="font-mono text-sm text-emerald-600 dark:text-emerald-400 break-all">{slug || '—'}</span>
              <CopyButton text={slug} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <span className="block text-xs font-bold uppercase text-slate-500">Numeronym (e.g., kubernetes → k8s)</span>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3">
              <span className="font-mono text-sm text-emerald-600 dark:text-emerald-400 break-all">
                {numeronym || '—'}
              </span>
              <CopyButton text={numeronym} />
            </div>
          </div>
        </div>
      )}

      {tab === 'nato' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">NATO Phonetic Alphabet</span>
            <CopyButton text={nato} />
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-sm text-emerald-600 dark:text-emerald-400">
            {nato || '—'}
          </div>
        </div>
      )}

      {tab === 'binary' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Text → UTF-8 Binary</span>
              <CopyButton text={binaryOut} />
            </div>
            <textarea
              readOnly
              rows={4}
              value={binaryOut}
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400"
            />
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Binary → Text</span>
              {decodedBinary.ok && <CopyButton text={decodedBinary.value} />}
            </div>
            <textarea
              rows={2}
              value={binaryInput}
              onChange={(e) => setBinaryInput(e.target.value)}
              placeholder="Space-separated 8-bit binary bytes..."
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-2.5 font-mono text-xs"
            />
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-sm">
              {decodedBinary.ok ? (
                <span className="text-emerald-600 dark:text-emerald-400">{decodedBinary.value}</span>
              ) : (
                <span className="text-red-500 text-xs">{decodedBinary.error}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'unicode' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { label: 'Unicode Code Points', value: unicodeOut.codePoints },
            { label: 'JavaScript / JSON Escapes', value: unicodeOut.jsEscapes },
            { label: 'CSS Escapes', value: unicodeOut.cssEscapes },
            { label: 'HTML Hex Entities', value: unicodeOut.htmlHex },
          ].map((row) => (
            <div
              key={row.label}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500">{row.label}</span>
                <CopyButton text={row.value} />
              </div>
              <div className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">
                {row.value || '—'}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'ascii' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Style:</span>
                {(['block', 'slant', 'box'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setBannerStyle(st)}
                    className={`rounded px-2.5 py-1 capitalize border ${
                      bannerStyle === st ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-300 dark:border-zinc-700'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">Size:</span>
                <button
                  type="button"
                  onClick={() => setBannerScale((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : 1))}
                  disabled={bannerScale <= 1}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 font-mono disabled:opacity-40"
                  aria-label="Decrease banner size"
                >
                  −
                </button>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{bannerScale}x</span>
                <button
                  type="button"
                  onClick={() => setBannerScale((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : 3))}
                  disabled={bannerScale >= 3}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 font-mono disabled:opacity-40"
                  aria-label="Increase banner size"
                >
                  +
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">Glyph Character:</span>
                {['█', '#', '*', '@'].map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setFillChar(ch)}
                    className={`rounded px-2.5 py-1 font-mono border ${
                      fillChar === ch ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-300 dark:border-zinc-700'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>
            <CopyButton text={asciiBanner} label="Copy Banner" />
          </div>
          <pre className="overflow-x-auto whitespace-pre rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs leading-tight text-emerald-600 dark:text-emerald-400 select-all">
            {asciiBanner || 'Enter text above (up to 32 chars)...'}
          </pre>
        </div>
      )}
    </div>
  )
}
