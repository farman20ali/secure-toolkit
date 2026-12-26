import { useEffect, useMemo, useRef, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { decodeHtmlEntities, encodeHtmlEntities, markdownToHtml, sanitizeHtmlSafe } from './html-markdown.logic'

const HTML_MARKDOWN_TABS = ['entities', 'markdown', 'wysiwyg', 'sanitizer'] as const

export default function HtmlMarkdownTool() {
  const [tab, setTab] = useTabParam(HTML_MARKDOWN_TABS, 'entities')

  const [entityInput, setEntityInput] = useState('<script>alert("XSS & Security")</script>')
  const [encodeNonAscii, setEncodeNonAscii] = useState(false)

  const [mdInput, setMdInput] = useState(
    '# Security Advisory\n\n- **Status:** Mitigated\n- Verify inputs with `sanitizeHtmlSafe()`.\n\n[Open Docs](https://example.com)',
  )
  const [sanitizeMd, setSanitizeMd] = useState(true)

  const INITIAL_WYSIWYG_HTML =
    '<h2>Release Notes</h2><p>Edit this rich text directly using the toolbar above. <strong>All generated HTML</strong> is automatically sanitized.</p><ul><li>Zero inline scripts</li><li>Clean semantic markup</li></ul>'
  const wysiwygRef = useRef<HTMLDivElement | null>(null)
  const [wysiwygHtml, setWysiwygHtml] = useState(INITIAL_WYSIWYG_HTML)
  const wysiwygInitializedRef = useRef(false)

  const [rawHtmlInput, setRawHtmlInput] = useState(
    '<h2>User Bio</h2>\n<p onclick="alert(1)">Hello world!</p>\n<script>fetch("/steal")</script>\n<a href="javascript:alert(1)">Click</a>',
  )

  const encodedEntities = useMemo(() => encodeHtmlEntities(entityInput, encodeNonAscii), [entityInput, encodeNonAscii])
  const decodedEntities = useMemo(() => decodeHtmlEntities(entityInput), [entityInput])
  const mdResult = useMemo(() => markdownToHtml(mdInput, sanitizeMd), [mdInput, sanitizeMd])
  const sanitizedHtml = useMemo(() => sanitizeHtmlSafe(rawHtmlInput), [rawHtmlInput])
  const sanitizedWysiwyg = useMemo(() => sanitizeHtmlSafe(wysiwygHtml), [wysiwygHtml])

  useEffect(() => {
    if (tab !== 'wysiwyg') {
      wysiwygInitializedRef.current = false
      return
    }
    if (wysiwygRef.current && !wysiwygInitializedRef.current) {
      wysiwygRef.current.innerHTML = sanitizedWysiwyg.sanitized
      wysiwygInitializedRef.current = true
    }
  }, [tab, sanitizedWysiwyg.sanitized])

  const applyWysiwygCommand = (cmd: string, value?: string) => {
    wysiwygRef.current?.focus()
    document.execCommand(cmd, false, value)
    if (wysiwygRef.current) {
      setWysiwygHtml(wysiwygRef.current.innerHTML)
    }
  }

  const resetWysiwyg = () => {
    setWysiwygHtml(INITIAL_WYSIWYG_HTML)
    if (wysiwygRef.current) {
      wysiwygRef.current.innerHTML = INITIAL_WYSIWYG_HTML
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧹</span>
          <span>HTML Entities, Markdown, WYSIWYG &amp; XSS Sanitizer</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Encode/decode HTML entities, convert Markdown to HTML, author rich text in a WYSIWYG editor, and strip XSS payloads.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'entities', label: 'HTML Entities Codec' },
          { id: 'markdown', label: 'Markdown → Safe HTML' },
          { id: 'wysiwyg', label: 'HTML WYSIWYG Editor' },
          { id: 'sanitizer', label: 'HTML XSS Sanitizer' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'entities' | 'markdown' | 'wysiwyg' | 'sanitizer')}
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

      {tab === 'wysiwyg' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-2.5 text-xs">
            {[
              { label: 'Bold', cmd: 'bold' },
              { label: 'Italic', cmd: 'italic' },
              { label: 'Underline', cmd: 'underline' },
              { label: 'H2', cmd: 'formatBlock', val: 'H2' },
              { label: 'Paragraph', cmd: 'formatBlock', val: 'P' },
              { label: '• Bullet List', cmd: 'insertUnorderedList' },
              { label: '1. Numbered List', cmd: 'insertOrderedList' },
              {label: 'Quote', cmd: 'formatBlock', val: 'BLOCKQUOTE' },
              { label: 'Clear Formatting', cmd: 'removeFormat' },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => applyWysiwygCommand(btn.cmd, btn.val)}
                className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-semibold hover:border-emerald-500/60"
              >
                {btn.label}
              </button>
            ))}
            <button
              type="button"
              onClick={resetWysiwyg}
              className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-semibold hover:border-amber-500/60 ml-auto"
            >
              Reset Sample
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-slate-500">Visual Rich Text Canvas</span>
              <div
                ref={wysiwygRef}
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => setWysiwygHtml(e.currentTarget.innerHTML)}
                className="min-h-60 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 text-sm focus:border-emerald-500 focus:outline-none [&_h2]:text-lg [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:italic"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Sanitized HTML Output</span>
                <CopyButton text={sanitizedWysiwyg.sanitized} label="Copy HTML" />
              </div>
              <pre className="h-60 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400 whitespace-pre-wrap break-all">
                {sanitizedWysiwyg.sanitized}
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
