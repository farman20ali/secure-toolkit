import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import {
  convertLinearUnits,
  convertTemperature,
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

export default function UnitConverterTool() {
  const [category, setCategory] = useState<UnitCategory>('temperature')
  const [tempUnit, setTempUnit] = useState<keyof TemperatureValues>('celsius')
  const [linearUnit, setLinearUnit] = useState<string>('gib')
  const [valueStr, setValueStr] = useState('25')

  const numVal = Number(valueStr)
  const validNum = valueStr.trim() !== '' && Number.isFinite(numVal)

  const handleSelectCategory = (cat: UnitCategory) => {
    setCategory(cat)
    if (cat !== 'temperature') {
      setLinearUnit(LINEAR_UNITS[cat][0]!.id)
    }
  }

  const tempResults = useMemo(() => {
    if (!validNum) return null
    return convertTemperature(numVal, tempUnit)
  }, [validNum, numVal, tempUnit])

  const linearResults = useMemo(() => {
    if (!validNum || category === 'temperature') return null
    return convertLinearUnits(category, numVal, linearUnit)
  }, [validNum, category, numVal, linearUnit])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌡️</span>
          <span>Temperature &amp; Unit Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Simultaneous conversion across Temperature, Data Storage (SI &amp; IEC), Length, Mass, and Speed.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'temperature', label: '🌡️ Temperature' },
            { id: 'data', label: '💾 Data Storage' },
            { id: 'length', label: '📏 Length' },
            { id: 'mass', label: '⚖️ Mass' },
            { id: 'speed', label: '🚀 Speed' },
          ] as { id: UnitCategory; label: string }[]
        ).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handleSelectCategory(c.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              category === c.id
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-5">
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
              </select>
            ) : (
              <select
                value={linearUnit}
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
              const formatted = formatNum(linearResults[u.id] ?? 0)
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
    </div>
  )
}
