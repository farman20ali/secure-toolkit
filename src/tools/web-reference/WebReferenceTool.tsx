import { useEffect, useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { useTabParam } from '../../lib/useTabParam'
import httpStatusesData from '../../data/http-status-codes.json'
import mimeTypesData from '../../data/mime-types.json'

interface HttpStatusEntry {
  code: number
  text: string
  category: string
  clientType: string
  note: string
}

interface MimeEntry {
  ext: string
  mime: string
  category: string
  risk?: string
}

const HTTP_STATUSES: HttpStatusEntry[] = httpStatusesData as HttpStatusEntry[]
const HTTP_CATEGORIES = ['All', ...Array.from(new Set(HTTP_STATUSES.map((s) => s.category)))]

const MIME_ENTRIES: MimeEntry[] = mimeTypesData as MimeEntry[]
const MIME_CATEGORIES = ['All', ...Array.from(new Set(MIME_ENTRIES.map((m) => m.category)))]

const WEB_REF_TABS = ['http', 'mime', 'keycode'] as const

export default function WebReferenceTool() {
  const [tab, setTab] = useTabParam(WEB_REF_TABS, 'http')
  const [query, setQuery] = useState('')
  const [httpCategory, setHttpCategory] = useState('All')
  const [mimeCategory, setMimeCategory] = useState('All')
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
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
      }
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
    return HTTP_STATUSES.filter((s) => {
      if (httpCategory !== 'All' && s.category !== httpCategory) return false
      if (!q) return true
      return (
        String(s.code).includes(q) ||
        s.text.toLowerCase().includes(q) ||
        s.note.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.clientType.toLowerCase().includes(q)
      )
    })
  }, [query, httpCategory])

  const filteredMimes = useMemo(() => {
    const q = query.trim().toLowerCase()
    return MIME_ENTRIES.filter((m) => {
      if (mimeCategory !== 'All' && m.category !== mimeCategory) return false
      if (!q) return true
      return (
        m.ext.toLowerCase().includes(q) ||
        m.mime.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        (m.risk?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [query, mimeCategory])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📚</span>
          <span>HTTP Status, MIME &amp; Keycode Reference</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          JSON-backed HTTP status codes segregated by range (<code>1xx–5xx</code>) and client type, security-annotated MIME types, and live KeyboardEvent inspector.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'http', label: `HTTP Status Codes (${HTTP_STATUSES.length})` },
          { id: 'mime', label: `MIME Types & Upload Risks (${MIME_ENTRIES.length})` },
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
        <div className="space-y-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === 'http'
                ? 'Filter by code (e.g. 429, 502), client type (REST, OAuth, Cloudflare), or description...'
                : 'Filter by extension or MIME (e.g. .webp, wasm, svg, pdf)...'
            }
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 py-2.5 text-sm"
          />

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {(tab === 'http' ? HTTP_CATEGORIES : MIME_CATEGORIES).map((cat) => {
              const active = (tab === 'http' ? httpCategory : mimeCategory) === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => (tab === 'http' ? setHttpCategory(cat) : setMimeCategory(cat))}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {tab === 'http' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredStatuses.map((s) => {
            const rangePrefix = Math.floor(s.code / 100)
            const badgeColor =
              rangePrefix === 2
                ? 'text-emerald-600 dark:text-emerald-400'
                : rangePrefix === 3
                  ? 'text-sky-600 dark:text-sky-400'
                  : rangePrefix === 4
                    ? 'text-amber-600 dark:text-amber-400'
                    : rangePrefix === 5
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-600 dark:text-zinc-300'
            return (
              <div
                key={s.code}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`font-mono text-base font-extrabold ${badgeColor}`}>
                    {s.code} {s.text}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300">
                      {s.clientType}
                    </span>
                    <span className="rounded bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-zinc-400">
                      {s.category}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400">{s.note}</p>
              </div>
            )
          })}
        </div>
      )}

      {tab === 'mime' && (
        <div className="space-y-2">
          {filteredMimes.map((m) => (
            <div
              key={`${m.ext}-${m.mime}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 px-4 py-3"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-zinc-400">
                    {m.category}
                  </span>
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
            Press any key on your keyboard to inspect its JavaScript KeyboardEvent properties (Ctrl/Cmd shortcuts pass through)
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
