import { useEffect, useMemo, useRef, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  decodeHtmlEntities,
  encodeHtmlEntities,
  htmlToMarkdown,
  markdownToHtml,
  sanitizeHtmlSafe,
} from './html-markdown.logic'

const HTML_MARKDOWN_TABS = [
  'markdown',
  'html-preview',
  'wysiwyg',
  'html-to-md',
  'entities',
  'sanitizer',
] as const

const INITIAL_MARKDOWN = `# Release Security Review

Summarize findings in clean **Markdown**, ~~strikethrough~~ outdated notes, or embed \`inline_code()\`.

> Always verify untrusted user markup through a DOM allowlist sanitizer.

- [x] DOMParser XSS allowlist active
- [ ] Review CSP headers before deploy

| Header | Recommended Value | Risk Mitigated |
| --- | --- | --- |
| script-src | 'self' | Stored XSS |
| frame-ancestors | 'none' | Clickjacking |

\`\`\`ts
const clean = sanitizeHtmlSafe(untrustedInput)
\`\`\`

[Read OWASP Cheat Sheet](https://cheatsheetseries.owasp.org/)`

const HTML_PREVIEW_SNIPPETS = [
  {
    label: 'Security Alert Card',
    html: `<div style="font-family: system-ui, sans-serif; padding: 20px; border: 1px solid #10b981; border-radius: 12px; background: #ecfdf5; color: #064e3b;">
  <h2 style="margin: 0 0 8px;">TLS Verification Passed</h2>
  <p style="margin: 0 0 12px;">Certificate chain pinned to <strong>SHA-256</strong> root CA.</p>
  <a href="https://example.com" target="_blank" style="color: #047857; font-weight: 700;">View Audit Report →</a>
</div>`,
  },
  {
    label: 'Pricing / Spec Table',
    html: `<table border="1" cellpadding="8" cellspacing="0" style="border-collapse: collapse; width: 100%; font-family: sans-serif;">
  <thead>
    <tr style="background: #f1f5f9;"><th>Control</th><th>Status</th><th>Standard</th></tr>
  </thead>
  <tbody>
    <tr><td>AES-256-GCM</td><td>Enabled</td><td>NIST SP 800-38D</td></tr>
    <tr><td>Argon2 / PBKDF2</td><td>310,000 iters</td><td>OWASP ASVS</td></tr>
  </tbody>
</table>`,
  },
  {
    label: 'XSS Sanitizer Probe',
    html: `<h2>Sanitizer Check</h2>
<p onclick="alert(1)">Inline event handlers and scripts are stripped cleanly.</p>
<script>alert('xss')</script>
<a href="javascript:alert(1)">Unsafe Link</a>`,
  },
]

const INITIAL_WYSIWYG_HTML =
  '<h2>Release Notes</h2><p>Edit this rich text directly using the toolbar above. <strong>All generated HTML</strong> is automatically sanitized.</p><ul><li>Zero inline scripts</li><li>Clean semantic markup</li></ul>'

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

export default function HtmlMarkdownTool() {
  const [tab, setTab] = useTabParam(HTML_MARKDOWN_TABS, 'markdown')

  // Tab 1: Full Markdown Editor + Live Preview
  const mdTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [mdInput, setMdInput] = useState(INITIAL_MARKDOWN)
  const [sanitizeMd, setSanitizeMd] = useState(true)
  const [mdViewMode, setMdViewMode] = useState<'split' | 'editor' | 'preview'>('split')
  const [mdOutputTab, setMdOutputTab] = useState<'rendered' | 'html-source'>('rendered')

  // Tab 2: HTML / SVG Live Preview (with explicit confirmation when unsafe content is detected)
  const [htmlPreviewInput, setHtmlPreviewInput] = useState(HTML_PREVIEW_SNIPPETS[0]!.html)
  const [htmlPreviewMode, setHtmlPreviewMode] = useState<'sanitized-dom' | 'sandboxed-iframe'>('sanitized-dom')
  const [insistUnsafeHtml, setInsistUnsafeHtml] = useState(false)

  // Tab 3: Rich HTML WYSIWYG Editor
  const wysiwygRef = useRef<HTMLDivElement | null>(null)
  const [wysiwygHtml, setWysiwygHtml] = useState(INITIAL_WYSIWYG_HTML)
  const wysiwygInitializedRef = useRef(false)

  // Tab 4: Bidirectional HTML ↔ Markdown Converter
  const [convDirection, setConvDirection] = useState<'html-to-md' | 'md-to-html'>('html-to-md')
  const [convHtmlInput, setConvHtmlInput] = useState(
    '<h1>Security Audit</h1>\n<p>Check <strong>all inputs</strong> and <a href="https://owasp.org">OWASP guides</a>.</p>\n<ul><li>Sanitize HTML</li><li>Validate URLs</li></ul>',
  )
  const [convMdInput, setConvMdInput] = useState('# Markdown Note\n\nConvert **Markdown** cleanly into sanitized HTML.')

  // Tab 5 & 6: Entities & Sanitizer
  const [entityInput, setEntityInput] = useState('<script>alert("XSS & Security")</script>')
  const [encodeNonAscii, setEncodeNonAscii] = useState(false)
  const [rawHtmlInput, setRawHtmlInput] = useState(
    '<h2>User Bio</h2>\n<p onclick="alert(1)">Hello world!</p>\n<script>fetch("/steal")</script>\n<a href="javascript:alert(1)">Click</a>',
  )

  const mdResult = useMemo(() => markdownToHtml(mdInput, sanitizeMd), [mdInput, sanitizeMd])
  const htmlPreviewSanitized = useMemo(() => sanitizeHtmlSafe(htmlPreviewInput), [htmlPreviewInput])
  const sanitizedWysiwyg = useMemo(() => sanitizeHtmlSafe(wysiwygHtml), [wysiwygHtml])
  const encodedEntities = useMemo(() => encodeHtmlEntities(entityInput, encodeNonAscii), [entityInput, encodeNonAscii])
  const decodedEntities = useMemo(() => decodeHtmlEntities(entityInput), [entityInput])
  const sanitizedHtml = useMemo(() => sanitizeHtmlSafe(rawHtmlInput), [rawHtmlInput])

  const convResult = useMemo(() => {
    if (convDirection === 'html-to-md') {
      const res = htmlToMarkdown(convHtmlInput)
      return { output: res.markdown, warnings: res.warnings }
    }
    const res = markdownToHtml(convMdInput, true)
    return { output: res.html, warnings: res.warnings }
  }, [convDirection, convHtmlInput, convMdInput])

  const mdStats = useMemo(() => {
    const trimmed = mdInput.trim()
    const words = trimmed ? trimmed.split(/\s+/).length : 0
    const lines = mdInput ? mdInput.split(/\r?\n/).length : 0
    return { words, lines, chars: mdInput.length }
  }, [mdInput])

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

  // Cursor-preserving Markdown toolbar helper
  const applyMarkdownWrap = (before: string, after: string, fallbackText: string) => {
    const el = mdTextareaRef.current
    if (!el) {
      setMdInput((prev) => `${prev}\n${before}${fallbackText}${after}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = mdInput.slice(start, end) || fallbackText
    const next = mdInput.slice(0, start) + before + selected + after + mdInput.slice(end)
    setMdInput(next)
    requestAnimationFrame(() => {
      el.focus()
      const cursorStart = start + before.length
      el.setSelectionRange(cursorStart, cursorStart + selected.length)
    })
  }

  const applyMarkdownLinePrefix = (prefix: string, fallbackText: string) => {
    const el = mdTextareaRef.current
    if (!el) {
      setMdInput((prev) => `${prev}\n${prefix}${fallbackText}`)
      return
    }
    const start = el.selectionStart
    const lineStart = mdInput.lastIndexOf('\n', start - 1) + 1
    const next = mdInput.slice(0, lineStart) + prefix + (mdInput.slice(lineStart) || fallbackText)
    setMdInput(next)
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + prefix.length, start + prefix.length)
    })
  }

  const insertMarkdownBlock = (block: string) => {
    const el = mdTextareaRef.current
    if (!el) {
      setMdInput((prev) => `${prev}\n\n${block}`)
      return
    }
    const start = el.selectionStart
    const end = el.selectionEnd
    const prefix = start > 0 && mdInput[start - 1] !== '\n' ? '\n\n' : ''
    const next = mdInput.slice(0, start) + prefix + block + mdInput.slice(end)
    setMdInput(next)
    requestAnimationFrame(() => {
      el.focus()
      const pos = start + prefix.length + block.length
      el.setSelectionRange(pos, pos)
    })
  }

  const markdownPreviewStyles =
    '[&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-base [&_h3]:font-bold [&_h3]:mt-3 [&_p]:my-2 [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-emerald-500/60 [&_blockquote]:pl-3 [&_blockquote]:py-1 [&_blockquote]:my-2 [&_blockquote]:italic [&_blockquote]:text-slate-600 dark:[&_blockquote]:text-zinc-300 [&_code]:rounded [&_code]:bg-slate-200/70 dark:[&_code]:bg-zinc-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_pre]:rounded-xl [&_pre]:bg-zinc-950 [&_pre]:text-emerald-300 [&_pre]:p-3.5 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_th]:border [&_th]:border-slate-300 dark:[&_th]:border-zinc-700 [&_th]:bg-slate-100 dark:[&_th]:bg-zinc-900 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-slate-300 dark:[&_td]:border-zinc-700 [&_td]:px-3 [&_td]:py-1.5 [&_a]:text-emerald-600 dark:[&_a]:text-emerald-400 [&_a]:underline [&_hr]:my-4 [&_hr]:border-slate-200 dark:[&_hr]:border-zinc-800'

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧹</span>
          <span>Markdown Editor, HTML Live Preview, WYSIWYG &amp; XSS Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Full split-pane Markdown editor &amp; previewer, sandboxed HTML preview, rich WYSIWYG editor, two-way HTML ↔ Markdown conversion, entity codec, and DOM XSS sanitizer.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'markdown', label: '📝 Markdown Editor & Preview' },
            { id: 'html-preview', label: '🌐 HTML Live Preview' },
            { id: 'wysiwyg', label: '✏️ HTML WYSIWYG Editor' },
            { id: 'html-to-md', label: '🔄 HTML ↔ Markdown' },
            { id: 'entities', label: '🔤 HTML Entities' },
            { id: 'sanitizer', label: '🛡️ XSS Sanitizer' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof HTML_MARKDOWN_TABS)[number])}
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
        <button
          type="button"
          onClick={() => {
            if (tab === 'markdown') {
              setMdInput(INITIAL_MARKDOWN)
              setSanitizeMd(true)
            } else if (tab === 'html-preview') {
              setHtmlPreviewInput(HTML_PREVIEW_SNIPPETS[0]!.html)
              setHtmlPreviewMode('sanitized-dom')
            } else if (tab === 'wysiwyg') {
              resetWysiwyg()
            } else if (tab === 'html-to-md') {
              setConvHtmlInput(
                '<h1>Security Audit</h1>\n<p>Check <strong>all inputs</strong> and <a href="https://owasp.org">OWASP guides</a>.</p>\n<ul><li>Sanitize HTML</li><li>Validate URLs</li></ul>',
              )
              setConvMdInput('# Markdown Note\n\nConvert **Markdown** cleanly into sanitized HTML.')
            } else if (tab === 'entities') {
              setEntityInput('<script>alert("XSS & Security")</script>')
              setEncodeNonAscii(false)
            } else {
              setRawHtmlInput(
                '<h2>User Bio</h2>\n<p onclick="alert(1)">Hello world!</p>\n<script>fetch("/steal")</script>\n<a href="javascript:alert(1)">Click</a>',
              )
            }
          }}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {/* 1. Extended Markdown Editor & Live Preview */}
      {tab === 'markdown' && (
        <div className="space-y-4">
          {/* Toolbar + View Controls */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {[
                { label: 'H1', onClick: () => applyMarkdownLinePrefix('# ', 'Heading 1') },
                { label: 'H2', onClick: () => applyMarkdownLinePrefix('## ', 'Heading 2') },
                { label: 'H3', onClick: () => applyMarkdownLinePrefix('### ', 'Heading 3') },
                { label: 'B', onClick: () => applyMarkdownWrap('**', '**', 'bold text') },
                { label: 'I', onClick: () => applyMarkdownWrap('*', '*', 'italic text') },
                { label: 'S̶', onClick: () => applyMarkdownWrap('~~', '~~', 'strikethrough') },
                { label: 'Code', onClick: () => applyMarkdownWrap('`', '`', 'inlineCode') },
                { label: 'Code Block', onClick: () => insertMarkdownBlock('```ts\nconst ok = true\n```') },
                { label: 'Quote', onClick: () => applyMarkdownLinePrefix('> ', 'Blockquote') },
                { label: '• List', onClick: () => applyMarkdownLinePrefix('- ', 'List item') },
                { label: '1. List', onClick: () => applyMarkdownLinePrefix('1. ', 'Ordered item') },
                { label: '☑ Task', onClick: () => applyMarkdownLinePrefix('- [ ] ', 'Task item') },
                { label: 'Link', onClick: () => applyMarkdownWrap('[', '](https://example.com)', 'link label') },
                { label: 'Image', onClick: () => insertMarkdownBlock('![Alt text](https://via.placeholder.com/320x120)') },
                {
                  label: 'Table',
                  onClick: () => insertMarkdownBlock('| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |'),
                },
                { label: '---', onClick: () => insertMarkdownBlock('---') },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.onClick}
                  className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-semibold hover:border-emerald-500/60"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-zinc-800 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-0.5">
                  {(
                    [
                      { id: 'split', label: 'Split View' },
                      { id: 'editor', label: 'Editor Only' },
                      { id: 'preview', label: 'Preview Only' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMdViewMode(m.id)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        mdViewMode === m.id ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input type="checkbox" checked={sanitizeMd} onChange={(e) => setSanitizeMd(e.target.checked)} />
                  XSS Sanitize
                </label>

                <span className="font-mono text-[11px] text-slate-500">
                  {mdStats.words} words • {mdStats.lines} lines • {mdStats.chars} chars
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                <CopyButton text={mdInput} label="Copy .md" />
                <CopyButton text={mdResult.html} label="Copy HTML" />
                <button
                  type="button"
                  onClick={() => downloadTextFile('document.md', mdInput, 'text/markdown;charset=utf-8')}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 font-semibold hover:border-emerald-500"
                >
                  Download .md
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile('document.html', mdResult.html, 'text/html;charset=utf-8')}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 font-semibold hover:border-emerald-500"
                >
                  Download .html
                </button>
              </div>
            </div>
          </div>

          <div className={`grid gap-4 ${mdViewMode === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
            {mdViewMode !== 'preview' && (
              <div className="space-y-1.5 min-w-0">
                <span className="text-xs font-bold uppercase text-slate-500">Markdown Input</span>
                <textarea
                  ref={mdTextareaRef}
                  rows={18}
                  value={mdInput}
                  onChange={(e) => setMdInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs leading-relaxed"
                />
              </div>
            )}

            {mdViewMode !== 'editor' && (
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setMdOutputTab('rendered')}
                      className={`font-bold uppercase ${
                        mdOutputTab === 'rendered'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      Rendered Preview
                    </button>
                    <span className="text-slate-300 dark:text-zinc-700">|</span>
                    <button
                      type="button"
                      onClick={() => setMdOutputTab('html-source')}
                      className={`font-bold uppercase ${
                        mdOutputTab === 'html-source'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      HTML Source
                    </button>
                  </div>
                </div>

                {mdOutputTab === 'rendered' ? (
                  <div
                    className={`min-h-[26rem] max-h-[36rem] overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 text-sm text-slate-800 dark:text-zinc-200 ${markdownPreviewStyles}`}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtmlSafe(mdResult.html).sanitized }}
                  />
                ) : (
                  <pre className="h-[26rem] overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400 whitespace-pre-wrap break-all">
                    {mdResult.html}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. HTML Live Preview */}
      {tab === 'html-preview' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold uppercase text-slate-500 mr-1">Presets:</span>
              {HTML_PREVIEW_SNIPPETS.map((sn) => (
                <button
                  key={sn.label}
                  type="button"
                  onClick={() => {
                    setHtmlPreviewInput(sn.html)
                    setInsistUnsafeHtml(false)
                  }}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-semibold hover:border-emerald-500"
                >
                  {sn.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={htmlPreviewMode}
                onChange={(e) => setHtmlPreviewMode(e.target.value as 'sanitized-dom' | 'sandboxed-iframe')}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-semibold"
              >
                <option value="sanitized-dom">Sanitized DOM Preview (Strips Scripts/Events)</option>
                <option value="sandboxed-iframe">Sandboxed Iframe (Preserves &lt;style&gt;, Zero Script Exec)</option>
              </select>
              <CopyButton text={htmlPreviewInput} label="Copy HTML" />
              <button
                type="button"
                onClick={() => downloadTextFile('preview.html', htmlPreviewInput, 'text/html;charset=utf-8')}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 font-semibold hover:border-emerald-500"
              >
                Download .html
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2 min-w-0">
              <span className="text-xs font-bold uppercase text-slate-500">HTML / Inline SVG Source Input</span>
              <textarea
                rows={14}
                value={htmlPreviewInput}
                onChange={(e) => {
                  setHtmlPreviewInput(e.target.value)
                  setInsistUnsafeHtml(false)
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Rendered Preview ({htmlPreviewMode === 'sandboxed-iframe' ? 'iframe sandbox=""' : 'Safe DOM allowlist'})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConvHtmlInput(htmlPreviewInput)
                    setConvDirection('html-to-md')
                    setTab('html-to-md')
                  }}
                  className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Convert to Markdown →
                </button>
              </div>

              {htmlPreviewMode === 'sandboxed-iframe' && htmlPreviewSanitized.removedWarnings.length > 0 && !insistUnsafeHtml ? (
                <div className="h-80 flex flex-col justify-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-xs text-amber-900 dark:text-amber-200">
                  <div className="font-bold text-sm">⚠️ Security Warning: Unsafe HTML/SVG Detected</div>
                  <p>
                    This markup contains active or disallowed vectors that were stripped by the Safe Preview:
                  </p>
                  <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                    {htmlPreviewSanitized.removedWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setHtmlPreviewMode('sanitized-dom')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
                    >
                      Use Safe Sanitized Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => setInsistUnsafeHtml(true)}
                      className="rounded-lg border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20"
                    >
                      I Insist — Render Original Preview Anyway
                    </button>
                  </div>
                </div>
              ) : htmlPreviewMode === 'sandboxed-iframe' ? (
                <div className="space-y-2">
                  {insistUnsafeHtml && htmlPreviewSanitized.removedWarnings.length > 0 && (
                    <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      🚨 Force-rendering unverified original markup inside an isolated <code>sandbox=&quot;&quot;</code> frame as requested. Do NOT deploy raw unsanitized markup to production!
                    </div>
                  )}
                  <iframe
                    title="Sandboxed HTML Live Preview"
                    sandbox=""
                    srcDoc={htmlPreviewInput}
                    className="h-80 w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white"
                  />
                </div>
              ) : (
                <div
                  className={`h-80 overflow-auto rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 text-sm ${markdownPreviewStyles}`}
                  dangerouslySetInnerHTML={{ __html: htmlPreviewSanitized.sanitized }}
                />
              )}
            </div>
          </div>

          {htmlPreviewSanitized.removedWarnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-2">
              <div className="space-y-1">
                {htmlPreviewSanitized.removedWarnings.map((w, idx) => (
                  <div key={idx}>🛡️ {w}</div>
                ))}
              </div>
              {htmlPreviewMode === 'sanitized-dom' && (
                <button
                  type="button"
                  onClick={() => setHtmlPreviewMode('sandboxed-iframe')}
                  className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold hover:bg-amber-500/20"
                >
                  Inspect Unsanitized Original in Isolated Sandbox →
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 3. Rich HTML WYSIWYG Editor */}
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
              { label: 'Quote', cmd: 'formatBlock', val: 'BLOCKQUOTE' },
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

      {/* 4. Two-Way HTML ↔ Markdown Converter */}
      {tab === 'html-to-md' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3 text-xs">
            <div className="flex rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-0.5">
              <button
                type="button"
                onClick={() => setConvDirection('html-to-md')}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  convDirection === 'html-to-md' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                HTML → Markdown
              </button>
              <button
                type="button"
                onClick={() => setConvDirection('md-to-html')}
                className={`rounded-md px-3 py-1.5 font-semibold transition ${
                  convDirection === 'md-to-html' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-400'
                }`}
              >
                Markdown → Safe HTML
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (convDirection === 'html-to-md') {
                    setConvMdInput(convResult.output)
                    setConvDirection('md-to-html')
                  } else {
                    setConvHtmlInput(convResult.output)
                    setConvDirection('html-to-md')
                  }
                }}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 font-semibold hover:border-emerald-500"
              >
                ⇄ Swap &amp; Flip Direction
              </button>
              <CopyButton text={convResult.output} label="Copy Output" />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-slate-500">
                {convDirection === 'html-to-md' ? 'Source HTML' : 'Source Markdown'}
              </span>
              <textarea
                rows={12}
                value={convDirection === 'html-to-md' ? convHtmlInput : convMdInput}
                onChange={(e) =>
                  convDirection === 'html-to-md'
                    ? setConvHtmlInput(e.target.value)
                    : setConvMdInput(e.target.value)
                }
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-slate-500">
                {convDirection === 'html-to-md' ? 'Converted Markdown' : 'Converted Safe HTML'}
              </span>
              <textarea
                readOnly
                rows={12}
                value={convResult.output}
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400"
              />
            </div>
          </div>

          {convResult.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
              {convResult.warnings.map((w, idx) => (
                <div key={idx}>🛡️ {w}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. HTML Entities Codec */}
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

      {/* 6. HTML XSS Sanitizer */}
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
