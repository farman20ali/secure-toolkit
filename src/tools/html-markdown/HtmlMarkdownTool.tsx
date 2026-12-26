import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { decodeHtmlEntities, encodeHtmlEntities, markdownToHtml, sanitizeHtmlSafe } from './html-markdown.logic'

export default function HtmlMarkdownTool() {
  const [tab, setTab] = useState<'entities' | 'markdown' | 'sanitizer'>('entities')

  const [entityInput, setEntityInput] = useState('<script>alert("XSS & Security")</script>')
  const [encodeNonAscii, setEncodeNonAscii] = useState(false)

  const [mdInput, setMdInput] = useState(
    '# Security Advisory\n\n- **Status:** Mitigated\n- Verify inputs with `sanitizeHtmlSafe()`.\n\n[Open Docs](https://example.com)',
  )
  const [sanitizeMd, setSanitizeMd] = useState(true)

  const [rawHtmlInput, setRawHtmlInput] = useState(
    '<h2>User Bio</h2>\n<p onclick="alert(1)">Hello world!</p>\n<script>fetch("/steal")</script>\n<a href="javascript:alert(1)">Click</a>',
  )

  const encodedEntities = useMemo(() => encodeHtmlEntities(entityInput, encodeNonAscii), [entityInput, encodeNonAscii])
  const decodedEntities = useMemo(() => decodeHtmlEntities(entityInput), [entityInput])
  const mdResult = useMemo(() => markdownToHtml(mdInput, sanitizeMd), [mdInput, sanitizeMd])
  const sanitizedHtml = useMemo(() => sanitizeHtmlSafe(rawHtmlInput), [rawHtmlInput])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧼</span>
          <span>HTML Entities, Markdown &amp; XSS Sanitizer</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Encode/decode HTML entities, convert Markdown to sanitized HTML, and strip dangerous scripts/event handlers from HTML snippets.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'entities', label: 'HTML Entities Codec' },
          { id: 'markdown', label: 'Markdown → Safe HTML' },
          { id: 'sanitizer', label: 'HTML XSS Sanitizer' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'entities' | 'markdown' | 'sanitizer')}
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

      {tab === 'entities' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Input String / Entities</label>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input type="checkbox" checked={encodeNonAscii} onChange={(e) => setEncodeNonAscii(e.target.checked)} />
              Encode all non-ASCII characters
            </label>
          </div>
          <textarea
            rows={4}
            value={entityInput}
            onChange={(e) => setEntityInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3.5 font-mono text-sm"
          />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">HTML Escaped</span>
                <CopyButton text={encodedEntities} />
              </div>
              <pre className="whitespace-pre-wrap break-all rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {encodedEntities}
              </pre>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">HTML Unescaped (Text)</span>
                <CopyButton text={decodedEntities} />
              </div>
              <pre className="whitespace-pre-wrap break-all rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {decodedEntities}
              </pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'markdown' && (
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={sanitizeMd} onChange={(e) => setSanitizeMd(e.target.checked)} />
            Sanitize generated HTML against XSS scripts &amp; inline handlers (Recommended)
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={10}
              value={mdInput}
              onChange={(e) => setMdInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Generated HTML</span>
                <CopyButton text={mdResult.html} />
              </div>
              <pre className="h-60 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {mdResult.html}
              </pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'sanitizer' && (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-slate-500">Untrusted Raw HTML</span>
              <textarea
                rows={9}
                value={rawHtmlInput}
                onChange={(e) => setRawHtmlInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Sanitized Safe HTML</span>
                <CopyButton text={sanitizedHtml.sanitized} />
              </div>
              <pre className="h-52 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {sanitizedHtml.sanitized}
              </pre>
            </div>
          </div>
          {sanitizedHtml.removedWarnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
              {sanitizedHtml.removedWarnings.map((w, idx) => (
                <div key={idx}>🛡️ {w}</div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
