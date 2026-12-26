import { useEffect, useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { useTabParam } from '../../lib/useTabParam'

const HTTP_STATUSES: { code: number; text: string; category: string; note: string }[] = [
  { code: 200, text: 'OK', category: '2xx Success', note: 'Standard successful HTTP response.' },
  { code: 201, text: 'Created', category: '2xx Success', note: 'Resource created successfully.' },
  { code: 204, text: 'No Content', category: '2xx Success', note: 'Success with empty response body.' },
  { code: 301, text: 'Moved Permanently', category: '3xx Redirect', note: 'Permanent redirect (cached by browsers).' },
  { code: 302, text: 'Found', category: '3xx Redirect', note: 'Temporary redirect; verify target to prevent open redirects.' },
  { code: 307, text: 'Temporary Redirect', category: '3xx Redirect', note: 'Preserves HTTP method and body.' },
  { code: 308, text: 'Permanent Redirect', category: '3xx Redirect', note: 'Permanent redirect preserving HTTP method.' },
  { code: 400, text: 'Bad Request', category: '4xx Client Error', note: 'Malformed syntax or validation failure.' },
  { code: 401, text: 'Unauthorized', category: '4xx Client Error', note: 'Missing or invalid authentication credentials.' },
  { code: 403, text: 'Forbidden', category: '4xx Client Error', note: 'Authenticated or unauthenticated client lacks authorization.' },
  { code: 404, text: 'Not Found', category: '4xx Client Error', note: 'Resource does not exist (avoid leaking internal paths).' },
  { code: 405, text: 'Method Not Allowed', category: '4xx Client Error', note: 'HTTP verb not supported on endpoint.' },
  { code: 409, text: 'Conflict', category: '4xx Client Error', note: 'Request conflicts with current resource state.' },
  { code: 413, text: 'Content Too Large', category: '4xx Client Error', note: 'Payload exceeds server upload limits (DoS mitigation).' },
  { code: 415, text: 'Unsupported Media Type', category: '4xx Client Error', note: 'Rejects unexpected Content-Type headers.' },
  { code: 422, text: 'Unprocessable Content', category: '4xx Client Error', note: 'Semantic validation error on JSON/form payload.' },
  { code: 429, text: 'Too Many Requests', category: '4xx Client Error', note: 'Rate-limiting / brute-force protection triggered.' },
  { code: 451, text: 'Unavailable For Legal Reasons', category: '4xx Client Error', note: 'Access blocked due to legal demand.' },
  { code: 500, text: 'Internal Server Error', category: '5xx Server Error', note: 'Unhandled error — never expose stack traces in production.' },
  { code: 502, text: 'Bad Gateway', category: '5xx Server Error', note: 'Invalid upstream response from proxy/gateway.' },
  { code: 503, text: 'Service Unavailable', category: '5xx Server Error', note: 'Server overloaded or in maintenance.' },
  { code: 504, text: 'Gateway Timeout', category: '5xx Server Error', note: 'Upstream service failed to respond in time.' },
]

const MIME_ENTRIES: { ext: string; mime: string; risk?: string }[] = [
  { ext: '.json', mime: 'application/json' },
  { ext: '.xml', mime: 'application/xml', risk: 'Watch for XXE in XML parsers' },
  { ext: '.html / .htm', mime: 'text/html', risk: 'Executable browser context (XSS risk if user-uploaded)' },
  { ext: '.svg', mime: 'image/svg+xml', risk: 'Can embed <script> & onload handlers — sanitize or serve with CSP sandbox' },
  { ext: '.js / .mjs', mime: 'text/javascript', risk: 'Executable script' },
  { ext: '.css', mime: 'text/css' },
  { ext: '.png', mime: 'image/png' },
  { ext: '.jpg / .jpeg', mime: 'image/jpeg' },
  { ext: '.webp', mime: 'image/webp' },
  { ext: '.pdf', mime: 'application/pdf', risk: 'PDFs can contain JavaScript/actions; serve with Content-Disposition: attachment' },
  { ext: '.zip', mime: 'application/zip' },
  { ext: '.gz', mime: 'application/gzip' },
  { ext: '.csv', mime: 'text/csv', risk: 'Beware CSV formula injection (=, +, -, @)' },
  { ext: '.txt', mime: 'text/plain' },
  { ext: '.wasm', mime: 'application/wasm' },
  { ext: '.exe / .dll', mime: 'application/vnd.microsoft.portable-executable', risk: 'Executable binary — block in user uploads' },
]

const WEB_REF_TABS = ['http', 'mime', 'keycode'] as const

export default function WebReferenceTool() {
  const [tab, setTab] = useTabParam(WEB_REF_TABS, 'http')
  const [query, setQuery] = useState('')
  const [lastKey, setLastKey] = useState<{
    key: string
    code: string
    keyCode: number
    location: number
    ctrlKey: boolean
    shiftKey: boolean
    altKey: boolean
    metaKey: boolean
  } | null>(null)

  useEffect(() => {
    if (tab !== 'keycode') return
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault()
      setLastKey({
        key: e.key,
        code: e.code,
        keyCode: e.keyCode,
        location: e.location,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
      })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tab])

  const filteredStatuses = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return HTTP_STATUSES
    return HTTP_STATUSES.filter(
      (s) => String(s.code).includes(q) || s.text.toLowerCase().includes(q) || s.note.toLowerCase().includes(q),
    )
  }, [query])

  const filteredMimes = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return MIME_ENTRIES
    return MIME_ENTRIES.filter((m) => m.ext.toLowerCase().includes(q) || m.mime.toLowerCase().includes(q))
  }, [query])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📚</span>
          <span>HTTP Status, MIME &amp; Keycode Reference</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Searchable HTTP status codes with security guidance, MIME type upload risk notes, and live KeyboardEvent keycode inspector.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'http', label: 'HTTP Status Codes' },
          { id: 'mime', label: 'MIME Types & Upload Risks' },
          { id: 'keycode', label: 'Keycode Info (Live)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'http' | 'mime' | 'keycode')}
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

      {tab !== 'keycode' && (
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tab === 'http' ? 'Filter by status code (e.g. 429, unauthorized)...' : 'Filter by extension or MIME (e.g. svg, json)...'}
          className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 py-2.5 text-sm"
        />
      )}

      {tab === 'http' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredStatuses.map((s) => (
            <div
              key={s.code}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {s.code} {s.text}
                </span>
                <span className="rounded bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-zinc-400">
                  {s.category}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-400">{s.note}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'mime' && (
        <div className="space-y-2">
          {filteredMimes.map((m) => (
            <div
              key={m.ext}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 px-4 py-3"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-800 dark:text-zinc-100">{m.ext}</span>
                  <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400">{m.mime}</span>
                </div>
                {m.risk && <div className="text-[11px] text-amber-600 dark:text-amber-400">⚠️ {m.risk}</div>}
              </div>
              <CopyButton text={m.mime} label="Copy MIME" />
            </div>
          ))}
        </div>
      )}

      {tab === 'keycode' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-6 text-center space-y-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Press any key on your keyboard to inspect its JavaScript KeyboardEvent properties
          </p>
          {lastKey ? (
            <div className="space-y-4">
              <div className="inline-flex min-w-28 items-center justify-center rounded-2xl border-2 border-emerald-500/40 bg-emerald-500/10 px-6 py-4 font-mono text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {lastKey.key === ' ' ? 'Space' : lastKey.key}
              </div>
              <div className="grid gap-3 sm:grid-cols-4 text-left">
                {[
                  { label: 'event.key', val: lastKey.key },
                  { label: 'event.code', val: lastKey.code },
                  { label: 'event.keyCode (deprecated)', val: String(lastKey.keyCode) },
                  {
                    label: 'Modifiers',
                    val:
                      [
                        lastKey.ctrlKey && 'Ctrl',
                        lastKey.shiftKey && 'Shift',
                        lastKey.altKey && 'Alt',
                        lastKey.metaKey && 'Meta',
                      ]
                        .filter(Boolean)
                        .join(' + ') || 'None',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3"
                  >
                    <div className="text-[10px] uppercase text-slate-500">{item.label}</div>
                    <div className="mt-1 font-mono text-sm font-bold">{item.val}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-sm text-slate-400">Waiting for key press…</div>
          )}
        </div>
      )}
    </div>
  )
}
