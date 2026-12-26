import { useState } from 'react'
import { isTauriDesktop } from '../../lib/runtime'
import { CopyButton } from '../../components/CopyButton'
import {
  DNS_RECORD_TYPES,
  queryPublicDohResolver,
  type DnsLookupBatch,
  type DnsRecordType,
  type DnsResolverId,
} from './network-diagnostics.logic'

interface SystemDnsResult {
  hostname: string
  addresses: string[]
}

interface PortCheckResult {
  host: string
  port: number
  open: boolean
  latencyMs: number
  error?: string
}

function isLocalDevHost(): boolean {
  if (typeof window === 'undefined') return false
  const h = window.location.hostname
  return h === 'localhost' || h === '127.0.0.1' || h === '::1'
}

export default function NetworkDiagnosticsTool() {
  const [host, setHost] = useState('example.com')
  const [recordType, setRecordType] = useState<DnsRecordType>('A')
  const [resolver, setResolver] = useState<DnsResolverId>('cloudflare')
  const [port, setPort] = useState(443)
  const [relayToken, setRelayToken] = useState(() => sessionStorage.getItem('secure_toolkit_relay_token') ?? '')

  const [dnsLoading, setDnsLoading] = useState(false)
  const [portLoading, setPortLoading] = useState(false)
  const [dohResults, setDohResults] = useState<DnsLookupBatch[]>([])
  const [portResult, setPortResult] = useState<PortCheckResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const inDesktop = isTauriDesktop()
  const localDev = isLocalDevHost()
  const systemBackendAvailable = inDesktop || localDev

  const runDnsLookup = async () => {
    const cleanHost = host.trim()
    if (!cleanHost) return
    setError(null)
    setDnsLoading(true)
    setDohResults([])

    try {
      if (resolver === 'system') {
        if (!systemBackendAvailable) {
          throw new Error(
            'System OS DNS requires the Tauri Desktop app or local Node relay. Choose Cloudflare, Google, or Quad9 DoH above to query directly without any relay or API key!',
          )
        }
        const started = performance.now()
        if (inDesktop) {
          const { invoke } = await import('@tauri-apps/api/core')
          const res = await invoke<SystemDnsResult>('dns_lookup', { hostname: cleanHost })
          setDohResults([
            {
              providerLabel: 'System OS DNS (Native Desktop)',
              endpoint: 'tauri://dns_lookup',
              statusText: 'NOERROR',
              latencyMs: Math.round(performance.now() - started),
              records: res.addresses.map((addr) => ({
                name: res.hostname,
                typeName: addr.includes(':') ? 'AAAA' : 'A',
                ttl: 0,
                data: addr,
              })),
            },
          ])
        } else {
          const headers: Record<string, string> = {}
          if (relayToken.trim()) headers.Authorization = `Bearer ${relayToken.trim()}`
          const resp = await fetch(`/api/net/dns?host=${encodeURIComponent(cleanHost)}`, { headers })
          const data = await resp.json()
          if (!resp.ok || !data.success) throw new Error(data.error || 'Relay DNS lookup failed')
          setDohResults([
            {
              providerLabel: 'System OS DNS (Local Relay)',
              endpoint: '/api/net/dns',
              statusText: 'NOERROR',
              latencyMs: Math.round(performance.now() - started),
              records: (data.addresses as string[]).map((addr) => ({
                name: data.hostname as string,
                typeName: addr.includes(':') ? 'AAAA' : 'A',
                ttl: 0,
                data: addr,
              })),
            },
          ])
        }
        return
      }

      if (resolver === 'all-doh') {
        const batches = await Promise.all([
          queryPublicDohResolver('cloudflare', cleanHost, recordType),
          queryPublicDohResolver('google', cleanHost, recordType),
          queryPublicDohResolver('quad9', cleanHost, recordType),
        ])
        setDohResults(batches)
        return
      }

      const batch = await queryPublicDohResolver(resolver, cleanHost, recordType)
      setDohResults([batch])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setDnsLoading(false)
    }
  }

  const runPortCheck = async () => {
    if (!systemBackendAvailable) return
    setError(null)
    setPortLoading(true)
    try {
      if (inDesktop) {
        const { invoke } = await import('@tauri-apps/api/core')
        const res = await invoke<PortCheckResult>('check_tcp_port', { host: host.trim(), port })
        setPortResult(res)
      } else {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (relayToken.trim()) headers.Authorization = `Bearer ${relayToken.trim()}`
        const resp = await fetch('/api/net/port-check', {
          method: 'POST',
          headers,
          body: JSON.stringify({ host: host.trim(), port }),
        })
        const data = await resp.json()
        if (!resp.ok || !data.success) throw new Error(data.error || 'Relay port check failed')
        setPortResult(data)
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message} (Ensure 'npm run relay' is running with the Relay Access Token, or use the Tauri Desktop app)`
          : String(e),
      )
    } finally {
      setPortLoading(false)
    }
  }

  const resetAll = () => {
    setHost('example.com')
    setRecordType('A')
    setResolver('cloudflare')
    setPort(443)
    setDohResults([])
    setPortResult(null)
    setError(null)
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📡</span>
          <span>Live DNS (Cloudflare / Google / Quad9 / System) &amp; Port Diagnostics</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Resolve DNS records directly in your browser using <strong>key-free DNS-over-HTTPS (DoH)</strong> via Cloudflare, Google, or Quad9 with zero relay required — or switch to System DNS &amp; TCP Port testing via Desktop/Relay.
        </p>
      </header>

      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs text-sky-900 dark:text-sky-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong>Public DoH Mode:</strong> Queries <strong>Cloudflare</strong>, <strong>Google</strong>, or <strong>Quad9</strong> over HTTPS directly from the browser with <strong>no API key &amp; no relay</strong> (sends target hostname to the chosen resolver).
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="rounded-lg border border-sky-500/40 bg-white/60 dark:bg-zinc-900 px-3 py-1 font-semibold text-slate-700 dark:text-zinc-200 hover:border-emerald-500"
        >
          ↺ Reset
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold mb-1">Target Hostname / Domain</label>
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="example.com or api.github.com"
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">DNS Resolver Provider</label>
            <select
              value={resolver}
              onChange={(e) => setResolver(e.target.value as DnsResolverId)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
            >
              <option value="cloudflare">Cloudflare 1.1.1.1 (DoH — No Key)</option>
              <option value="google">Google 8.8.8.8 (DoH — No Key)</option>
              <option value="quad9">Quad9 9.9.9.9 Security (DoH — No Key)</option>
              <option value="all-doh">Compare All Public DoH Resolvers</option>
              <option value="system">System OS DNS ({systemBackendAvailable ? 'Available' : 'Needs Desktop/Relay'})</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Record Type</label>
            <select
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as DnsRecordType)}
              disabled={resolver === 'system'}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs font-semibold disabled:opacity-50"
            >
              {DNS_RECORD_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 items-end">
          <div>
            <label className="block text-xs font-semibold mb-1">
              TCP Port <span className="font-normal text-slate-400">(Desktop/Relay only)</span>
            </label>
            <input
              type="number"
              min={1}
              max={65535}
              value={port}
              onChange={(e) => setPort(Math.max(1, Math.min(65535, Number(e.target.value) || 80)))}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
          </div>

          {!inDesktop && localDev && (
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">
                Optional Relay Token <span className="font-normal text-slate-500">(only needed for System DNS or TCP Port Probe)</span>
              </label>
              <input
                type="password"
                value={relayToken}
                onChange={(e) => {
                  setRelayToken(e.target.value)
                  sessionStorage.setItem('secure_toolkit_relay_token', e.target.value)
                }}
                placeholder="Paste Relay Token only for System DNS / TCP..."
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-xs"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={runDnsLookup}
            disabled={dnsLoading || !host.trim()}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {dnsLoading ? 'Resolving...' : 'Run DNS Lookup'}
          </button>
          <button
            type="button"
            onClick={runPortCheck}
            disabled={!systemBackendAvailable || portLoading || !host.trim()}
            title={
              systemBackendAvailable
                ? 'Probe raw TCP socket reachability'
                : 'Browsers cannot open raw TCP sockets; requires Tauri Desktop or local Node relay'
            }
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {portLoading ? 'Probing TCP...' : `Test TCP Port ${port}`}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {dohResults.length > 0 && (
          <div className={`grid gap-4 ${dohResults.length > 1 ? 'md:grid-cols-3' : 'grid-cols-1'}`}>
            {dohResults.map((batch) => (
              <div
                key={batch.providerLabel}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-2.5 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-zinc-100">{batch.providerLabel}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {batch.statusText} • {batch.latencyMs} ms
                    </div>
                  </div>
                  {batch.records.length > 0 && (
                    <CopyButton text={batch.records.map((r) => `${r.typeName}\t${r.ttl}s\t${r.data}`).join('\n')} />
                  )}
                </div>

                {batch.error ? (
                  <div className="text-xs text-rose-500">{batch.error}</div>
                ) : batch.records.length === 0 ? (
                  <div className="text-xs text-slate-500">No {recordType} records returned ({batch.statusText}).</div>
                ) : (
                  <div className="space-y-1.5">
                    {batch.records.map((r, idx) => (
                      <div
                        key={`${r.typeName}-${r.data}-${idx}`}
                        className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 font-mono text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="inline-block rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mr-2">
                            {r.typeName}
                          </span>
                          <span className="font-bold text-slate-800 dark:text-zinc-100 break-all">{r.data}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 shrink-0">TTL {r.ttl}s</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {portResult && (
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-1 font-mono text-xs min-w-0">
            <div className="text-xs font-bold uppercase text-slate-500">TCP Reachability ({portResult.host}:{portResult.port})</div>
            <div className={portResult.open ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-red-500 font-bold'}>
              {portResult.open ? `✅ Port ${portResult.port} OPEN (${portResult.latencyMs} ms)` : `❌ Port ${portResult.port} CLOSED / FILTERED`}
            </div>
            {portResult.error && <div className="text-slate-500 break-all">{portResult.error}</div>}
          </div>
        )}
      </div>
    </div>
  )
}
