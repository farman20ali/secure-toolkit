import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { parseFlexibleDate } from './datetime-converter.logic'

export default function DateTimeConverterTool() {
  const [input, setInput] = useState(() => String(Math.floor(Date.now() / 1000)))
  const [hint, setHint] = useState<'auto' | 'unix-s' | 'unix-ms' | 'excel'>('auto')

  const result = useMemo(() => parseFlexibleDate(input, hint), [input, hint])

  const setNow = () => {
    setHint('auto')
    setInput(String(Math.floor(Date.now() / 1000)))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📅</span>
          <span>Date-Time &amp; Epoch Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert Unix timestamps (seconds/ms), ISO 8601, RFC 2822, UTC/Local time, and Excel serial dates.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="flex flex-wrap gap-2 items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Unix timestamp, ISO date, RFC 2822, or Excel serial..."
            className="flex-1 min-w-56 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
          />
          <select
            value={hint}
            onChange={(e) => setHint(e.target.value as 'auto' | 'unix-s' | 'unix-ms' | 'excel')}
            className="rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2.5 text-xs font-semibold"
          >
            <option value="auto">Auto-detect</option>
            <option value="unix-s">Unix Seconds</option>
            <option value="unix-ms">Unix Milliseconds</option>
            <option value="excel">Excel Serial Date</option>
          </select>
          <button
            type="button"
            onClick={setNow}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
          >
            Now
          </button>
        </div>

        {result.valid ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: 'ISO 8601 (UTC)', value: result.isoUtc ?? '' },
              { label: 'Unix Timestamp (seconds)', value: String(result.unixSeconds ?? '') },
              { label: 'Unix Timestamp (ms)', value: String(result.unixMillis ?? '') },
              { label: 'RFC 2822 / HTTP Date', value: result.rfc2822 ?? '' },
              { label: 'Local Time', value: result.localReadable ?? '' },
              { label: 'Excel Serial Date', value: String(result.excelSerial ?? '') },
              { label: 'Relative Delta', value: result.relative ?? '' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500">{row.label}</div>
                  <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                    {row.value}
                  </div>
                </div>
                <CopyButton text={row.value} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {result.error}
          </div>
        )}
      </div>
    </div>
  )
}
