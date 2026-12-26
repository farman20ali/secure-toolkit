import { useEffect, useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { useTabParam } from '../../lib/useTabParam'
import {
  calculateIpv4Subnet,
  convertIpv4Formats,
  expandIpv4Range,
  generateIpv6Ula,
  generateMacAddress,
  lookupMacVendorLazy,
  lookupMacVendorOffline,
  type MacLookupResult,
} from './network-suite.logic'

const NETWORK_SUITE_TABS = ['subnet', 'converter', 'range', 'ipv6', 'mac'] as const

export default function NetworkSuiteTool() {
  const [tab, setTab] = useTabParam(NETWORK_SUITE_TABS, 'subnet')

  const [cidr, setCidr] = useState('192.168.10.42/24')
  const [ipv4, setIpv4] = useState('192.168.1.1')
  const [rangeStart, setRangeStart] = useState('10.0.0.1')
  const [rangeEnd, setRangeEnd] = useState('10.0.0.16')
  const [ula, setUla] = useState(() => generateIpv6Ula())
  const [macSep, setMacSep] = useState<':' | '-' | '.'>(':')
  const [generatedMacs, setGeneratedMacs] = useState<string[]>(() =>
    Array.from({ length: 5 }, () => generateMacAddress(':', true)),
  )
  const [macLookupInput, setMacLookupInput] = useState('00:50:56:AA:BB:CC')
  const [macInfo, setMacInfo] = useState<MacLookupResult>(() => lookupMacVendorOffline('00:50:56:AA:BB:CC'))
  const [ouiChunkLoaded, setOuiChunkLoaded] = useState(false)

  useEffect(() => {
    if (tab !== 'mac') return
    let cancelled = false
    lookupMacVendorLazy(macLookupInput)
      .then((res) => {
        if (!cancelled) {
          setMacInfo(res)
          setOuiChunkLoaded(true)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMacInfo(lookupMacVendorOffline(macLookupInput))
        }
      })
    return () => {
      cancelled = true
    }
  }, [tab, macLookupInput])

  const subnetRes = useMemo(() => {
    try {
      return { ok: true as const, data: calculateIpv4Subnet(cidr) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [cidr])

  const ipv4Res = useMemo(() => {
    try {
      return { ok: true as const, data: convertIpv4Formats(ipv4) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [ipv4])

  const rangeRes = useMemo(() => {
    try {
      return { ok: true as const, data: expandIpv4Range(rangeStart, rangeEnd, 1024) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [rangeStart, rangeEnd])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌐</span>
          <span>IPv4 / IPv6 &amp; MAC Network Math Suite</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          CIDR subnet calculator, IPv4 format converter, IP range expander, RFC 4193 IPv6 ULA generator, and MAC generator / offline OUI lookup.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'subnet', label: 'IPv4 Subnet / CIDR' },
          { id: 'converter', label: 'IPv4 Format Converter' },
          { id: 'range', label: 'IPv4 Range Expander' },
          { id: 'ipv6', label: 'IPv6 ULA Generator' },
          { id: 'mac', label: 'MAC Generator & OUI Lookup' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'subnet' | 'converter' | 'range' | 'ipv6' | 'mac')}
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

      {tab === 'subnet' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <input
            type="text"
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            placeholder="192.168.10.42/24"
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
          />
          {subnetRes.ok ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'Canonical CIDR', value: subnetRes.data.cidr },
                { label: 'Network Address', value: subnetRes.data.networkAddress },
                { label: 'Broadcast Address', value: subnetRes.data.broadcastAddress },
                { label: 'Subnet Mask', value: subnetRes.data.subnetMask },
                { label: 'Wildcard Mask', value: subnetRes.data.wildcardMask },
                { label: 'First Usable Host', value: subnetRes.data.firstHost },
                { label: 'Last Usable Host', value: subnetRes.data.lastHost },
                { label: 'Usable / Total', value: `${subnetRes.data.usableHosts.toLocaleString()} / ${subnetRes.data.totalAddresses.toLocaleString()}` },
                { label: 'Class / Scope', value: `Class ${subnetRes.data.ipClass} (${subnetRes.data.isPrivate ? 'Private/RFC1918' : 'Public'})` },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">{item.label}</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">{item.value}</div>
                  </div>
                  <CopyButton text={item.value} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-red-500">{subnetRes.error}</div>
          )}
        </div>
      )}

      {tab === 'converter' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <input
            type="text"
            value={ipv4}
            onChange={(e) => setIpv4(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
          />
          {ipv4Res.ok ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Dotted Decimal', value: ipv4Res.data.dotted },
                { label: '32-bit Decimal', value: ipv4Res.data.decimal },
                { label: 'Hexadecimal', value: ipv4Res.data.hex },
                { label: 'Binary', value: ipv4Res.data.binary },
                { label: 'IPv6-Mapped', value: ipv4Res.data.ipv6Mapped },
              ].map((r) => (
                <div key={r.label} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">{r.label}</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">{r.value}</div>
                  </div>
                  <CopyButton text={r.value} />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-red-500">{ipv4Res.error}</div>
          )}
        </div>
      )}

      {tab === 'range' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              placeholder="Start IP"
              className="rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
            <input
              type="text"
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
              placeholder="End IP"
              className="rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
          </div>
          {rangeRes.ok ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Expanded ({rangeRes.data.ips.length}{rangeRes.data.truncated ? ' — capped at 1024' : ''})
                </span>
                <CopyButton text={rangeRes.data.ips.join('\n')} label="Copy IPs" />
              </div>
              <textarea
                readOnly
                rows={8}
                value={rangeRes.data.ips.join('\n')}
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400"
              />
            </div>
          ) : (
            <div className="text-xs text-red-500">{rangeRes.error}</div>
          )}
        </div>
      )}

      {tab === 'ipv6' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">RFC 4193 IPv6 Unique Local Address (ULA)</span>
            <button
              type="button"
              onClick={() => setUla(generateIpv6Ula())}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
            >
              Generate New ULA
            </button>
          </div>
          {[
            { label: 'Global /48 Prefix', value: ula.prefixCidr },
            { label: 'First /64 Subnet', value: ula.firstSubnet },
            { label: 'Sample Host Address', value: ula.sampleAddress },
          ].map((r) => (
            <div key={r.label} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">{r.label}</div>
                <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">{r.value}</div>
              </div>
              <CopyButton text={r.value} />
            </div>
          ))}
        </div>
      )}

      {tab === 'mac' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Locally Administered MAC Generator</span>
              <div className="flex gap-2">
                <select
                  value={macSep}
                  onChange={(e) => {
                    const s = e.target.value as ':' | '-' | '.'
                    setMacSep(s)
                    setGeneratedMacs(Array.from({ length: 5 }, () => generateMacAddress(s, true)))
                  }}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-1 text-xs font-mono"
                >
                  <option value=":">:</option>
                  <option value="-">-</option>
                  <option value=".">.</option>
                </select>
                <button
                  type="button"
                  onClick={() => setGeneratedMacs(Array.from({ length: 5 }, () => generateMacAddress(macSep, true)))}
                  className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                >
                  Regenerate
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {generatedMacs.map((m, i) => (
                <div key={`${m}-${i}`} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-xs">
                  <span className="text-emerald-600 dark:text-emerald-400">{m}</span>
                  <CopyButton text={m} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase text-slate-500">MAC Address OUI Lookup (Offline)</div>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                {ouiChunkLoaded ? 'Extended OUI table loaded' : 'Loading extended table…'}
              </span>
            </div>
            <input
              type="text"
              value={macLookupInput}
              onChange={(e) => setMacLookupInput(e.target.value)}
              placeholder="00:50:56:AA:BB:CC"
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-sm"
            />
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-1.5 text-xs font-mono">
              <div>Normalized: <strong>{macInfo.normalized || '—'}</strong></div>
              <div>OUI Prefix: <strong>{macInfo.oui || '—'}</strong></div>
              <div>Vendor: <strong className="text-emerald-600 dark:text-emerald-400">{macInfo.vendor}</strong></div>
              {macInfo.valid && (
                <div className="text-slate-500">
                  Type: {macInfo.isMulticast ? 'Multicast' : 'Unicast'} •{' '}
                  {macInfo.isLocallyAdministered ? 'Locally Administered (LAA)' : 'Universally Administered (UAA)'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
