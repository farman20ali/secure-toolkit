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
  splitIpv4Subnet,
  type MacLookupResult,
  type MacSeparator,
} from './network-suite.logic'

const NETWORK_SUITE_TABS = ['subnet', 'converter', 'range', 'ipv6', 'mac'] as const

export default function NetworkSuiteTool() {
  const [tab, setTab] = useTabParam(NETWORK_SUITE_TABS, 'subnet')

  const [cidr, setCidr] = useState('192.168.10.42/24')
  const [splitTargetPrefix, setSplitTargetPrefix] = useState(26)

  const [ipv4, setIpv4] = useState('192.168.1.1')
  const [rangeStart, setRangeStart] = useState('10.0.0.1')
  const [rangeEnd, setRangeEnd] = useState('10.0.0.16')

  const [ulaSeedMac, setUlaSeedMac] = useState('')
  const [ula, setUla] = useState(() => generateIpv6Ula())

  const [macSep, setMacSep] = useState<MacSeparator>(':')
  const [macQty, setMacQty] = useState(5)
  const [macUpper, setMacUpper] = useState(true)
  const [macPrefix, setMacPrefix] = useState('')
  const [generatedMacs, setGeneratedMacs] = useState<string[]>(() =>
    Array.from({ length: 5 }, () => generateMacAddress(':', true, '')),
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

  const splitRes = useMemo(() => {
    if (!subnetRes.ok) return { ok: false as const, subnets: [] as string[], error: '' }
    try {
      const target = Math.max(subnetRes.data.prefix, splitTargetPrefix)
      return { ok: true as const, subnets: splitIpv4Subnet(cidr, target, 64), error: '' }
    } catch (e) {
      return { ok: false as const, subnets: [], error: e instanceof Error ? e.message : String(e) }
    }
  }, [subnetRes, cidr, splitTargetPrefix])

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

  const regenerateMacBatch = (
    qty = macQty,
    sep: MacSeparator = macSep,
    upper = macUpper,
    prefix = macPrefix,
  ) => {
    setGeneratedMacs(Array.from({ length: qty }, () => generateMacAddress(sep, upper, prefix)))
  }

  return (
    <div className="space-y-6 min-w-0">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌐</span>
          <span>IPv4 / IPv6 &amp; MAC Network Math Suite</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          CIDR / Netmask subnet calculator &amp; splitter, IPv4 format converter, IP range-to-CIDR expander, RFC 4193 IPv6 ULA generator, and MAC generator / offline OUI lookup.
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
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-500">
                CIDR or IP / Netmask (e.g. <code>192.168.10.42/24</code> or <code>192.168.10.42/255.255.255.0</code>)
              </label>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {['192.168.10.42/24', '10.0.0.0/16', '172.16.4.12/255.255.252.0', '100.64.0.1/10'].map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setCidr(ex)}
                    className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 font-mono hover:border-emerald-500"
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={cidr}
              onChange={(e) => setCidr(e.target.value)}
              placeholder="192.168.10.42/24 or 192.168.10.42/255.255.255.0"
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
            />
            {subnetRes.ok ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { label: 'Canonical CIDR', value: subnetRes.data.cidr },
                  { label: 'Network Address', value: subnetRes.data.networkAddress },
                  { label: 'Broadcast Address', value: subnetRes.data.broadcastAddress },
                  { label: 'Subnet Mask', value: subnetRes.data.subnetMask },
                  { label: 'Binary Mask', value: subnetRes.data.subnetMaskBinary },
                  { label: 'Hex Mask', value: subnetRes.data.subnetMaskHex },
                  { label: 'Wildcard Mask', value: subnetRes.data.wildcardMask },
                  { label: 'First Usable Host', value: subnetRes.data.firstHost },
                  { label: 'Last Usable Host', value: subnetRes.data.lastHost },
                  { label: 'IP Binary', value: subnetRes.data.ipBinary },
                  {
                    label: 'Usable / Total',
                    value: `${subnetRes.data.usableHosts.toLocaleString()} / ${subnetRes.data.totalAddresses.toLocaleString()}`,
                  },
                  {
                    label: 'Class / Scope',
                    value: `Class ${subnetRes.data.ipClass} (${subnetRes.data.scopeLabel})`,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-500">{item.label}</div>
                      <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                        {item.value}
                      </div>
                    </div>
                    <CopyButton text={item.value} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-red-500">{subnetRes.error}</div>
            )}
          </div>

          {subnetRes.ok && subnetRes.data.prefix < 32 && (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs font-bold uppercase text-slate-500">
                  Subnet Splitter (Child Networks, capped at 64 rows)
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="font-semibold">Split into /{Math.max(subnetRes.data.prefix, splitTargetPrefix)}:</label>
                  <input
                    type="range"
                    min={subnetRes.data.prefix}
                    max={32}
                    value={Math.max(subnetRes.data.prefix, splitTargetPrefix)}
                    onChange={(e) => setSplitTargetPrefix(Number(e.target.value))}
                    className="accent-emerald-500"
                  />
                  <CopyButton text={splitRes.subnets.join('\n')} label="Copy Subnets" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 max-h-48 overflow-y-auto font-mono text-xs">
                {splitRes.subnets.map((sub) => (
                  <div
                    key={sub}
                    className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 text-emerald-600 dark:text-emerald-400"
                  >
                    {sub}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'converter' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <input
            type="text"
            value={ipv4}
            onChange={(e) => setIpv4(e.target.value)}
            placeholder="192.168.1.1"
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
          />
          {ipv4Res.ok ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { label: 'Dotted Decimal', value: ipv4Res.data.dotted },
                { label: '32-bit Integer (Decimal)', value: ipv4Res.data.decimal },
                { label: 'Hexadecimal', value: ipv4Res.data.hex },
                { label: 'Binary (Dotted Octets)', value: ipv4Res.data.binary },
                { label: 'Binary (32-bit Compact)', value: ipv4Res.data.binaryCompact },
                { label: 'IPv6 Mapped', value: ipv4Res.data.ipv6Mapped },
                { label: 'IPv6 6to4 Prefix', value: ipv4Res.data.ipv66to4 },
                { label: 'Reverse DNS PTR', value: ipv4Res.data.ptrReverse },
              ].map((r) => (
                <div
                  key={r.label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3 min-w-0"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-slate-500">{r.label}</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                      {r.value}
                    </div>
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
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  { label: 'Covering CIDR Block', value: rangeRes.data.newCidr },
                  { label: 'Expanded CIDR Bounds', value: `${rangeRes.data.newStart} → ${rangeRes.data.newEnd}` },
                  { label: 'Input Range Count', value: `${rangeRes.data.oldSize.toLocaleString()} IPs` },
                  { label: 'Covering CIDR Size', value: `${rangeRes.data.newSize.toLocaleString()} IPs` },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5"
                  >
                    <div className="text-[10px] font-bold uppercase text-slate-500">{stat.label}</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">
                  Enumerated IPs ({rangeRes.data.ips.length}{rangeRes.data.truncated ? ' — capped at 1024' : ''})
                </span>
                <CopyButton text={rangeRes.data.ips.join('\n')} label="Copy IPs" />
              </div>
              <textarea
                readOnly
                rows={7}
                value={rangeRes.data.ips.join('\n')}
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
              />
            </div>
          ) : (
            <div className="text-xs text-red-500">{rangeRes.error}</div>
          )}
        </div>
      )}

      {tab === 'ipv6' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase text-slate-500">
                RFC 4193 IPv6 Unique Local Address (ULA)
              </div>
              <div className="text-[11px] text-slate-500">{ula.sourceLabel}</div>
            </div>
            <button
              type="button"
              onClick={() => setUla(generateIpv6Ula(ulaSeedMac))}
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
            >
              Generate ULA
            </button>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-500">
              Optional MAC Address for Deterministic ULA Derivation (leave blank for random)
            </label>
            <input
              type="text"
              value={ulaSeedMac}
              onChange={(e) => {
                setUlaSeedMac(e.target.value)
                setUla(generateIpv6Ula(e.target.value))
              }}
              placeholder="e.g. 00:50:56:AA:BB:CC (optional)"
              className="w-full sm:w-80 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
            />
          </div>

          {[
            { label: 'Global /48 Prefix', value: ula.prefixCidr },
            { label: 'First /64 Subnet', value: ula.firstSubnet },
            { label: 'Last /64 Subnet', value: ula.lastSubnet },
            { label: 'Sample Host Address', value: ula.sampleAddress },
          ].map((r) => (
            <div
              key={r.label}
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
            >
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-slate-500">MAC Address Generator</span>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={generatedMacs.join('\n')} label="Copy All" />
                <button
                  type="button"
                  onClick={() => regenerateMacBatch()}
                  className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
                >
                  Regenerate
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Quantity ({macQty})</label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={macQty}
                  onChange={(e) => {
                    const q = Math.max(1, Math.min(25, Number(e.target.value) || 1))
                    setMacQty(q)
                    regenerateMacBatch(q, macSep, macUpper, macPrefix)
                  }}
                  className="w-full rounded border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Separator</label>
                <select
                  value={macSep}
                  onChange={(e) => {
                    const s = e.target.value as MacSeparator
                    setMacSep(s)
                    regenerateMacBatch(macQty, s, macUpper, macPrefix)
                  }}
                  className="w-full rounded border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                >
                  <option value=":">Colon (:)</option>
                  <option value="-">Hyphen (-)</option>
                  <option value=".">Cisco Dot (.)</option>
                  <option value="">None (compact)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Optional OUI Prefix</label>
                <input
                  type="text"
                  value={macPrefix}
                  onChange={(e) => {
                    setMacPrefix(e.target.value)
                    regenerateMacBatch(macQty, macSep, macUpper, e.target.value)
                  }}
                  placeholder="e.g. 00:50:56"
                  className="w-full rounded border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                />
              </div>
              <label className="flex items-center gap-2 pt-4 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={macUpper}
                  onChange={(e) => {
                    setMacUpper(e.target.checked)
                    regenerateMacBatch(macQty, macSep, e.target.checked, macPrefix)
                  }}
                />
                Uppercase Hex
              </label>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {generatedMacs.map((m, i) => (
                <div
                  key={`${m}-${i}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-xs"
                >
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
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-2 text-xs font-mono">
              <div>Normalized: <strong>{macInfo.normalized || '—'}</strong></div>
              <div>OUI Prefix: <strong>{macInfo.oui || '—'}</strong></div>
              <div>Vendor: <strong className="text-emerald-600 dark:text-emerald-400">{macInfo.vendor}</strong></div>
              <div>IPv6 Link-Local (EUI-64): <strong className="break-all">{macInfo.ipv6LinkLocal || '—'}</strong></div>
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
