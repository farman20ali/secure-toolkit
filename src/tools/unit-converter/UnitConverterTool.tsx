import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  convertCurrencyAmount,
  convertLinearUnits,
  convertTemperature,
  CURRENCY_COUNTRY_LOV,
  getUniqueCurrencyList,
  LINEAR_UNITS,
  type TemperatureValues,
  type UnitCategory,
} from './unit-converter.logic'

function formatNum(n: number): string {
  if (!Number.isFinite(n)) return '—'
  const abs = Math.abs(n)
  if (abs !== 0 && (abs < 1e-6 || abs >= 1e12)) return n.toExponential(6)
  return Number(n.toFixed(6)).toString()
}

type ActiveTab = UnitCategory | 'currency'

const VALID_TABS = [
  'temperature',
  'data',
  'length',
  'mass',
  'speed',
  'time',
  'area',
  'volume',
  'pressure',
  'angle',
  'currency',
] as const

const TAB_LABELS: { id: ActiveTab; label: string }[] = [
  { id: 'temperature', label: '🌡️ Temperature' },
  { id: 'data', label: '💾 Data' },
  { id: 'length', label: '📏 Length' },
  { id: 'mass', label: '⚖️ Mass' },
  { id: 'speed', label: '🚀 Speed' },
  { id: 'time', label: '⏳ Time' },
  { id: 'area', label: '📐 Area' },
  { id: 'volume', label: '🧪 Volume' },
  { id: 'pressure', label: '🌀 Pressure' },
  { id: 'angle', label: '🧭 Angle' },
  { id: 'currency', label: '💱 Currency & Country LOV' },
]

export default function UnitConverterTool() {
  const [category, setCategory] = useTabParam(VALID_TABS, 'temperature')
  const [tempUnit, setTempUnit] = useState<keyof TemperatureValues>('celsius')
  const [linearUnit, setLinearUnit] = useState<string>('gib')
  const [valueStr, setValueStr] = useState('25')

  // Currency state (offline bundled USD baseline + optional opt-in live refresh)
  const [currencyAmount, setCurrencyAmount] = useState('100')
  const [fromCurrency, setFromCurrency] = useState('USD')
  const [toCurrency, setToCurrency] = useState('PKR')
  const [currencySearch, setCurrencySearch] = useState('')
  const [liveRates, setLiveRates] = useState<Record<string, number> | undefined>(undefined)
  const [ratesUpdatedAt, setRatesUpdatedAt] = useState<string | null>(null)
  const [fetchingRates, setFetchingRates] = useState(false)
  const [ratesError, setRatesError] = useState<string | null>(null)
  const [liveProvider, setLiveProvider] = useState<string | null>(null)
  const [liveProviderUrl, setLiveProviderUrl] = useState<string | null>(null)

  const numVal = Number(valueStr)
  const validNum = valueStr.trim() !== '' && Number.isFinite(numVal)

  const handleSelectCategory = (cat: ActiveTab) => {
    setCategory(cat)
    if (cat !== 'temperature' && cat !== 'currency') {
      setLinearUnit(LINEAR_UNITS[cat][0]!.id)
    }
  }

  const tempResults = useMemo(() => {
    if (!validNum || category !== 'temperature') return null
    return convertTemperature(numVal, tempUnit)
  }, [validNum, category, numVal, tempUnit])

  const linearResults = useMemo(() => {
    if (!validNum || category === 'temperature' || category === 'currency') return null
    const units = LINEAR_UNITS[category]
    const activeId = units.some((u) => u.id === linearUnit) ? linearUnit : units[0]!.id
    return { activeId, values: convertLinearUnits(category, numVal, activeId) }
  }, [validNum, category, numVal, linearUnit])

  const uniqueCurrencies = useMemo(() => getUniqueCurrencyList(liveRates), [liveRates])
  const ratesMap = useMemo(() => {
    const out: Record<string, number> = {}
    for (const c of uniqueCurrencies) out[c.code] = c.usdRate
    return out
  }, [uniqueCurrencies])

  const convertedCurrency = useMemo(() => {
    const amt = Number(currencyAmount)
    if (!Number.isFinite(amt)) return 0
    return convertCurrencyAmount(amt, fromCurrency, toCurrency, ratesMap)
  }, [currencyAmount, fromCurrency, toCurrency, ratesMap])

  const filteredCountryCurrencies = useMemo(() => {
    const q = currencySearch.trim().toLowerCase()
    return CURRENCY_COUNTRY_LOV.filter((row) => {
      if (!q) return true
      return (
        row.country.toLowerCase().includes(q) ||
        row.countryCode.toLowerCase().includes(q) ||
        row.currencyCode.toLowerCase().includes(q) ||
        row.currencyName.toLowerCase().includes(q) ||
        row.symbol.toLowerCase().includes(q)
      )
    })
  }, [currencySearch])

  const resetCurrencyState = () => {
    setCurrencyAmount('100')
    setFromCurrency('USD')
    setToCurrency('PKR')
    setCurrencySearch('')
    setLiveRates(undefined)
    setRatesUpdatedAt(null)
    setLiveProvider(null)
    setLiveProviderUrl(null)
    setRatesError(null)
  }

  const resetUnitConverter = () => {
    setValueStr('25')
    if (category === 'temperature') setTempUnit('celsius')
    else if (category !== 'currency') setLinearUnit(LINEAR_UNITS[category][0]!.id)
  }

  const fetchLiveCurrencyRates = async () => {
    setFetchingRates(true)
    setRatesError(null)
    const providers: {
      name: string
      url: string
      fetchFn: () => Promise<{ rates: Record<string, number>; updated: string }>
    }[] = [
      {
        name: 'fawazahmed0/currency-api (jsDelivr CDN)',
        url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
        fetchFn: async () => {
          const resp = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json')
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
          const data = (await resp.json()) as { date?: string; usd?: Record<string, number> }
          if (!data.usd) throw new Error('Missing usd rate map')
          const upper: Record<string, number> = { USD: 1 }
          for (const [k, v] of Object.entries(data.usd)) {
            if (typeof v === 'number' && Number.isFinite(v)) upper[k.toUpperCase()] = v
          }
          return { rates: upper, updated: data.date ?? new Date().toISOString().slice(0, 10) }
        },
      },
      {
        name: 'Frankfurter (European Central Bank)',
        url: 'https://api.frankfurter.dev/v1/latest?base=USD',
        fetchFn: async () => {
          const resp = await fetch('https://api.frankfurter.dev/v1/latest?base=USD')
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
          const data = (await resp.json()) as { date?: string; rates?: Record<string, number> }
          if (!data.rates) throw new Error('Missing ECB rate map')
          return { rates: { USD: 1, ...data.rates }, updated: data.date ?? new Date().toISOString().slice(0, 10) }
        },
      },
      {
        name: 'ExchangeRate-API (open.er-api.com)',
        url: 'https://open.er-api.com/v6/latest/USD',
        fetchFn: async () => {
          const resp = await fetch('https://open.er-api.com/v6/latest/USD')
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
          const data = (await resp.json()) as { rates?: Record<string, number>; time_last_update_utc?: string }
          if (!data.rates || typeof data.rates.USD !== 'number') throw new Error('Invalid API payload')
          return { rates: data.rates, updated: data.time_last_update_utc ?? new Date().toISOString().slice(0, 10) }
        },
      },
    ]

    const errors: string[] = []
    for (const p of providers) {
      try {
        const res = await p.fetchFn()
        setLiveRates((prev) => ({ ...(prev ?? {}), ...res.rates }))
        setRatesUpdatedAt(res.updated)
        setLiveProvider(p.name)
        setLiveProviderUrl(p.url)
        setFetchingRates(false)
        return
      } catch (err) {
        errors.push(`${p.name}: ${err instanceof Error ? err.message : String(err)}`)
      }
    }

    setRatesError(`Could not reach live public rate endpoints (${errors.join(' | ')}). Still using bundled offline reference rates.`)
    setFetchingRates(false)
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌡️</span>
          <span>Units, Temperature &amp; Currency Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Multi-scale converter across Temperature (8 scales), Data, Length, Mass, Speed, Time, Area, Volume, Pressure, Angle, and World Currency Codes (ISO 4217 LOV).
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {TAB_LABELS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handleSelectCategory(c.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              category === c.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {category === 'currency' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase text-slate-500">
                  Currency Converter ({liveRates ? 'Live Public Rates Loaded' : 'Offline Reference Rates'})
                </div>
                <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Works 100% offline using bundled reference USD rates; clicking Refresh queries keyless public feeds (jsDelivr currency-api / Frankfurter ECB / open.er-api.com).{' '}
                  <a
                    href="https://www.exchangerate-api.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-emerald-600 dark:text-emerald-400"
                  >
                    ExchangeRate-API
                  </a>
                  {liveProvider && ` • Source: ${liveProvider}`}
                  {ratesUpdatedAt && ` • Updated: ${ratesUpdatedAt}`}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={fetchLiveCurrencyRates}
                  disabled={fetchingRates}
                  className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  {fetchingRates ? 'Fetching Live Rates…' : '🔄 Refresh Live Rates'}
                </button>
                <button
                  type="button"
                  onClick={resetCurrencyState}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold hover:border-amber-500"
                >
                  ↺ Reset
                </button>
              </div>
            </div>

            {ratesError && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                {ratesError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-4 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Amount</label>
                <input
                  type="number"
                  step="any"
                  value={currencyAmount}
                  onChange={(e) => setCurrencyAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">From Currency</label>
                <select
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
                >
                  {uniqueCurrencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">To Currency</label>
                <select
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
                >
                  {uniqueCurrencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const prevFrom = fromCurrency
                    setFromCurrency(toCurrency)
                    setToCurrency(prevFrom)
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold hover:border-emerald-500"
                >
                  ⇄ Swap
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div>
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {currencyAmount || 0} {fromCurrency} equals
                </div>
                <div className="font-mono text-2xl font-extrabold text-slate-900 dark:text-zinc-50">
                  {uniqueCurrencies.find((c) => c.code === toCurrency)?.symbol ?? ''}{' '}
                  {convertedCurrency.toLocaleString(undefined, { maximumFractionDigits: 4 })} {toCurrency}
                </div>
                <div className="font-mono text-xs text-slate-600 dark:text-zinc-400">
                  1 {fromCurrency} = {convertCurrencyAmount(1, fromCurrency, toCurrency, ratesMap).toFixed(4)} {toCurrency}
                </div>
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 pt-1">
                  {liveProvider && liveProviderUrl ? (
                    <>
                      Rates fetched from: <strong>{liveProvider}</strong> (
                      <a
                        href={liveProviderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        {new URL(liveProviderUrl).hostname}
                      </a>
                      ){ratesUpdatedAt ? ` • Updated: ${ratesUpdatedAt}` : ''}
                    </>
                  ) : (
                    'Rates source: Bundled offline reference rates (USD baseline in currencies.json)'
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(() => {
                  const sym = uniqueCurrencies.find((c) => c.code === toCurrency)?.symbol
                  return sym ? <CopyButton text={sym} label={`Copy Icon (${sym})`} /> : null
                })()}
                <CopyButton text={convertedCurrency.toFixed(4)} label="Copy Amount" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-bold uppercase text-slate-500">
                Country ↔ ISO 4217 Currency Code Directory ({filteredCountryCurrencies.length} entries)
              </div>
              <input
                type="text"
                value={currencySearch}
                onChange={(e) => setCurrencySearch(e.target.value)}
                placeholder="Search country, ISO code (e.g. Pakistan, PKR, EUR, Yen)..."
                className="sm:w-80 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 text-xs"
              />
            </div>

            <div className="max-h-96 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-3 py-2.5">Country</th>
                    <th className="px-3 py-2.5">Code</th>
                    <th className="px-3 py-2.5">Currency</th>
                    <th className="px-3 py-2.5">Symbol</th>
                    <th className="px-3 py-2.5 text-right">1 USD ≈</th>
                    <th className="px-3 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-zinc-800 font-mono">
                  {filteredCountryCurrencies.map((row) => {
                    const rate = liveRates?.[row.currencyCode] ?? row.usdRate
                    return (
                      <tr key={`${row.countryCode}-${row.currencyCode}`} className="hover:bg-slate-50 dark:hover:bg-zinc-900/50">
                        <td className="px-3 py-2 font-sans font-semibold text-slate-900 dark:text-zinc-100">
                          {row.country} <span className="text-[10px] text-slate-500">({row.countryCode})</span>
                        </td>
                        <td className="px-3 py-2 font-bold text-emerald-600 dark:text-emerald-400">{row.currencyCode}</td>
                        <td className="px-3 py-2 font-sans text-slate-600 dark:text-zinc-300">{row.currencyName}</td>
                        <td className="px-3 py-2">
                          <div className="inline-flex items-center gap-1.5">
                            <span className="font-bold text-sm">{row.symbol}</span>
                            <CopyButton text={row.symbol} label="Copy" />
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right">{rate}</td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => setToCurrency(row.currencyCode)}
                            className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 font-sans text-[11px] font-semibold hover:border-emerald-500"
                          >
                            Convert
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Unit Conversion Parameters</span>
            <button
              type="button"
              onClick={resetUnitConverter}
              className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold hover:border-amber-500"
            >
              ↺ Reset
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">Value</label>
              <input
                type="number"
                step="any"
                value={valueStr}
                onChange={(e) => setValueStr(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400 mb-1">Source Unit</label>
              {category === 'temperature' ? (
                <select
                  value={tempUnit}
                  onChange={(e) => setTempUnit(e.target.value as keyof TemperatureValues)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-medium"
                >
                  <option value="celsius">Celsius (°C)</option>
                  <option value="fahrenheit">Fahrenheit (°F)</option>
                  <option value="kelvin">Kelvin (K)</option>
                  <option value="rankine">Rankine (°R)</option>
                  <option value="delisle">Delisle (°De)</option>
                  <option value="newton">Newton (°N)</option>
                  <option value="reaumur">Réaumur (°Ré)</option>
                  <option value="romer">Rømer (°Rø)</option>
                </select>
              ) : (
                <select
                  value={linearResults?.activeId ?? linearUnit}
                  onChange={(e) => setLinearUnit(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 text-sm font-medium"
                >
                  {LINEAR_UNITS[category].map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label} ({u.symbol})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {category === 'temperature' &&
              tempResults &&
              (
                [
                  { id: 'celsius', label: 'Celsius', sym: '°C', val: tempResults.celsius },
                  { id: 'fahrenheit', label: 'Fahrenheit', sym: '°F', val: tempResults.fahrenheit },
                  { id: 'kelvin', label: 'Kelvin', sym: 'K', val: tempResults.kelvin },
                  { id: 'rankine', label: 'Rankine', sym: '°R', val: tempResults.rankine },
                  { id: 'delisle', label: 'Delisle', sym: '°De', val: tempResults.delisle },
                  { id: 'newton', label: 'Newton', sym: '°N', val: tempResults.newton },
                  { id: 'reaumur', label: 'Réaumur', sym: '°Ré', val: tempResults.reaumur },
                  { id: 'romer', label: 'Rømer', sym: '°Rø', val: tempResults.romer },
                ] as const
              ).map((row) => {
                const formatted = formatNum(row.val)
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-500">{row.label}</div>
                      <div className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {formatted} {row.sym}
                      </div>
                    </div>
                    <CopyButton text={formatted} />
                  </div>
                )
              })}

            {category !== 'temperature' &&
              linearResults &&
              LINEAR_UNITS[category].map((u) => {
                const formatted = formatNum(linearResults.values[u.id] ?? 0)
                return (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-zinc-500 truncate">{u.label}</div>
                      <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 break-all">
                        {formatted} {u.symbol}
                      </div>
                    </div>
                    <CopyButton text={formatted} />
                  </div>
                )
              })}
          </div>
        </div>
      )}
    </div>
  )
}
