import { useState } from 'react'
import { isTauriDesktop } from '../../lib/runtime'
import { CopyButton } from '../../components/CopyButton'

interface DnsResult {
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

export default function NetworkDiagnosticsTool() {
  const [host, setHost] = useState('example.com')
  const [port, setPort] = useState(443)
  const [dnsLoading, setDnsLoading] = useState(false)
  const [portLoading, setPortLoading] = useState(false)
  const [dnsResult, setDnsResult] = useState<DnsResult | null>(null)
  const [portResult, setPortResult] = useState<PortCheckResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inDesktop = isTauriDesktop()

  const runDnsLookup = async () => {
    setError(null)
    setDnsLoading(true)
    try {
      if (inDesktop) {
        const { invoke } = await import('@tauri-apps/api/core')
        const res = await invoke<DnsResult>('dns_lookup', { hostname: host.trim() })
        setDnsResult(res)
      } else {
        const resp = await fetch(`/api/net/dns?host=${encodeURIComponent(host.trim())}`)
        const data = await resp.json()
        if (!resp.ok || !data.success) throw new Error(data.error || 'Relay DNS lookup failed')
        setDnsResult({ hostname: data.hostname, addresses: data.addresses })
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message} (Ensure 'npm run relay' is running or use the Tauri Desktop app)`
          : String(e),
      )
    } finally {
      setDnsLoading(false)
    }
  }

  const runPortCheck = async () => {
    setError(null)
    setPortLoading(true)
    try {
      if (inDesktop) {
        const { invoke } = await import('@tauri-apps/api/core')
        const res = await invoke<PortCheckResult>('check_tcp_port', { host: host.trim(), port })
        setPortResult(res)
      } else {
        const resp = await fetch('/api/net/port-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ host: host.trim(), port }),
        })
        const data = await resp.json()
        if (!resp.ok || !data.success) throw new Error(data.error || 'Relay port check failed')
        setPortResult(data)
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? `${e.message} (Ensure 'npm run relay' is running or use the Tauri Desktop app)`
          : String(e),
      )
    } finally {
      setPortLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📡</span>
          <span>Live DNS &amp; TCP Port Diagnostics</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Resolve hostnames via system DNS and test raw TCP port reachability through Tauri Desktop native sockets or the local Node relay.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Target Hostname / IP</label>
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="example.com or 127.0.0.1"
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">TCP Port</label>
            <input
              type="number"
              min={1}
              max={65535}
              value={port}
              onChange={(e) => setPort(Math.max(1, Math.min(65535, Number(e.target.value) || 80)))}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={runDnsLookup}
            disabled={dnsLoading || !host.trim()}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white disabled:opacity-40"
          >
            {dnsLoading ? 'Resolving...' : 'Run DNS Lookup'}
          </button>
          <button
            type="button"
            onClick={runPortCheck}
            disabled={portLoading || !host.trim()}
            className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 disabled:opacity-40"
          >
            {portLoading ? 'Probing TCP...' : `Test TCP Port ${port}`}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {dnsResult && (
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">DNS Records ({dnsResult.hostname})</span>
                <CopyButton text={dnsResult.addresses.join('\n')} />
              </div>
              {dnsResult.addresses.length === 0 ? (
                <div className="text-xs text-slate-500">No A/AAAA addresses resolved.</div>
              ) : (
                dnsResult.addresses.map((addr) => (
                  <div key={addr} className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {addr}
                  </div>
                ))
              )}
            </div>
          )}

          {portResult && (
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-1 font-mono text-xs">
              <div className="text-xs font-bold uppercase text-slate-500">TCP Reachability</div>
              <div className={portResult.open ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-red-500 font-bold'}>
                {portResult.open ? `✅ Port ${portResult.port} OPEN (${portResult.latencyMs} ms)` : `❌ Port ${portResult.port} CLOSED / FILTERED`}
              </div>
              {portResult.error && <div className="text-slate-500">{portResult.error}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
