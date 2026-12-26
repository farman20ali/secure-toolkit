import { useMemo, useState } from 'react'
import { isTauriDesktop } from '../../lib/runtime'
import { CopyButton } from '../../components/CopyButton'
import {
  DNS_RECORD_TYPE_GUIDES,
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
  const [needsRelayNotice, setNeedsRelayNotice] = useState(false)

  const inDesktop = isTauriDesktop()
  const localDev = isLocalDevHost()
  const systemBackendAvailable = inDesktop || localDev

  const activeRecordGuide = useMemo(
    () => DNS_RECORD_TYPE_GUIDES.find((g) => g.type === recordType) ?? DNS_RECORD_TYPE_GUIDES[0]!,
    [recordType],
  )

  const runDnsLookup = async (overrideResolver?: DnsResolverId) => {
    const cleanHost = host.trim()
    if (!cleanHost) return
    const activeResolver = overrideResolver ?? resolver
    setError(null)
    setNeedsRelayNotice(false)
    setDnsLoading(true)
    setDohResults([])

    try {
      if (activeResolver === 'system') {
        if (!systemBackendAvailable) {
          setNeedsRelayNotice(true)
          return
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
          if (!relayToken.trim()) {
            setNeedsRelayNotice(true)
            return
          }
          const resp = await fetch(`/api/net/dns?host=${encodeURIComponent(cleanHost)}`, {
            headers: { Authorization: `Bearer ${relayToken.trim()}` },
          })
          const rawText = await resp.text()
          let data: { success?: boolean; error?: string; hostname?: string; addresses?: string[] } | null = null
          try {
            data = JSON.parse(rawText)
          } catch {
            // Non-JSON 500 from Vite proxy means local relay (127.0.0.1:3001) isn't running
            setNeedsRelayNotice(true)
            return
          }
          if (!resp.ok || !data?.success) {
            throw new Error(data?.error || 'Relay DNS lookup failed')
          }
          setDohResults([
            {
              providerLabel: 'System OS DNS (Local Relay)',
              endpoint: '/api/net/dns',
              statusText: 'NOERROR',
              latencyMs: Math.round(performance.now() - started),
              records: (data.addresses ?? []).map((addr) => ({
                name: data?.hostname ?? cleanHost,
                typeName: addr.includes(':') ? 'AAAA' : 'A',
                ttl: 0,
                data: addr,
              })),
            },
          ])
        }
        return
      }

      if (activeResolver === 'all-doh') {
        const batches = await Promise.all([
          queryPublicDohResolver('cloudflare', cleanHost, recordType),
          queryPublicDohResolver('google', cleanHost, recordType),
          queryPublicDohResolver('adguard', cleanHost, recordType),
        ])
        setDohResults(batches)
        return
      }

      const batch = await queryPublicDohResolver(activeResolver, cleanHost, recordType)
      setDohResults([batch])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setDnsLoading(false)
    }
  }

  const runPortCheck = async () => {
    if (!systemBackendAvailable) {
      setNeedsRelayNotice(true)
      return
    }
    setError(null)
    setNeedsRelayNotice(false)
    setPortLoading(true)
    try {
      if (inDesktop) {
        const { invoke } = await import('@tauri-apps/api/core')
        const res = await invoke<PortCheckResult>('check_tcp_port', { host: host.trim(), port })
        setPortResult(res)
      } else {
        if (!relayToken.trim()) {
          setNeedsRelayNotice(true)
          return
        }
        const resp = await fetch('/api/net/port-check', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${relayToken.trim()}`,
          },
          body: JSON.stringify({ host: host.trim(), port }),
        })
        const rawText = await resp.text()
        let data: PortCheckResult & { success?: boolean; error?: string }
        try {
          data = JSON.parse(rawText)
        } catch {
          setNeedsRelayNotice(true)
          return
        }
        if (!resp.ok || !data.success) throw new Error(data.error || 'Relay port check failed')
        setPortResult(data)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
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
    setNeedsRelayNotice(false)
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📡</span>
          <span>Live DNS (Cloudflare / Google / AdGuard / System) &amp; Port Diagnostics</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Resolve DNS records directly in your browser using <strong>key-free DNS-over-HTTPS (DoH)</strong> via Cloudflare, Google, or AdGuard with zero relay needed — or use System OS DNS &amp; TCP Port probes via Desktop/Relay.
        </p>
      </header>

      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3.5 text-xs text-sky-900 dark:text-sky-200 flex flex-wrap items-center justify-between gap-2">
        <div>
          <strong>Public DoH Mode (Default):</strong> Queries <strong>Cloudflare (1.1.1.1)</strong>, <strong>Google (8.8.8.8)</strong>, or <strong>AdGuard</strong> over HTTPS port 443 with <strong>no API key &amp; no local relay</strong> (sends target hostname to the selected resolver).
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
              onChange={(e) => {
                setResolver(e.target.value as DnsResolverId)
                setNeedsRelayNotice(false)
                setError(null)
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
            >
              <option value="cloudflare">Cloudflare 1.1.1.1 (DoH — No Key)</option>
              <option value="google">Google 8.8.8.8 (DoH — No Key)</option>
              <option value="adguard">AdGuard Security (DoH — No Key)</option>
              <option value="quad9">Quad9 :5053 (May be firewall-blocked)</option>
              <option value="all-doh">Compare All Port-443 DoH Resolvers</option>
              <option value="system">System OS DNS (Needs Relay / Desktop)</option>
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

        {/* Record Type Explanation & Quick Picker */}
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                Selected Record {activeRecordGuide.type} ({activeRecordGuide.shortTitle}):{' '}
              </span>
              <span className="text-slate-700 dark:text-zinc-300">{activeRecordGuide.whenToChoose}</span>
            </div>
            <span className="font-mono text-[10px] text-slate-500">e.g. {activeRecordGuide.example}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-slate-500 mr-1">What to choose:</span>
            {DNS_RECORD_TYPE_GUIDES.map((g) => (
              <button
                key={g.type}
                type="button"
                title={g.whenToChoose}
                onClick={() => setRecordType(g.type)}
                className={`rounded-md border px-2 py-0.5 font-mono transition ${
                  recordType === g.type
                    ? 'border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-300 dark:border-zinc-700 hover:border-emerald-500/50 text-slate-600 dark:text-zinc-300'
                }`}
              >
                {g.type} ({g.shortTitle})
              </button>
            ))}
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
                Relay Access Token <span className="font-normal text-slate-500">(required for System OS DNS or TCP Port Probe; not needed for DoH)</span>
              </label>
              <input
                type="password"
                value={relayToken}
                onChange={(e) => {
                  setRelayToken(e.target.value)
                  sessionStorage.setItem('secure_toolkit_relay_token', e.target.value)
                }}
                placeholder="Start 'npm run relay' & paste token only for System DNS / TCP..."
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-xs"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void runDnsLookup()}
            disabled={dnsLoading || !host.trim()}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {dnsLoading ? 'Resolving...' : 'Run DNS Lookup'}
          </button>
          <button
            type="button"
            onClick={runPortCheck}
            disabled={portLoading || !host.trim()}
            title="Probe raw TCP socket reachability (requires Tauri Desktop or running npm run relay)"
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {portLoading ? 'Probing TCP...' : `Test TCP Port ${port}`}
          </button>
        </div>

        {needsRelayNotice && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2.5">
            <div className="font-bold">🔑 System-Level DNS / Raw TCP Requires Relay or Tauri Desktop</div>
            <p>
              To query your local OS resolver (e.g. corporate VPN split-DNS, <code>/etc/hosts</code>, or raw TCP ports), browsers require either the <strong>Tauri Desktop app</strong> or running the local Node relay (<code>npm run relay</code>) and pasting the printed <strong>Relay Access Token</strong> above.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setResolver('cloudflare')
                  setNeedsRelayNotice(false)
                  void runDnsLookup('cloudflare')
                }}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white"
              >
                Use Cloudflare 1.1.1.1 DoH Instead (Zero Relay / No Key)
              </button>
            </div>
          </div>
        )}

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
