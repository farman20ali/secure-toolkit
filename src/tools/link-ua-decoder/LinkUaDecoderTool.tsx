import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { decodeSafeLinkUrl, normalizeAndAuditEmail, parseUserAgent } from './link-ua-decoder.logic'

const LINK_UA_DECODER_TABS = ['safelink', 'email', 'ua'] as const

export default function LinkUaDecoderTool() {
  const [tab, setTab] = useTabParam(LINK_UA_DECODER_TABS, 'safelink')

  const [safeLinkInput, setSafeLinkInput] = useState(
    'https://nam10.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fsecurity%3Fref%3Dmail%26utm_source%3Doutlook%26fbclid%3D12345&data=abc',
  )
  const [emailInput, setEmailInput] = useState('Alice.Smith+alerts@googlemail.com')
  const [uaInput, setUaInput] = useState(
    typeof navigator !== 'undefined'
      ? navigator.userAgent
      : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
  )

  const decodedLink = useMemo(() => {
    if (!safeLinkInput.trim()) return null
    try {
      return { ok: true as const, data: decodeSafeLinkUrl(safeLinkInput) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [safeLinkInput])

  const emailResult = useMemo(() => {
    if (!emailInput.trim()) return null
    try {
      return { ok: true as const, data: normalizeAndAuditEmail(emailInput) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [emailInput])

  const uaResult = useMemo(() => parseUserAgent(uaInput), [uaInput])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧼</span>
          <span>SafeLink, Email &amp; User-Agent Decoder</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Unwrap Outlook SafeLinks / Proofpoint links, strip tracking parameters, normalize &amp; audit emails for homoglyphs, and parse User-Agent strings.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex flex-wrap gap-3">
          {[
            { id: 'safelink', label: 'SafeLink & Tracker Cleaner' },
            { id: 'email', label: 'Email Normalizer & Spoof Audit' },
            { id: 'ua', label: 'User-Agent Parser' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'safelink' | 'email' | 'ua')}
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
            if (tab === 'safelink') {
              setSafeLinkInput(
                'https://nam10.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fsecurity%3Fref%3Dmail%26utm_source%3Doutlook%26fbclid%3D12345&data=abc',
              )
            } else if (tab === 'email') {
              setEmailInput('Alice.Smith+alerts@googlemail.com')
            } else {
              setUaInput(
                typeof navigator !== 'undefined'
                  ? navigator.userAgent
                  : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
              )
            }
          }}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'safelink' && (
        <div className="space-y-4">
          <textarea
            rows={3}
            value={safeLinkInput}
            onChange={(e) => setSafeLinkInput(e.target.value)}
            placeholder="Paste Outlook SafeLink, Proofpoint URLDefense, or tracking-laden URL..."
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3.5 font-mono text-xs"
          />
          {decodedLink?.ok ? (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
              <div className="text-xs font-bold text-slate-500">
                Detected Wrapper: <span className="text-emerald-600 dark:text-emerald-400">{decodedLink.data.provider}</span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3">
                <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">
                  {decodedLink.data.cleanedUrl}
                </span>
                <CopyButton text={decodedLink.data.cleanedUrl} label="Copy Clean URL" />
              </div>
              {decodedLink.data.removedTrackingParams.length > 0 && (
                <div className="text-xs text-slate-600 dark:text-zinc-400">
                  Removed tracking params: <code>{decodedLink.data.removedTrackingParams.join(', ')}</code>
                </div>
              )}
            </div>
          ) : decodedLink ? (
            <div className="text-xs text-red-500">{decodedLink.error}</div>
          ) : null}
        </div>
      )}

      {tab === 'email' && (
        <div className="space-y-4">
          <input
            type="text"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="user.name+tag@gmail.com"
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
          />
          {emailResult?.ok ? (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3">
                <div>
                  <div className="text-[11px] text-slate-500">Canonical Normalized Address</div>
                  <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {emailResult.data.normalized}
                  </div>
                </div>
                <CopyButton text={emailResult.data.normalized} />
              </div>
              {emailResult.data.warnings.map((w, i) => (
                <div key={i} className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                  ⚠️ {w}
                </div>
              ))}
            </div>
          ) : emailResult ? (
            <div className="text-xs text-red-500">{emailResult.error}</div>
          ) : null}
        </div>
      )}

      {tab === 'ua' && (
        <div className="space-y-4">
          <textarea
            rows={3}
            value={uaInput}
            onChange={(e) => setUaInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-3.5 font-mono text-xs"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Browser / Client', value: uaResult.browser },
              { label: 'Operating System', value: uaResult.os },
              { label: 'Rendering Engine', value: uaResult.engine },
              { label: 'Device Classification', value: uaResult.deviceType },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4"
              >
                <div className="text-[11px] font-semibold text-slate-500">{item.label}</div>
                <div className="mt-1 font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
