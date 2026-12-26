import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'

function encodeUtf8Base64(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function decodeUtf8Base64(b64: string): string {
  const bin = atob(b64.trim())
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

const HTTP_AUTH_META_TABS = ['auth', 'meta'] as const

export default function HttpAuthMetaTool() {
  const [tab, setTab] = useTabParam(HTTP_AUTH_META_TABS, 'auth')

  // Basic Auth
  const [username, setUsername] = useState('api-client')
  const [password, setPassword] = useState('s3cr3t-token')
  const [headerToDecode, setHeaderToDecode] = useState('Authorization: Basic YXBpLWNsaWVudDpzM2NyM3QtdG9rZW4=')

  // Open Graph & Security Meta Tags
  const [title, setTitle] = useState('Secure Toolkit')
  const [description, setDescription] = useState('Privacy-first developer security laboratory.')
  const [url, setUrl] = useState('https://example.com')
  const [image, setImage] = useState('https://example.com/preview.png')
  const [twitterCard, setTwitterCard] = useState('summary_large_image')
  const [includeSecurityMeta, setIncludeSecurityMeta] = useState(true)

  const authHeader = useMemo(() => {
    const token = encodeUtf8Base64(`${username}:${password}`)
    return `Authorization: Basic ${token}`
  }, [username, password])

  const decodedAuth = useMemo(() => {
    try {
      const token = headerToDecode.replace(/^authorization:\s*/i, '').replace(/^basic\s+/i, '').trim()
      if (!token) return { ok: true as const, user: '', pass: '' }
      const decoded = decodeUtf8Base64(token)
      const idx = decoded.indexOf(':')
      if (idx === -1) return { ok: false as const, err: 'Decoded payload does not contain ":" separator' }
      return { ok: true as const, user: decoded.slice(0, idx), pass: decoded.slice(idx + 1) }
    } catch {
      return { ok: false as const, err: 'Invalid Base64 Basic Auth header' }
    }
  }, [headerToDecode])

  const metaOutput = useMemo(() => {
    const escapeAttr = (v: string) => v.replace(/"/g, '&quot;')
    const lines = [
      `<!-- Open Graph / Social Meta -->`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:title" content="${escapeAttr(title)}" />`,
      `<meta property="og:description" content="${escapeAttr(description)}" />`,
      `<meta property="og:url" content="${escapeAttr(url)}" />`,
      `<meta property="og:image" content="${escapeAttr(image)}" />`,
      `<meta name="twitter:card" content="${escapeAttr(twitterCard)}" />`,
      `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
      `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    ]
    if (includeSecurityMeta) {
      lines.push(
        ``,
        `<!-- Recommended Security Meta Tags -->`,
        `<meta name="referrer" content="strict-origin-when-cross-origin" />`,
        `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; object-src 'none'; base-uri 'self';" />`,
      )
    }
    return lines.join('\n')
  }, [title, description, url, image, twitterCard, includeSecurityMeta])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🪪</span>
          <span>Basic Auth &amp; Security Meta Tag Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Build and decode HTTP Basic Authentication headers and generate Open Graph + CSP/Referrer security meta tags.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
        <div className="flex gap-4">
          {[
            { id: 'auth', label: 'HTTP Basic Auth Header' },
            { id: 'meta', label: 'Open Graph & Security Meta Tags' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'auth' | 'meta')}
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
            if (tab === 'auth') {
              setUsername('api-client')
              setPassword('s3cr3t-token')
              setHeaderToDecode('Authorization: Basic YXBpLWNsaWVudDpzM2NyM3QtdG9rZW4=')
            } else {
              setTitle('Secure Toolkit')
              setDescription('Privacy-first developer security laboratory.')
              setUrl('https://example.com')
              setImage('https://example.com/preview.png')
              setTwitterCard('summary_large_image')
              setIncludeSecurityMeta(true)
            }
          }}
          className="mb-2 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset {tab === 'auth' ? 'Auth' : 'Meta'}
        </button>
      </div>

      {tab === 'auth' ? (
        <div className="space-y-6">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            ⚠️ <strong>Security Note:</strong> HTTP Basic Auth uses reversible Base64 encoding, not encryption. Always enforce HTTPS/TLS when transmitting Basic credentials.
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase text-slate-500">Encode Basic Auth Header</h2>
              <div className="space-y-2">
                <label className="block text-xs font-semibold">Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-semibold">Password / Token</label>
                <input
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3">
                <span className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">{authHeader}</span>
                <CopyButton text={authHeader} />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase text-slate-500">Decode Basic Auth Header</h2>
              <textarea
                rows={3}
                value={headerToDecode}
                onChange={(e) => setHeaderToDecode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
              />
              {decodedAuth.ok ? (
                <div className="space-y-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs">
                  <div>Username: <strong className="text-emerald-600 dark:text-emerald-400">{decodedAuth.user || '—'}</strong></div>
                  <div>Password: <strong className="text-emerald-600 dark:text-emerald-400">{decodedAuth.pass || '—'}</strong></div>
                </div>
              ) : (
                <div className="text-xs text-red-500">{decodedAuth.err}</div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            {[
              { label: 'Title', value: title, set: setTitle },
              { label: 'Description', value: description, set: setDescription },
              { label: 'Canonical URL', value: url, set: setUrl },
              { label: 'Preview Image URL', value: image, set: setImage },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-xs font-semibold mb-1">{f.label}</label>
                <input
                  type="text"
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-sm"
                />
              </div>
            ))}
            <div className="flex items-center justify-between pt-2">
              <label className="text-xs font-semibold flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSecurityMeta}
                  onChange={(e) => setIncludeSecurityMeta(e.target.checked)}
                />
                Include CSP &amp; Referrer-Policy security tags
              </label>
              <select
                value={twitterCard}
                onChange={(e) => setTwitterCard(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 text-xs"
              >
                <option value="summary_large_image">summary_large_image</option>
                <option value="summary">summary</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Generated HTML Head Tags</span>
              <CopyButton text={metaOutput} label="Copy HTML" />
            </div>
            <pre className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
              {metaOutput}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
