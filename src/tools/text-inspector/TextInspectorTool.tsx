import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import emojisData from '../../data/emojis.json'
import { computeTextStats, generateLoremIpsum, obfuscateString, redactSensitivePii } from './text-inspector.logic'

export interface EmojiEntry {
  char: string
  name: string
  category: string
  keywords: string
  ascii: string
  codePoint: string
  htmlEntity: string
}

const EMOJI_BANK: EmojiEntry[] = emojisData as EmojiEntry[]
const EMOJI_CATEGORIES = ['All', ...Array.from(new Set(EMOJI_BANK.map((e) => e.category)))]
const MAX_DOM_PREVIEW_CHARS = 25_000

const TEXT_INSPECTOR_TABS = ['stats-redact', 'lorem', 'emoji'] as const

function previewSlice(str: string): { text: string; truncated: boolean } {
  if (str.length <= MAX_DOM_PREVIEW_CHARS) return { text: str, truncated: false }
  return {
    text: `${str.slice(0, MAX_DOM_PREVIEW_CHARS)}\n\n… (preview capped at ${MAX_DOM_PREVIEW_CHARS.toLocaleString()} chars; Copy copies the full ${str.length.toLocaleString()} chars)`,
    truncated: true,
  }
}

export default function TextInspectorTool() {
  const [tab, setTab] = useTabParam(TEXT_INSPECTOR_TABS, 'stats-redact')

  // Stats & Redactor (explicit opt-in checkboxes for PII & obfuscation on large text)
  const [text, setText] = useState(
    'User alice.admin@corp.example logged in from 10.24.18.92 using card 4532-1122-3344-5566.',
  )
  const [enableSmartPii, setEnableSmartPii] = useState(false)
  const [enableFixedEdge, setEnableFixedEdge] = useState(false)
  const [keepStart, setKeepStart] = useState(2)
  const [keepEnd, setKeepEnd] = useState(2)

  // Lorem
  const [paragraphs, setParagraphs] = useState(3)
  const [wordsPerPara, setWordsPerPara] = useState(40)
  const [loremVersion, setLoremVersion] = useState(0)

  // Emoji & ASCII Symbols
  const [emojiSearch, setEmojiSearch] = useState('')
  const [emojiCategory, setEmojiCategory] = useState('All')

  const stats = useMemo(() => computeTextStats(text), [text])
  const piiResult = useMemo(
    () => (enableSmartPii ? redactSensitivePii(text) : null),
    [enableSmartPii, text],
  )
  const fullMasked = useMemo(
    () => (enableFixedEdge ? obfuscateString(text, keepStart, keepEnd) : null),
    [enableFixedEdge, text, keepStart, keepEnd],
  )

  const piiPreview = useMemo(() => previewSlice(piiResult?.redacted ?? ''), [piiResult])
  const maskedPreview = useMemo(() => previewSlice(fullMasked ?? ''), [fullMasked])

  const lorem = useMemo(() => {
    void loremVersion
    return generateLoremIpsum(paragraphs, wordsPerPara)
  }, [paragraphs, wordsPerPara, loremVersion])

  const filteredEmojis = useMemo(() => {
    const q = emojiSearch.trim().toLowerCase()
    return EMOJI_BANK.filter((e) => {
      if (emojiCategory !== 'All' && e.category !== emojiCategory) return false
      if (!q) return true
      return (
        e.name.toLowerCase().includes(q) ||
        e.keywords.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.ascii.toLowerCase().includes(q) ||
        e.codePoint.toLowerCase().includes(q) ||
        e.htmlEntity.toLowerCase().includes(q) ||
        e.char.includes(q)
      )
    })
  }, [emojiSearch, emojiCategory])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📝</span>
          <span>Text Statistics, PII Redactor &amp; Emoji Lab</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Inspect large-text metrics &amp; Shannon entropy, run opt-in PII redaction / obfuscation, generate Lorem Ipsum, and search Unicode emojis &amp; ASCII symbols.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex flex-wrap gap-3">
          {[
            { id: 'stats-redact', label: 'Statistics & PII Redactor' },
            { id: 'lorem', label: 'Lorem Ipsum Generator' },
            { id: 'emoji', label: 'Emoji, ASCII & Unicode Picker' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'stats-redact' | 'lorem' | 'emoji')}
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
          onClick={() => {
            if (tab === 'stats-redact') {
              setText('User alice.admin@corp.example logged in from 10.24.18.92 using card 4532-1122-3344-5566.')
              setEnableSmartPii(false)
              setEnableFixedEdge(false)
              setKeepStart(2)
              setKeepEnd(2)
            } else if (tab === 'lorem') {
              setParagraphs(3)
              setWordsPerPara(40)
              setLoremVersion((v) => v + 1)
            } else {
              setEmojiSearch('')
              setEmojiCategory('All')
            }
          }}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'stats-redact' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Input Text ({text.length.toLocaleString()} chars)</span>
              {text && (
                <button
                  type="button"
                  onClick={() => setText('')}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 font-semibold"
                >
                  Clear Text
                </button>
              )}
            </div>
            <textarea
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-sm"
              placeholder="Paste small or large logs, prose, or sensitive strings..."
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Characters', value: stats.characters.toLocaleString() },
              { label: 'No Spaces', value: stats.charactersNoSpaces.toLocaleString() },
              { label: 'Words', value: stats.words.toLocaleString() },
              { label: 'Lines', value: stats.lines.toLocaleString() },
              { label: 'Sentences', value: stats.sentences.toLocaleString() },
              { label: 'UTF-8 Bytes', value: stats.bytesUtf8.toLocaleString() },
              { label: 'Read Time', value: `${Math.max(1, Math.ceil(stats.readingTimeMinutes))} min` },
              { label: 'Entropy (bits/ch)', value: stats.shannonEntropyBitsPerChar.toFixed(2) },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3.5"
              >
                <div className="text-[11px] font-semibold text-slate-500">{item.label}</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Opt-in Smart PII Redactor */}
            <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700 dark:text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableSmartPii}
                    onChange={(e) => setEnableSmartPii(e.target.checked)}
                    className="size-4 accent-emerald-500"
                  />
                  <span>
                    Generate Smart PII Redacted
                    {piiResult ? ` (${piiResult.findingsCount} masked)` : ''}
                  </span>
                </label>
                <CopyButton text={piiResult?.redacted ?? ''} disabled={!piiResult?.redacted} />
              </div>
              {enableSmartPii ? (
                <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {piiPreview.text || '—'}
                </pre>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-4 text-xs text-slate-500 dark:text-zinc-400">
                  Check the box above to scan and redact emails, IPv4s, credit cards, and JWTs on demand (saves CPU on large texts).
                </div>
              )}
            </div>

            {/* Opt-in Fixed-Edge Obfuscator */}
            <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700 dark:text-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableFixedEdge}
                    onChange={(e) => setEnableFixedEdge(e.target.checked)}
                    className="size-4 accent-emerald-500"
                  />
                  <span>Generate Fixed-Edge Obfuscator</span>
                </label>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label>Start:</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={keepStart}
                    onChange={(e) => setKeepStart(Number(e.target.value) || 0)}
                    className="w-12 rounded border border-slate-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono"
                  />
                  <label>End:</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={keepEnd}
                    onChange={(e) => setKeepEnd(Number(e.target.value) || 0)}
                    className="w-12 rounded border border-slate-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono"
                  />
                  <CopyButton text={fullMasked ?? ''} disabled={!fullMasked} />
                </div>
              </div>
              {enableFixedEdge ? (
                <pre className="max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {maskedPreview.text || '—'}
                </pre>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-4 text-xs text-slate-500 dark:text-zinc-400">
                  Check the box above to compute fixed-edge masking (`keepStart` / `keepEnd`) without lagging while typing large text.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'lorem' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 font-semibold">
                Paragraphs:
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={paragraphs}
                  onChange={(e) => setParagraphs(Number(e.target.value) || 1)}
                  className="w-16 rounded border border-slate-300 dark:border-zinc-700 px-2 py-1 font-mono"
                />
              </label>
              <label className="flex items-center gap-2 font-semibold">
                Words / paragraph:
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={wordsPerPara}
                  onChange={(e) => setWordsPerPara(Number(e.target.value) || 20)}
                  className="w-20 rounded border border-slate-300 dark:border-zinc-700 px-2 py-1 font-mono"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLoremVersion((v) => v + 1)}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Regenerate
              </button>
              <CopyButton text={lorem} />
            </div>
          </div>
          <textarea
            readOnly
            rows={10}
            value={lorem}
            className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 text-sm leading-relaxed"
          />
        </div>
      )}

      {tab === 'emoji' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={emojiSearch}
              onChange={(e) => setEmojiSearch(e.target.value)}
              placeholder="Search name, keyword, ASCII (e.g. :-), ->, [OK]), Unicode (U+2705), or HTML entity..."
              className="flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 text-sm"
            />
            <div className="text-xs font-semibold text-slate-500 flex items-center px-1">
              {filteredEmojis.length} / {EMOJI_BANK.length} items
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {EMOJI_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setEmojiCategory(cat)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  emojiCategory === cat
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredEmojis.map((e) => (
              <div
                key={`${e.codePoint}-${e.name}`}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl shrink-0">{e.char}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">{e.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{e.category}</div>
                    </div>
                  </div>
                  <CopyButton text={e.char} label="Char" />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <span className="rounded bg-slate-200/70 dark:bg-zinc-800 px-1.5 py-0.5 text-slate-700 dark:text-zinc-300">
                    ASCII: <strong>{e.ascii}</strong>
                  </span>
                  <span className="rounded bg-slate-200/70 dark:bg-zinc-800 px-1.5 py-0.5 text-slate-700 dark:text-zinc-300">
                    {e.codePoint}
                  </span>
                  <span className="rounded bg-slate-200/70 dark:bg-zinc-800 px-1.5 py-0.5 text-slate-700 dark:text-zinc-300">
                    {e.htmlEntity}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <CopyButton text={e.ascii} label="ASCII" />
                  <CopyButton text={e.codePoint} label="Code" />
                  <CopyButton text={e.htmlEntity} label="HTML" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
