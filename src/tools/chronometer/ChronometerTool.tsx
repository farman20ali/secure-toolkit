import { useEffect, useMemo, useRef, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { computeBenchmarkStats, formatStopwatchMs } from './chronometer.logic'

const CHRONOMETER_TABS = ['chronometer', 'benchmark'] as const

interface BenchmarkSeries {
  id: string
  name: string
  rawSamples: string
}

export default function ChronometerTool() {
  const [tab, setTab] = useTabParam(CHRONOMETER_TABS, 'chronometer')

  // Chronometer state
  const [running, setRunning] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [laps, setLaps] = useState<{ index: number; totalMs: number; splitMs: number }[]>([])
  const startRef = useRef<number>(0)
  const accumulatedRef = useRef<number>(0)

  useEffect(() => {
    if (!running) return
    startRef.current = performance.now()
    let raf = 0
    const tick = () => {
      setElapsedMs(accumulatedRef.current + (performance.now() - startRef.current))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running])

  const handleToggle = () => {
    if (running) {
      accumulatedRef.current += performance.now() - startRef.current
      setRunning(false)
    } else {
      setRunning(true)
    }
  }

  const handleReset = () => {
    setRunning(false)
    accumulatedRef.current = 0
    setElapsedMs(0)
    setLaps([])
  }

  const handleLap = () => {
    const prevTotal = laps.length > 0 ? laps[0]!.totalMs : 0
    setLaps((prev) => [{ index: prev.length + 1, totalMs: elapsedMs, splitMs: elapsedMs - prevTotal }, ...prev])
  }

  // Benchmark builder state
  const [unitLabel, setUnitLabel] = useState('ms')
  const [series, setSeries] = useState<BenchmarkSeries[]>([
    { id: 's1', name: 'Web Crypto AES-GCM', rawSamples: '1.2, 1.1, 1.4, 1.15, 1.3, 1.25' },
    { id: 's2', name: 'JS Fallback Cipher', rawSamples: '4.8, 5.1, 4.9, 5.4, 4.7, 5.0' },
  ])

  const parsedSeries = useMemo(
    () =>
      series.map((s) => {
        const nums = s.rawSamples
          .split(/[\s,;]+/)
          .map(Number)
          .filter((n) => Number.isFinite(n))
        return { ...s, stats: computeBenchmarkStats(nums) }
      }),
    [series],
  )

  const maxMean = Math.max(
    1,
    ...parsedSeries.map((s) => (s.stats ? s.stats.mean : 0)),
  )

  const markdownReport = useMemo(() => {
    const lines = [
      `| Suite | Samples | Mean (${unitLabel}) | Median (${unitLabel}) | P95 (${unitLabel}) | Min | Max | StdDev |`,
      '|---|---:|---:|---:|---:|---:|---:|---:|',
    ]
    for (const s of parsedSeries) {
      if (!s.stats) continue
      lines.push(
        `| ${s.name} | ${s.stats.count} | ${s.stats.mean.toFixed(3)} | ${s.stats.median.toFixed(3)} | ${s.stats.p95.toFixed(3)} | ${s.stats.min.toFixed(3)} | ${s.stats.max.toFixed(3)} | ${s.stats.stdDev.toFixed(3)} |`,
      )
    }
    return lines.join('\n')
  }, [parsedSeries, unitLabel])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>⏱️</span>
          <span>Chronometer &amp; Benchmark Builder</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          High-precision stopwatch with lap splits and statistical latency benchmark analyzer with Markdown export.
        </p>
      </header>

      <div className="flex gap-4 border-b border-slate-200 dark:border-zinc-800">
        {[
          { id: 'chronometer', label: 'Chronometer / Stopwatch' },
          { id: 'benchmark', label: 'Benchmark Builder' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'chronometer' | 'benchmark')}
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

      {tab === 'chronometer' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-6 space-y-6 text-center">
          <div className="font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-emerald-600 dark:text-emerald-400 py-4">
            {formatStopwatchMs(elapsedMs)}
          </div>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={handleToggle}
              className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 transition"
            >
              {running ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}
            </button>
            <button
              type="button"
              onClick={handleLap}
              disabled={!running}
              className="rounded-xl border border-slate-300 dark:border-zinc-700 px-5 py-2.5 text-sm font-semibold disabled:opacity-40"
            >
              Lap
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl border border-slate-300 dark:border-zinc-700 px-5 py-2.5 text-sm font-semibold"
            >
              Reset
            </button>
          </div>

          {laps.length > 0 && (
            <div className="text-left rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 divide-y divide-slate-200 dark:divide-zinc-800 max-h-64 overflow-y-auto">
              {laps.map((lap) => (
                <div key={lap.index} className="flex items-center justify-between px-4 py-2.5 font-mono text-xs">
                  <span className="font-bold text-slate-500">Lap #{lap.index}</span>
                  <span className="text-emerald-600 dark:text-emerald-400">+{formatStopwatchMs(lap.splitMs)}</span>
                  <span className="text-slate-700 dark:text-zinc-300">{formatStopwatchMs(lap.totalMs)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Unit:</label>
              <input
                type="text"
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                className="w-20 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1 text-xs font-mono"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setSeries((prev) => [
                    ...prev,
                    { id: String(Date.now()), name: `Suite ${prev.length + 1}`, rawSamples: '' },
                  ])
                }
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
              >
                + Add Suite
              </button>
              <CopyButton text={markdownReport} label="Copy Markdown Table" />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {parsedSeries.map((s) => (
              <div
                key={s.id}
                className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={s.name}
                    onChange={(e) =>
                      setSeries((prev) =>
                        prev.map((item) => (item.id === s.id ? { ...item, name: e.target.value } : item)),
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 text-sm font-bold"
                  />
                  {series.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSeries((prev) => prev.filter((item) => item.id !== s.id))}
                      className="text-xs text-red-500 hover:underline px-2"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={s.rawSamples}
                  onChange={(e) =>
                    setSeries((prev) =>
                      prev.map((item) => (item.id === s.id ? { ...item, rawSamples: e.target.value } : item)),
                    )
                  }
                  placeholder="Enter numeric samples separated by commas or spaces..."
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-2.5 font-mono text-xs"
                />

                {s.stats && (
                  <div className="space-y-2">
                    <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 transition-all"
                        style={{ width: `${Math.min(100, (s.stats.mean / maxMean) * 100)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                      <div>Mean: <strong>{s.stats.mean.toFixed(3)}</strong></div>
                      <div>Median: <strong>{s.stats.median.toFixed(3)}</strong></div>
                      <div>P95: <strong>{s.stats.p95.toFixed(3)}</strong></div>
                      <div>Min: <strong>{s.stats.min.toFixed(3)}</strong></div>
                      <div>Max: <strong>{s.stats.max.toFixed(3)}</strong></div>
                      <div>StdDev: <strong>{s.stats.stdDev.toFixed(3)}</strong></div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
