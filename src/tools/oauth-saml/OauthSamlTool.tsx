import { useEffect, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  decodeSamlPayload,
  generateOAuthPkceBundle,
  type DecodedSamlSummary,
  type PkceBundle,
} from './oauth-saml.logic'

const OAUTH_SAML_TABS = ['pkce', 'saml'] as const

const SAMPLE_SAML_XML = `<samlp:Response xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion" Destination="https://app.example.com/saml/acs">
  <saml:Issuer>https://idp.example.com/metadata</saml:Issuer>
  <saml:Assertion>
    <saml:Subject>
      <saml:NameID>alice.admin@example.com</saml:NameID>
    </saml:Subject>
    <saml:Conditions NotBefore="2026-01-01T00:00:00Z" NotOnOrAfter="2099-01-01T00:00:00Z">
      <saml:AudienceRestriction>
        <saml:Audience>https://app.example.com</saml:Audience>
      </saml:AudienceRestriction>
    </saml:Conditions>
    <saml:AttributeStatement>
      <saml:Attribute Name="role"><saml:AttributeValue>security-admin</saml:AttributeValue></saml:Attribute>
    </saml:AttributeStatement>
  </saml:Assertion>
</samlp:Response>`

export default function OauthSamlTool() {
  const [tab, setTab] = useTabParam(OAUTH_SAML_TABS, 'pkce')

  // OAuth PKCE state
  const [authorizeEndpoint, setAuthorizeEndpoint] = useState('https://auth.example.com/authorize')
  const [clientId, setClientId] = useState('secure-toolkit-web')
  const [redirectUri, setRedirectUri] = useState('https://app.example.com/oauth/callback')
  const [scope, setScope] = useState('openid profile email')
  const [pkce, setPkce] = useState<PkceBundle | null>(null)
  const [pkceTick, setPkceTick] = useState(0)

  // SAML state
  const [samlInput, setSamlInput] = useState(() => btoa(SAMPLE_SAML_XML))
  const [samlSummary, setSamlSummary] = useState<DecodedSamlSummary | null>(null)
  const [samlError, setSamlError] = useState<string | null>(null)

  useEffect(() => {
    void pkceTick
    let cancelled = false
    generateOAuthPkceBundle({ authorizeEndpoint, clientId, redirectUri, scope })
      .then((res) => {
        if (!cancelled) setPkce(res)
      })
      .catch(() => {
        if (!cancelled) setPkce(null)
      })
    return () => {
      cancelled = true
    }
  }, [authorizeEndpoint, clientId, redirectUri, scope, pkceTick])

  useEffect(() => {
    let cancelled = false
    decodeSamlPayload(samlInput)
      .then((res) => {
        if (!cancelled) {
          setSamlSummary(res)
          setSamlError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSamlSummary(null)
          setSamlError(err instanceof Error ? err.message : String(err))
        }
      })
    return () => {
      cancelled = true
    }
  }, [samlInput])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🎫</span>
          <span>OAuth 2.0 PKCE &amp; SAML 2.0 Debugger</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Generate cryptographically strong OAuth 2.0 PKCE S256 verifier/challenge pairs &amp; authorization URLs, and decode/audit Base64 or Deflate SAML assertions locally.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex gap-2">
          {[
            { id: 'pkce', label: 'OAuth 2.0 PKCE & Auth URL' },
            { id: 'saml', label: 'SAML 2.0 Decoder & Audit' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof OAUTH_SAML_TABS)[number])}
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
            if (tab === 'pkce') {
              setAuthorizeEndpoint('https://auth.example.com/authorize')
              setClientId('secure-toolkit-web')
              setRedirectUri('https://app.example.com/oauth/callback')
              setScope('openid profile email')
              setPkceTick((t) => t + 1)
            } else {
              setSamlInput(btoa(SAMPLE_SAML_XML))
            }
          }}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'pkce' ? (
        <div className="space-y-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5">
          <div className="grid gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Authorization Endpoint</label>
              <input
                type="text"
                value={authorizeEndpoint}
                onChange={(e) => setAuthorizeEndpoint(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Client ID</label>
              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Redirect URI</label>
              <input
                type="text"
                value={redirectUri}
                onChange={(e) => setRedirectUri(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Scopes</label>
              <input
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setPkceTick((t) => t + 1)}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
            >
              Regenerate PKCE Secrets
            </button>
          </div>

          {pkce && (
            <div className="space-y-3">
              {[
                { label: 'code_verifier (keep secret until token exchange)', value: pkce.codeVerifier },
                { label: 'code_challenge (S256 Base64URL SHA-256)', value: pkce.codeChallengeS256 },
                { label: 'state (CSRF token) / nonce', value: `${pkce.state} | ${pkce.nonce}` },
                { label: 'Full OAuth 2.0 Authorization URL', value: pkce.authorizationUrl },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase text-slate-500">{item.label}</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                      {item.value}
                    </div>
                  </div>
                  <CopyButton text={item.value} />
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <textarea
            rows={5}
            value={samlInput}
            onChange={(e) => setSamlInput(e.target.value)}
            placeholder="Paste Base64 SAMLResponse, Deflated SSO ?SAMLRequest=... URL, or raw XML..."
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
          />

          {samlError ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600">
              {samlError}
            </div>
          ) : samlSummary ? (
            <div className="space-y-4">
              {samlSummary.warnings.map((w, i) => (
                <div key={i} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  ⚠️ {w}
                </div>
              ))}

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Root Element', value: samlSummary.rootElement },
                  { label: 'Issuer', value: samlSummary.issuer ?? '—' },
                  { label: 'Subject NameID', value: samlSummary.nameId ?? '—' },
                  { label: 'Audience', value: samlSummary.audience ?? '—' },
                  { label: 'Destination ACS', value: samlSummary.destination ?? '—' },
                  {
                    label: 'Validity Window',
                    value: `${samlSummary.notBefore ?? '?'} → ${samlSummary.notOnOrAfter ?? '?'}`,
                  },
                ].map((c) => (
                  <div key={c.label} className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3.5">
                    <div className="text-[10px] font-bold uppercase text-slate-500">{c.label}</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all mt-1">
                      {c.value}
                    </div>
                  </div>
                ))}
              </div>

              {samlSummary.attributes.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
                  <div className="text-xs font-bold uppercase text-slate-500">SAML Attributes</div>
                  {samlSummary.attributes.map((a) => (
                    <div key={a.name} className="flex flex-wrap justify-between gap-2 text-xs font-mono border-t border-slate-200 dark:border-zinc-800 pt-2">
                      <span className="font-bold">{a.name}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">{a.values.join(', ')}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Decoded SAML XML</span>
                  <CopyButton text={samlSummary.xml} label="Copy XML" />
                </div>
                <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {samlSummary.xml}
                </pre>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
