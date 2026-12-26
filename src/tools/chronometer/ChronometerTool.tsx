import { useEffect, useMemo, useRef, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { computeBenchmarkStats, formatStopwatchMs } from './chronometer.logic'

interface BenchmarkSeries {
  id: string
  name: string
  rawSamples: string
}

const CHRONOMETER_TABS = ['chronometer', 'benchmark'] as const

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
  const [betterDirection, setBetterDirection] = useState<'lower' | 'higher'>('lower')
  const [quickValueBySuite, setQuickValueBySuite] = useState<Record<string, string>>({})
  const [series, setSeries] = useState<BenchmarkSeries[]>([
    { id: 's1', name: 'Web Crypto AES-GCM', rawSamples: '1.2, 1.1, 1.4, 1.15, 1.3, 1.25' },
    { id: 's2', name: 'JS Fallback Cipher', rawSamples: '4.8, 5.1, 4.9, 5.4, 4.7, 5.0' },
  ])

  const parsedSeries = useMemo(() => {
    const base = series.map((s) => {
      const nums = s.rawSamples
        .split(/[\s,;]+/)
        .filter((x) => x.trim() !== '')
        .map(Number)
        .filter((n) => Number.isFinite(n))
      return { ...s, nums, stats: computeBenchmarkStats(nums) }
    })

    const withStats = base.filter((b) => b.stats !== null)
    const ranked = [...withStats].sort((a, b) =>
      betterDirection === 'lower'
        ? a.stats!.mean - b.stats!.mean
        : b.stats!.mean - a.stats!.mean,
    )
    const bestMean = ranked[0]?.stats?.mean ?? 0
    const rankMap = new Map<string, { rank: number; ratioLabel: string; pctDelta: string }>()
    ranked.forEach((item, idx) => {
      const mean = item.stats!.mean
      let ratioLabel = 'Baseline (Best)'
      let pctDelta = '0%'
      if (idx > 0 && bestMean > 0 && mean > 0) {
        if (betterDirection === 'lower') {
          const factor = mean / bestMean
          ratioLabel = `${factor.toFixed(2)}x slower`
          pctDelta = `+${((factor - 1) * 100).toFixed(1)}%`
        } else {
          const factor = bestMean / mean
          ratioLabel = `${factor.toFixed(2)}x lower`
          pctDelta = `-${((1 - mean / bestMean) * 100).toFixed(1)}%`
        }
      }
      rankMap.set(item.id, { rank: idx + 1, ratioLabel, pctDelta })
    })

    return base.map((item) => ({ ...item, ranking: rankMap.get(item.id) }))
  }, [series, betterDirection])

  const maxMean = Math.max(1, ...parsedSeries.map((s) => (s.stats ? s.stats.mean : 0)))

  const { markdownReport, csvReport, jsonReport } = useMemo(() => {
    const mdLines = [
      `| Rank | Suite | Samples | Mean (${unitLabel}) | Median (${unitLabel}) | P90 | P95 | P99 | StdDev | CV% | Variance |`,
      '|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
    ]
    const csvLines = [
      `Rank,Suite,Samples,Mean (${unitLabel}),Median (${unitLabel}),P90,P95,P99,Min,Max,StdDev,CV%,Variance`,
    ]
    const jsonRows: Record<string, string | number>[] = []

    const sortedRows = [...parsedSeries]
      .filter((s) => s.stats)
      .sort((a, b) => (a.ranking?.rank ?? 999) - (b.ranking?.rank ?? 999))

    for (const s of sortedRows) {
      const st = s.stats!
      const rank = s.ranking?.rank ?? 0
      mdLines.push(
        `| #${rank} | ${s.name} | ${st.count} | ${st.mean.toFixed(3)} | ${st.median.toFixed(3)} | ${st.p90.toFixed(3)} | ${st.p95.toFixed(3)} | ${st.p99.toFixed(3)} | ${st.stdDev.toFixed(3)} | ${st.cvPercent.toFixed(1)}% | ${st.variance.toFixed(4)} |`,
      )
      csvLines.push(
        `${rank},"${s.name.replace(/"/g, '""')}",${st.count},${st.mean.toFixed(4)},${st.median.toFixed(4)},${st.p90.toFixed(4)},${st.p95.toFixed(4)},${st.p99.toFixed(4)},${st.min.toFixed(4)},${st.max.toFixed(4)},${st.stdDev.toFixed(4)},${st.cvPercent.toFixed(2)},${st.variance.toFixed(5)}`,
      )
      jsonRows.push({
        rank,
        suite: s.name,
        unit: unitLabel,
        comparison: s.ranking?.ratioLabel ?? '',
        ...st,
      })
    }

    return {
      markdownReport: mdLines.join('\n'),
      csvReport: csvLines.join('\n'),
      jsonReport: JSON.stringify(jsonRows, null, 2),
    }
  }, [parsedSeries, unitLabel])

  const appendSampleValue = (suiteId: string) => {
    const val = (quickValueBySuite[suiteId] ?? '').trim()
    if (!val || !Number.isFinite(Number(val))) return
    setSeries((prev) =>
      prev.map((item) =>
        item.id === suiteId
          ? {
              ...item,
              rawSamples: item.rawSamples.trim() ? `${item.rawSamples.trim()}, ${val}` : val,
            }
          : item,
      ),
    )
    setQuickValueBySuite((prev) => ({ ...prev, [suiteId]: '' }))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>⏱️</span>
          <span>Chronometer &amp; Benchmark Builder</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          High-precision stopwatch with lap splits, plus a comparative Benchmark Builder (mean, median, P90/P95/P99, CV%, variance, and Markdown/CSV/JSON exports).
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
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <label className="font-semibold text-slate-600 dark:text-zinc-400">Unit:</label>
                <input
                  type="text"
                  value={unitLabel}
                  onChange={(e) => setUnitLabel(e.target.value)}
                  className="w-20 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-0.5">
                <button
                  type="button"
                  onClick={() => setBetterDirection('lower')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    betterDirection === 'lower' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  Lower is Better (Latency)
                </button>
                <button
                  type="button"
                  onClick={() => setBetterDirection('higher')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    betterDirection === 'higher' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-400'
                  }`}
                >
                  Higher is Better (Throughput)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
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
              <CopyButton text={markdownReport} label="Copy Markdown" />
              <CopyButton text={csvReport} label="Copy CSV" />
              <CopyButton text={jsonReport} label="Copy JSON" />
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
                  {s.ranking && (
                    <span
                      className={`shrink-0 rounded-lg px-2 py-1 text-[10px] font-bold ${
                        s.ranking.rank === 1
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300'
                      }`}
                    >
                      #{s.ranking.rank} • {s.ranking.ratioLabel}
                    </span>
                  )}
                  {series.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSeries((prev) => prev.filter((item) => item.id !== s.id))}
                      className="text-xs text-red-500 hover:underline px-1.5 shrink-0"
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
                  placeholder="Enter numeric samples separated by commas, spaces, or newlines..."
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-2.5 font-mono text-xs"
                />

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="any"
                    value={quickValueBySuite[s.id] ?? ''}
                    onChange={(e) => setQuickValueBySuite((prev) => ({ ...prev, [s.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        appendSampleValue(s.id)
                      }
                    }}
                    placeholder={`Add sample (${unitLabel})...`}
                    className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => appendSampleValue(s.id)}
                    className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-semibold hover:border-emerald-500"
                  >
                    + Add Sample
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSeries((prev) =>
                        prev.map((item) => (item.id === s.id ? { ...item, rawSamples: '' } : item)),
                      )
                    }
                    className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-semibold text-slate-500 hover:text-red-500"
                  >
                    Clear
                  </button>
                </div>

                {s.stats && (
                  <div className="space-y-2.5">
                    <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full transition-all ${s.ranking?.rank === 1 ? 'bg-emerald-500' : 'bg-sky-500'}`}
                        style={{ width: `${Math.min(100, (s.stats.mean / maxMean) * 100)}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-2 font-mono text-[11px] text-slate-600 dark:text-zinc-400">
                      <div>Samples: <strong>{s.stats.count}</strong></div>
                      <div>Mean: <strong>{s.stats.mean.toFixed(3)}</strong></div>
                      <div>Median: <strong>{s.stats.median.toFixed(3)}</strong></div>
                      <div>P90: <strong>{s.stats.p90.toFixed(3)}</strong></div>
                      <div>P95: <strong>{s.stats.p95.toFixed(3)}</strong></div>
                      <div>P99: <strong>{s.stats.p99.toFixed(3)}</strong></div>
                      <div>Min: <strong>{s.stats.min.toFixed(3)}</strong></div>
                      <div>Max: <strong>{s.stats.max.toFixed(3)}</strong></div>
                      <div>StdDev: <strong>{s.stats.stdDev.toFixed(3)}</strong></div>
                      <div>CV%: <strong>{s.stats.cvPercent.toFixed(1)}%</strong></div>
                      <div>Variance: <strong>{s.stats.variance.toFixed(4)}</strong></div>
                      <div>Sum: <strong>{s.stats.sum.toFixed(2)}</strong></div>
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
