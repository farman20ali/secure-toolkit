import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  calculateTransferEta,
  percentageChange,
  percentageOf,
  SIZE_UNITS,
  SPEED_UNITS,
  whatPercentIs,
} from './calculators.logic'

const CALCULATOR_TABS = ['percentage', 'eta'] as const

function toLocalDateTimeValue(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function CalculatorsTool() {
  const [tab, setTab] = useTabParam(CALCULATOR_TABS, 'percentage')

  // Percentage state
  const [p1, setP1] = useState(15)
  const [t1, setT1] = useState(250)
  const [part2, setPart2] = useState(45)
  const [total2, setTotal2] = useState(180)
  const [from3, setFrom3] = useState(120)
  const [to3, setTo3] = useState(156)

  // ETA state
  const [sizeVal, setSizeVal] = useState(4.7)
  const [sizeUnit, setSizeUnit] = useState('GB')
  const [speedVal, setSpeedVal] = useState(100)
  const [speedUnit, setSpeedUnit] = useState('Mbps')
  const [startTimeInput, setStartTimeInput] = useState(() => toLocalDateTimeValue())

  const r1 = useMemo(() => percentageOf(p1, t1), [p1, t1])
  const r2 = useMemo(() => {
    try {
      return whatPercentIs(part2, total2).toFixed(4).replace(/\.?0+$/, '') + '%'
    } catch {
      return 'Total cannot be 0'
    }
  }, [part2, total2])
  const r3 = useMemo(() => {
    try {
      const ch = percentageChange(from3, to3)
      const sign = ch > 0 ? '+' : ''
      return `${sign}${ch.toFixed(4).replace(/\.?0+$/, '')}%`
    } catch {
      return 'Initial value cannot be 0'
    }
  }, [from3, to3])

  const startTimestampMs = useMemo(() => {
    const parsed = startTimeInput ? new Date(startTimeInput).getTime() : NaN
    return Number.isFinite(parsed) ? parsed : Date.now()
  }, [startTimeInput])

  const etaResult = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: calculateTransferEta(sizeVal, sizeUnit, speedVal, speedUnit, startTimestampMs),
      }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [sizeVal, sizeUnit, speedVal, speedUnit, startTimestampMs])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📊</span>
          <span>Percentage &amp; Transfer ETA Calculators</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Calculate percentages, growth/deltas, and file transfer completion times based on data size and bandwidth.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
        <div className="flex gap-4">
          {[
            { id: 'percentage', label: 'Percentage Calculator' },
            { id: 'eta', label: 'Transfer Time & ETA Calculator' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as 'percentage' | 'eta')}
              className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition ${
                tab === item.id
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            if (tab === 'percentage') {
              setP1(15)
              setT1(250)
              setPart2(45)
              setTotal2(180)
              setFrom3(120)
              setTo3(156)
            } else {
              setSizeVal(4.7)
              setSizeUnit('GB')
              setSpeedVal(100)
              setSpeedUnit('Mbps')
              setStartTimeInput(toLocalDateTimeValue())
            }
          }}
          className="mb-2 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset {tab === 'percentage' ? 'Percentages' : 'ETA'}
        </button>
      </div>

      {tab === 'percentage' ? (
        <div className="grid gap-4 md:grid-cols-3">
          {/* Card 1 */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              What is X% of Y?
            </h2>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={p1}
                onChange={(e) => setP1(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
              <span className="text-xs font-semibold">% of</span>
              <input
                type="number"
                value={t1}
                onChange={(e) => setT1(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 px-3.5 py-2.5">
              <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {Number(r1.toFixed(6))}
              </span>
              <CopyButton text={String(Number(r1.toFixed(6)))} />
            </div>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              X is what % of Y?
            </h2>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={part2}
                onChange={(e) => setPart2(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
              <span className="text-xs font-semibold shrink-0">of</span>
              <input
                type="number"
                value={total2}
                onChange={(e) => setTotal2(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 px-3.5 py-2.5">
              <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{r2}</span>
              <CopyButton text={r2} />
            </div>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Percentage Increase / Decrease
            </h2>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={from3}
                onChange={(e) => setFrom3(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
              <span className="text-xs font-semibold shrink-0">→</span>
              <input
                type="number"
                value={to3}
                onChange={(e) => setTo3(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 px-3.5 py-2.5">
              <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{r3}</span>
              <CopyButton text={r3} />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400">Payload / File Size</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={sizeVal}
                  onChange={(e) => setSizeVal(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
                <select
                  value={sizeUnit}
                  onChange={(e) => setSizeUnit(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
                >
                  {SIZE_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>{u.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400">Transfer Rate / Bandwidth</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0.001}
                  step="any"
                  value={speedVal}
                  onChange={(e) => setSpeedVal(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                />
                <select
                  value={speedUnit}
                  onChange={(e) => setSpeedUnit(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
                >
                  {SPEED_UNITS.map((u) => (
                    <option key={u.id} value={u.id}>{u.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label htmlFor="eta-start-time" className="block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                  Starting Date &amp; Time (Local)
                </label>
                <button
                  type="button"
                  onClick={() => setStartTimeInput(toLocalDateTimeValue())}
                  className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Use Current Time
                </button>
              </div>
              <input
                id="eta-start-time"
                type="datetime-local"
                value={startTimeInput}
                onChange={(e) => setStartTimeInput(e.target.value)}
                className="w-full sm:w-80 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          {etaResult.ok ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Estimated Duration</div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {etaResult.data.formatted}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Throughput</div>
                <div className="mt-1 font-mono text-sm font-bold text-slate-800 dark:text-zinc-200">
                  {(etaResult.data.bytesPerSecond / 1e6).toFixed(2)} MB/s ({etaResult.data.megabitsPerSecond.toFixed(2)} Mbps)
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Estimated Finish (Local)</div>
                <div className="mt-1 font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                  {new Date(etaResult.data.estimatedArrivalIso).toLocaleString()}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4">
                <div className="text-[11px] uppercase tracking-wider text-slate-500">Completion Timestamp (UTC)</div>
                <div className="mt-1 font-mono text-xs font-semibold text-slate-700 dark:text-zinc-300 break-all">
                  {etaResult.data.estimatedArrivalIso}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              {etaResult.error}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
