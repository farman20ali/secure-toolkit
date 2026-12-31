import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import {
  addDateOffset,
  calculateDateDifference,
  formatDateWithPattern,
  formatLocalDateTimeInput,
  parseFlexibleDate,
  type DateOffsetUnit,
} from './datetime-converter.logic'

const CUSTOM_FORMAT_PRESETS = [
  { label: 'yyyy-MM-dd HH:mm:ss', pattern: 'yyyy-MM-dd HH:mm:ss' },
  { label: 'yyyy-dd-ss', pattern: 'yyyy-dd-ss' },
  { label: 'dd/MM/yyyy', pattern: 'dd/MM/yyyy' },
  { label: 'MM-dd-yyyy hh:mm A', pattern: 'MM-dd-yyyy hh:mm A' },
  { label: 'EEE, MMM dd yyyy HH:mm', pattern: 'EEE, MMM dd yyyy HH:mm' },
  { label: 'yyyyMMdd_HHmmss', pattern: 'yyyyMMdd_HHmmss' },
  { label: "yyyy-MM-dd'T'HH:mm:ssZ", pattern: "yyyy-MM-dd'T'HH:mm:ssZ" },
]

function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const QUICK_EXAMPLES = [
  { label: 'Now', getVal: () => formatLocalDateTimeInput(new Date()) },
  {
    label: 'Today 00:00',
    getVal: () => `${formatDateWithPattern(new Date(), 'yyyy-MM-dd')} 00:00:00`,
  },
  { label: 'Unix Epoch (0)', getVal: () => '0' },
  { label: 'Y2K', getVal: () => '2000-01-01T00:00:00Z' },
  { label: '2038 Overflow Edge', getVal: () => '2147483647' },
  { label: 'RFC 2822 Sample', getVal: () => 'Sat, 26 Dec 2026 12:00:00 GMT' },
]

export default function DateTimeConverterTool() {
  const [input, setInput] = useState(() => formatLocalDateTimeInput(new Date()))
  const [hint, setHint] = useState<'auto' | 'unix-s' | 'unix-ms' | 'excel'>('auto')
  const [customPattern, setCustomPattern] = useState('yyyy-MM-dd HH:mm:ss')
  const [customFormatUtc, setCustomFormatUtc] = useState(false)
  const [offsetAmount, setOffsetAmount] = useState(1)
  const [offsetUnit, setOffsetUnit] = useState<DateOffsetUnit>('weeks')
  const [compareDateInput, setCompareDateInput] = useState(() => {
    const nextWeek = new Date(Date.now() + 7 * 86400 * 1000)
    return toDateTimeLocalValue(nextWeek)
  })

  const result = useMemo(() => parseFlexibleDate(input, hint), [input, hint])

  const customFormattedDate = useMemo(() => {
    if (!result.valid || !result.date) return ''
    return formatDateWithPattern(result.date, customPattern, customFormatUtc)
  }, [result, customPattern, customFormatUtc])

  const pickerValue = useMemo(() => {
    if (!result.valid || !result.date) return ''
    return toDateTimeLocalValue(result.date)
  }, [result])

  const applyOffset = (delta: number, unit: DateOffsetUnit) => {
    const base = result.valid && result.date ? result.date : new Date()
    const next = addDateOffset(base, delta, unit)
    setHint('auto')
    setInput(formatLocalDateTimeInput(next))
  }

  const diffBetweenDates = useMemo(() => {
    if (!result.valid || !result.date || !compareDateInput) return null
    const target = new Date(compareDateInput)
    if (Number.isNaN(target.getTime())) return null
    return calculateDateDifference(result.date, target)
  }, [result, compareDateInput])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📅</span>
          <span>Date-Time, Calendar &amp; Date Math Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Pick dates from a calendar or paste Unix timestamps/ISO/RFC/Excel strings, convert across world &amp; Unicode calendars, and add or subtract weeks, days, months, or hours.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-5">
        {/* Quick Examples & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold uppercase text-slate-500 mr-1">Insert Example:</span>
            {QUICK_EXAMPLES.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => {
                  setHint('auto')
                  setInput(ex.getVal())
                }}
                className="rounded-md border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-semibold hover:border-emerald-500"
              >
                {ex.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setInput(formatLocalDateTimeInput(new Date()))
              setHint('auto')
              setCustomPattern('yyyy-MM-dd HH:mm:ss')
              setCustomFormatUtc(false)
              setOffsetAmount(1)
              setOffsetUnit('weeks')
              setCompareDateInput(toDateTimeLocalValue(new Date(Date.now() + 7 * 86400 * 1000)))
            }}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
          >
            ↺ Reset All
          </button>
        </div>

        {/* Text Input + Native Calendar Picker */}
        <div className="grid gap-3 md:grid-cols-3">
          <div className="md:col-span-2 flex flex-wrap gap-2 items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="yyyy-MM-dd HH:mm:ss, Unix timestamp, ISO, RFC 2822, or Excel..."
              className="flex-1 min-w-52 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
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
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase text-slate-500">
              Select Date &amp; Time from Calendar
            </label>
            <input
              type="datetime-local"
              step="1"
              value={pickerValue}
              onChange={(e) => {
                if (!e.target.value) return
                const picked = new Date(e.target.value)
                if (Number.isNaN(picked.getTime())) return
                setHint('auto')
                setInput(formatLocalDateTimeInput(picked))
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
            />
          </div>
        </div>

        {/* Date Arithmetic Controls (+ / - Weeks, Days, Months, Years) */}
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/60 p-4 space-y-3">
          <div className="text-xs font-bold uppercase text-slate-500">
            Date Arithmetic (Shift Forward or Backward)
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { label: '−1 Week', delta: -1, unit: 'weeks' as const },
              { label: '−1 Day', delta: -1, unit: 'days' as const },
              { label: '−1 Hour', delta: -1, unit: 'hours' as const },
              { label: '+1 Hour', delta: 1, unit: 'hours' as const },
              { label: '+1 Day', delta: 1, unit: 'days' as const },
              { label: '+1 Week', delta: 1, unit: 'weeks' as const },
              { label: '+1 Month', delta: 1, unit: 'months' as const },
              { label: '+1 Year', delta: 1, unit: 'years' as const },
            ].map((btn) => (
              <button
                key={btn.label}
                type="button"
                onClick={() => applyOffset(btn.delta, btn.unit)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1 font-semibold hover:border-emerald-500"
              >
                {btn.label}
              </button>
            ))}

            <div className="flex items-center gap-1.5 ml-auto">
              <input
                type="number"
                min={1}
                max={9999}
                value={offsetAmount}
                onChange={(e) => setOffsetAmount(Math.max(1, Number(e.target.value) || 1))}
                className="w-16 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 font-mono"
              />
              <select
                value={offsetUnit}
                onChange={(e) => setOffsetUnit(e.target.value as DateOffsetUnit)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1 font-semibold"
              >
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
              <button
                type="button"
                onClick={() => applyOffset(-offsetAmount, offsetUnit)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 font-bold hover:border-amber-500"
              >
                − Subtract
              </button>
              <button
                type="button"
                onClick={() => applyOffset(offsetAmount, offsetUnit)}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-500"
              >
                + Add
              </button>
            </div>
          </div>
        </div>

        {result.valid ? (
          <div className="space-y-5">
            {/* Custom Format Selector & Pattern Builder */}
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  Custom Date Format Converter (e.g. yyyy-MM-dd HH:mm:ss, yyyy-dd-ss, dd/MM/yyyy)
                </span>
                <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customFormatUtc}
                    onChange={(e) => setCustomFormatUtc(e.target.checked)}
                  />
                  Format in UTC (uncheck for Local TZ)
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {CUSTOM_FORMAT_PRESETS.map((p) => (
                  <button
                    key={p.pattern}
                    type="button"
                    onClick={() => setCustomPattern(p.pattern)}
                    className={`rounded-md border px-2.5 py-1 font-mono font-semibold transition ${customPattern === p.pattern
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : 'border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-emerald-500'
                      }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 items-center">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Format Pattern (tokens: yyyy, MM, MMM, dd, EEE, HH, hh, mm, ss, SSS, A, Z)
                  </label>
                  <input
                    type="text"
                    value={customPattern}
                    onChange={(e) => setCustomPattern(e.target.value)}
                    placeholder="yyyy-MM-dd HH:mm:ss"
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Formatted Output</div>
                    <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 break-all">
                      {customFormattedDate || '—'}
                    </div>
                  </div>
                  <CopyButton text={customFormattedDate} />
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'ISO 8601 (UTC)', value: result.isoUtc ?? '' },
                { label: 'ISO 8601 (Local Offset)', value: result.isoLocal ?? '' },
                { label: 'Unix Timestamp (seconds)', value: String(result.unixSeconds ?? '') },
                { label: 'Unix Timestamp (ms)', value: String(result.unixMillis ?? '') },
                { label: 'RFC 2822 / HTTP Date', value: result.rfc2822 ?? '' },
                { label: 'SQL Datetime (UTC)', value: result.sqlDatetime ?? '' },
                { label: 'Local Readable', value: result.localReadable ?? '' },
                { label: 'Filename-Safe Timestamp', value: result.fileTimestamp ?? '' },
                { label: 'Excel Serial Date', value: String(result.excelSerial ?? '') },
                { label: 'Julian Day Number', value: String(result.julianDay ?? '') },
                {
                  label: 'ISO Week / Day of Year',
                  value: `Week ${result.isoWeek} • Day ${result.dayOfYear} ${result.clockEmoji}`,
                },
                { label: 'Relative Delta', value: result.relative ?? '' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3 min-w-0"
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

            {/* Unicode Regional Calendar Systems */}
            {result.unicodeCalendars && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">
                  Unicode &amp; International Calendar Representations
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {result.unicodeCalendars.map((cal) => (
                    <div
                      key={cal.label}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5 min-w-0"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase text-slate-500">{cal.label}</div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-zinc-200 break-words">
                          {cal.value}
                        </div>
                      </div>
                      <CopyButton text={cal.value} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Date Duration Calculator */}
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold uppercase text-slate-500">Compare vs Target Date:</span>
                  <input
                    type="datetime-local"
                    step="1"
                    value={compareDateInput}
                    onChange={(e) => setCompareDateInput(e.target.value)}
                    className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setCompareDateInput(toDateTimeLocalValue(new Date()))}
                    className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 font-semibold hover:border-emerald-500"
                  >
                    Today / Now
                  </button>
                </div>
                {diffBetweenDates && (
                  <div className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    {diffBetweenDates.direction === 'same'
                      ? 'Target is the exact same date & time'
                      : `Target is ${diffBetweenDates.summary} ${diffBetweenDates.direction}`}
                  </div>
                )}
              </div>

              {diffBetweenDates && (
                <div className="grid gap-2 grid-cols-2 sm:grid-cols-5">
                  {[
                    {
                      label: 'Years',
                      value: String(diffBetweenDates.years),
                      total: `${diffBetweenDates.totalYears} total yrs`,
                    },
                    {
                      label: 'Days',
                      value: String(diffBetweenDates.days),
                      total: `${diffBetweenDates.totalDays} total days`,
                    },
                    {
                      label: 'Hours',
                      value: String(diffBetweenDates.hours),
                      total: `${diffBetweenDates.totalHours} total hrs`,
                    },
                    {
                      label: 'Minutes',
                      value: String(diffBetweenDates.minutes),
                      total: `${diffBetweenDates.totalMinutes} total mins`,
                    },
                    {
                      label: 'Seconds',
                      value: String(diffBetweenDates.seconds),
                      total: `${diffBetweenDates.totalSeconds} total secs`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2"
                    >
                      <div className="text-[10px] font-bold uppercase text-slate-500">{item.label}</div>
                      <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        {item.value}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">{item.total}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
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
