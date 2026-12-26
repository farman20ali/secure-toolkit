import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CopyButton } from '../../components/CopyButton'
import { analyzeCronExpression } from './cron-list.logic'

const CRON_PRESETS = [
  { label: 'Every Minute', expr: '* * * * *', desc: 'Runs at every minute' },
  { label: 'Every 5 Mins', expr: '*/5 * * * *', desc: 'Minutes 0, 5, 10, ..., 55' },
  { label: 'Hourly', expr: '@hourly', desc: 'Same as 0 * * * *' },
  { label: 'Daily Midnight', expr: '@daily', desc: '00:00 UTC every day' },
  { label: 'Work Hours (15m)', expr: '*/15 9-17 * * MON-FRI', desc: 'Every 15 min, 9am–5pm, Mon–Fri' },
  { label: '1st & 15th Noon', expr: '0 12 1,15 * *', desc: '12:00 UTC on the 1st and 15th' },
  { label: 'Weekly Sunday', expr: '0 0 * * 7', desc: 'Sunday midnight (0 and 7 = Sunday)' },
  { label: 'Vixie OR (13th or Fri)', expr: '0 0 13 * 5', desc: '13th of month OR any Friday' },
  { label: 'Monthly', expr: '@monthly', desc: '00:00 UTC on day 1 of every month' },
  { label: 'Yearly', expr: '@yearly', desc: 'Jan 1st 00:00 UTC once a year' },
]

const CRON_TOKENS_GUIDE = [
  { symbol: '*', meaning: 'Wildcard (Any Value)', example: '* in hour = every hour (0–23)' },
  { symbol: '*/n', meaning: 'Step / Interval', example: '*/10 in minute = 0, 10, 20, 30, 40, 50' },
  { symbol: 'a-b', meaning: 'Inclusive Range', example: '9-17 in hour = 9am through 5pm; MON-FRI in weekday' },
  { symbol: 'a,b,c', meaning: 'Value List', example: '1,15 in day = 1st and 15th of the month' },
  { symbol: 'a-b/n', meaning: 'Stepped Range', example: '0-30/5 = minutes 0, 5, 10, 15, 20, 25, 30' },
  { symbol: '0 or 7', meaning: 'Sunday aliases', example: 'Both 0 and 7 map to Sunday (SUN); JAN–DEC for months' },
  { symbol: '@macro', meaning: 'Standard Aliases', example: '@hourly, @daily, @midnight, @weekly, @monthly, @yearly' },
  { symbol: 'DOM + DOW', meaning: 'Vixie Cron OR Rule', example: 'When BOTH DOM and DOW are constrained, runs on DOM OR DOW' },
]

const MINUTE_OPTIONS = ['*', '*/5', '*/10', '*/15', '*/30', '0', '30']
const HOUR_OPTIONS = ['*', '*/2', '*/6', '0', '6', '9', '9-17', '12', '18']
const DOM_OPTIONS = ['*', '1', '15', '1,15', '*/2']
const MONTH_OPTIONS = ['*', 'JAN', 'JAN-JUN', '*/3', '1,7']
const DOW_OPTIONS = ['*', 'MON-FRI', 'SAT,SUN', '0', '1', '5', '7']

export default function CronListTool() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  // Redirect legacy ?tab=list links seamlessly to the dedicated List Converter page
  useEffect(() => {
    if (searchParams.get('tab') === 'list') {
      navigate('/tools/list-converter', { replace: true })
    }
  }, [searchParams, navigate])

  const [cronExpr, setCronExpr] = useState('*/15 9-17 * * MON-FRI')
  const [runCount, setRunCount] = useState(10)

  const fields = useMemo(() => {
    const clean = cronExpr.trim().split(/\s+/)
    if (clean.length !== 5) return { min: '*', hour: '*', dom: '*', mon: '*', dow: '*' }
    return { min: clean[0]!, hour: clean[1]!, dom: clean[2]!, mon: clean[3]!, dow: clean[4]! }
  }, [cronExpr])

  const updateField = (idx: 0 | 1 | 2 | 3 | 4, value: string) => {
    const clean = cronExpr.trim().split(/\s+/)
    const current = clean.length === 5 ? [...clean] : ['*', '*', '*', '*', '*']
    current[idx] = value || '*'
    setCronExpr(current.join(' '))
  }

  const cronAnalysis = useMemo(() => analyzeCronExpression(cronExpr, runCount), [cronExpr, runCount])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🗓️</span>
          <span>Crontab Schedule Builder, Parser &amp; Explainer</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Build 5-field cron schedules visually, translate expressions into plain English, inspect operator meanings (<code>*</code>, <code>/</code>, <code>-</code>, <code>MON-FRI</code>, <code>@daily</code>), and preview next UTC &amp; local run times.
        </p>
      </header>

      {/* Presets Gallery */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Quick Examples &amp; Presets
        </div>
        <div className="flex flex-wrap gap-2">
          {CRON_PRESETS.map((p) => (
            <button
              key={p.expr}
              type="button"
              title={p.desc}
              onClick={() => setCronExpr(p.expr)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                cronExpr.trim() === p.expr
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 hover:border-emerald-500/50'
              }`}
            >
              <span>{p.label}</span>
              <span className="ml-1.5 font-mono text-[10px] opacity-70">{p.expr}</span>
            </button>
          ))}
        </div>

        {/* Main Input */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
          <input
            type="text"
            value={cronExpr}
            onChange={(e) => setCronExpr(e.target.value)}
            placeholder="* * * * * or @daily"
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-3 font-mono text-lg font-bold tracking-wider"
          />
          <button
            type="button"
            onClick={() => {
              setCronExpr('*/15 9-17 * * MON-FRI')
              setRunCount(10)
            }}
            className="shrink-0 rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-3 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
          >
            ↺ Reset
          </button>
          <CopyButton text={cronExpr} label="Copy Cron" />
        </div>

        {/* 5-Field Interactive Visual Builder */}
        <div className="grid gap-3 sm:grid-cols-5">
          {[
            { idx: 0 as const, label: 'Minute', range: '0–59', val: fields.min, opts: MINUTE_OPTIONS },
            { idx: 1 as const, label: 'Hour', range: '0–23', val: fields.hour, opts: HOUR_OPTIONS },
            { idx: 2 as const, label: 'Day (Month)', range: '1–31', val: fields.dom, opts: DOM_OPTIONS },
            { idx: 3 as const, label: 'Month', range: '1–12 / JAN-DEC', val: fields.mon, opts: MONTH_OPTIONS },
            { idx: 4 as const, label: 'Weekday', range: '0–7 / SUN-SAT', val: fields.dow, opts: DOW_OPTIONS },
          ].map((f) => (
            <div
              key={f.label}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 dark:text-zinc-200">{f.label}</span>
                <span className="text-[10px] font-mono text-slate-400">{f.range}</span>
              </div>
              <input
                type="text"
                value={f.val}
                onChange={(e) => updateField(f.idx, e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 font-mono text-xs font-bold text-center"
              />
              <div className="flex flex-wrap gap-1 pt-0.5">
                {f.opts.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateField(f.idx, opt)}
                    className={`rounded px-1.5 py-0.5 font-mono text-[10px] border transition ${
                      f.val === opt
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-zinc-800 text-slate-500 hover:border-emerald-500/50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Explainer & Upcoming Schedule */}
        {cronAnalysis.valid ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              {cronAnalysis.humanReadable}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold uppercase text-slate-500">
                  Upcoming Scheduled Runs ({cronAnalysis.nextRuns.length})
                </div>
                <select
                  value={runCount}
                  onChange={(e) => setRunCount(Number(e.target.value))}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1 text-xs font-semibold"
                >
                  <option value={5}>Next 5</option>
                  <option value={10}>Next 10</option>
                  <option value={20}>Next 20</option>
                </select>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {cronAnalysis.nextRuns.map((run) => {
                  const isoGuess = run.replace(' UTC', 'Z').replace(' ', 'T')
                  const localStr = new Date(isoGuess).toLocaleString()
                  return (
                    <div
                      key={run}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
                    >
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">{run}</span>
                      <span className="text-[11px] text-slate-500 truncate">{localStr}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 font-semibold">
            {cronAnalysis.error}
          </div>
        )}
      </div>

      {/* Cron Operator Reference Guide */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
        <div className="text-xs font-bold uppercase text-slate-500">
          Cron Symbols &amp; Syntax Reference (What Does <code>*</code>, <code>/</code>, <code>-</code>, <code>7</code> Mean?)
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {CRON_TOKENS_GUIDE.map((item) => (
            <div
              key={item.symbol}
              className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 space-y-1 text-xs"
            >
              <div className="flex items-center gap-2">
                <code className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {item.symbol}
                </code>
                <span className="font-bold text-slate-800 dark:text-zinc-200">{item.meaning}</span>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-zinc-400">{item.example}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
