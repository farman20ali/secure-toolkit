import { useEffect, useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  auditHttpSecurityHeaders,
  generateCodeFromCurl,
  parseCurlCommand,
  signAndVerifyWebhook,
  type WebhookProvider,
} from './api-security.logic'

const API_SECURITY_TABS = ['curl', 'webhook', 'headers-csp'] as const

const DEFAULT_CURL = `curl -X POST https://api.example.com/v1/tokens \\
  -H "Authorization: Bearer sk_test_demo_12345" \\
  -H "Content-Type: application/json" \\
  -d '{"scope":"read:metrics","ttl":3600}'`

const DEFAULT_HEADERS = `Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin`

export default function ApiSecurityTool() {
  const [tab, setTab] = useTabParam(API_SECURITY_TABS, 'curl')

  // Tab 1: cURL Converter
  const [curlInput, setCurlInput] = useState(DEFAULT_CURL)
  const [targetLang, setTargetLang] = useState<'fetch' | 'python' | 'go'>('fetch')

  // Tab 2: Webhook HMAC Debugger
  const [provider, setProvider] = useState<WebhookProvider>('github')
  const [secret, setSecret] = useState('whsec_local_test_secret')
  const [timestamp, setTimestamp] = useState(() => String(Math.floor(Date.now() / 1000)))
  const [payload, setPayload] = useState('{"event":"invoice.paid","id":"evt_12345"}')
  const [candidateHeader, setCandidateHeader] = useState('')
  const [webhookRes, setWebhookRes] = useState<{
    headerName: string
    generatedHeader: string
    rawHex: string
    verified: boolean | null
    signedPayloadPreview: string
  } | null>(null)

  // Tab 3: Security Headers & CSP Builder
  const [rawHeaders, setRawHeaders] = useState(DEFAULT_HEADERS)
  const [cspDefaultSrc, setCspDefaultSrc] = useState("'self'")
  const [cspScriptSrc, setCspScriptSrc] = useState("'self'")
  const [cspImgSrc, setCspImgSrc] = useState("'self' data: https:")
  const [cspConnectSrc, setCspConnectSrc] = useState("'self'")
  const [cspFrameAncestors, setCspFrameAncestors] = useState("'none'")
  const [cspObjectNone, setCspObjectNone] = useState(true)

  const curlParsed = useMemo(() => {
    try {
      const parsed = parseCurlCommand(curlInput)
      return { ok: true as const, parsed, code: generateCodeFromCurl(parsed, targetLang) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [curlInput, targetLang])

  useEffect(() => {
    if (tab !== 'webhook') return
    let cancelled = false
    signAndVerifyWebhook({ provider, secret, payload, timestamp, candidateHeader })
      .then((res) => {
        if (!cancelled) setWebhookRes(res)
      })
      .catch(() => {
        if (!cancelled) setWebhookRes(null)
      })
    return () => {
      cancelled = true
    }
  }, [tab, provider, secret, payload, timestamp, candidateHeader])

  const headerAudit = useMemo(() => auditHttpSecurityHeaders(rawHeaders), [rawHeaders])

  const builtCsp = useMemo(() => {
    const directives = [
      `default-src ${cspDefaultSrc}`,
      `script-src ${cspScriptSrc}`,
      `img-src ${cspImgSrc}`,
      `connect-src ${cspConnectSrc}`,
      `frame-ancestors ${cspFrameAncestors}`,
      ...(cspObjectNone ? [`object-src 'none'`] : []),
      `base-uri 'self'`,
    ]
    return `Content-Security-Policy: ${directives.join('; ')}`
  }, [cspDefaultSrc, cspScriptSrc, cspImgSrc, cspConnectSrc, cspFrameAncestors, cspObjectNone])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🛡️</span>
          <span>cURL, Webhook HMAC &amp; Security Header / CSP Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert <code>cURL</code> to JavaScript/Python/Go with secret-leak warnings, verify GitHub/Stripe/Slack webhook HMAC signatures, and audit or build Content-Security-Policy headers locally.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'curl', label: 'cURL → fetch / Python / Go' },
            { id: 'webhook', label: 'Webhook HMAC Debugger' },
            { id: 'headers-csp', label: 'Security Headers & CSP Builder' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof API_SECURITY_TABS)[number])}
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
            if (tab === 'curl') setCurlInput(DEFAULT_CURL)
            else if (tab === 'webhook') {
              setProvider('github')
              setSecret('whsec_local_test_secret')
              setPayload('{"event":"invoice.paid","id":"evt_12345"}')
              setCandidateHeader('')
            } else {
              setRawHeaders(DEFAULT_HEADERS)
              setCspDefaultSrc("'self'")
              setCspScriptSrc("'self'")
              setCspImgSrc("'self' data: https:")
              setCspConnectSrc("'self'")
              setCspFrameAncestors("'none'")
              setCspObjectNone(true)
            }
          }}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'curl' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-slate-500">cURL Command Input</span>
              <textarea
                rows={10}
                value={curlInput}
                onChange={(e) => setCurlInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>
            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5 text-xs">
                  {(['fetch', 'python', 'go'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setTargetLang(lang)}
                      className={`rounded-md px-2.5 py-1 font-semibold uppercase ${
                        targetLang === lang
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
                      }`}
                    >
                      {lang === 'fetch' ? 'JS fetch' : lang}
                    </button>
                  ))}
                </div>
                {curlParsed.ok && <CopyButton text={curlParsed.code} label="Copy Code" />}
              </div>
              {curlParsed.ok ? (
                <pre className="h-56 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {curlParsed.code}
                </pre>
              ) : (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-600">
                  {curlParsed.error}
                </div>
              )}
            </div>
          </div>
          {curlParsed.ok && curlParsed.parsed.warnings.map((w, i) => (
            <div key={i} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              ⚠️ {w}
            </div>
          ))}
        </div>
      )}

      {tab === 'webhook' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5">
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Provider Format</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as WebhookProvider)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-semibold"
              >
                <option value="github">GitHub (X-Hub-Signature-256)</option>
                <option value="stripe">Stripe (Stripe-Signature t=...,v1=...)</option>
                <option value="slack">Slack (X-Slack-Signature v0=...)</option>
                <option value="generic-sha256">Generic Raw HMAC-SHA256</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Signing Secret</label>
              <input
                type="text"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Unix Timestamp (Stripe / Slack)</label>
              <input
                type="text"
                value={timestamp}
                onChange={(e) => setTimestamp(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-500">Raw Webhook Request Body</label>
              <textarea
                rows={6}
                value={payload}
                onChange={(e) => setPayload(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
              />
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Verify Received Signature Header (optional)
                </label>
                <input
                  type="text"
                  value={candidateHeader}
                  onChange={(e) => setCandidateHeader(e.target.value)}
                  placeholder="Paste sha256=... or t=...,v1=... to verify..."
                  className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
                />
              </div>

              {webhookRes && (
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase text-slate-500">
                      Expected {webhookRes.headerName} (Scheme: {webhookRes.signedPayloadPreview})
                    </span>
                    <CopyButton text={webhookRes.generatedHeader} />
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                    {webhookRes.generatedHeader}
                  </div>
                  {webhookRes.verified !== null && (
                    <div className={`text-xs font-bold ${webhookRes.verified ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {webhookRes.verified ? '✅ Constant-Time Signature Match' : '❌ Signature Mismatch'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'headers-csp' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">HTTP Response Header Auditor</span>
              <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Score: {headerAudit.score}/100
              </span>
            </div>
            <textarea
              rows={7}
              value={rawHeaders}
              onChange={(e) => setRawHeaders(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
            />
            <div className="space-y-2">
              {headerAudit.findings.map((f) => (
                <div
                  key={f.header}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    f.status === 'pass'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                      : f.status === 'warn'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <div className="font-bold">{f.status === 'pass' ? '✅' : f.status === 'warn' ? '⚠️' : '❌'} {f.header}</div>
                  <div className="text-[11px] opacity-90">{f.recommendation}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Visual CSP Policy Builder</span>
              <CopyButton text={builtCsp} label="Copy CSP" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              {[
                { label: 'default-src', val: cspDefaultSrc, set: setCspDefaultSrc },
                { label: 'script-src', val: cspScriptSrc, set: setCspScriptSrc },
                { label: 'img-src', val: cspImgSrc, set: setCspImgSrc },
                { label: 'connect-src', val: cspConnectSrc, set: setCspConnectSrc },
                { label: 'frame-ancestors', val: cspFrameAncestors, set: setCspFrameAncestors },
              ].map((d) => (
                <div key={d.label}>
                  <label className="block font-mono font-semibold text-slate-500 mb-1">{d.label}</label>
                  <input
                    type="text"
                    value={d.val}
                    onChange={(e) => d.set(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
              ))}
              <label className="flex items-center gap-2 font-semibold cursor-pointer pt-5">
                <input
                  type="checkbox"
                  checked={cspObjectNone}
                  onChange={(e) => setCspObjectNone(e.target.checked)}
                />
                Enforce object-src &apos;none&apos;
              </label>
            </div>
            <pre className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400 whitespace-pre-wrap break-all">
              {builtCsp}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
