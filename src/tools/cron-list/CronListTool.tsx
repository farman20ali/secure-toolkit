import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { analyzeCronExpression, transformList, type ListTransformOptions } from './cron-list.logic'

const CRON_PRESETS = [
  { label: 'Every 5 mins', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily Midnight', expr: '0 0 * * *' },
  { label: 'Weekdays 9 AM', expr: '0 9 * * 1-5' },
  { label: 'Weekly Sunday', expr: '0 0 * * 0' },
]

const CRON_LIST_TABS = ['cron', 'list'] as const

export default function CronListTool() {
  const [tab, setTab] = useTabParam(CRON_LIST_TABS, 'cron')

  const [cronExpr, setCronExpr] = useState('*/15 9-17 * * 1-5')

  const [listInput, setListInput] = useState('api-gateway\nauth-service\napi-gateway\nbilling-worker\n  cache-redis  ')
  const [listOpts, setListOpts] = useState<ListTransformOptions>({
    trimItems: true,
    removeEmpty: true,
    deduplicate: true,
    sort: 'asc',
    caseMode: 'keep',
    prefix: '"',
    suffix: '"',
    separator: ', ',
  })

  const cronAnalysis = useMemo(() => analyzeCronExpression(cronExpr, 8), [cronExpr])
  const listResult = useMemo(() => transformList(listInput, listOpts), [listInput, listOpts])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🗓️</span>
          <span>Crontab Generator &amp; List Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Parse and simulate cron schedules (with upcoming UTC run timestamps) and deduplicate/sort/wrap text lists.
        </p>
      </header>

      <div className="flex gap-4 border-b border-slate-200 dark:border-zinc-800">
        {[
          { id: 'cron', label: 'Crontab Schedule Builder' },
          { id: 'list', label: 'List Converter & Deduplicator' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'cron' | 'list')}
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

      {tab === 'cron' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {CRON_PRESETS.map((p) => (
              <button
                key={p.expr}
                type="button"
                onClick={() => setCronExpr(p.expr)}
                className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 text-xs font-semibold hover:border-emerald-500/50"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={cronExpr}
              onChange={(e) => setCronExpr(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-3 font-mono text-base font-bold"
            />
            <CopyButton text={cronExpr} />
          </div>

          <div className="text-[11px] text-slate-500 font-mono">
            Format: minute (0-59) • hour (0-23) • day-of-month (1-31) • month (1-12 or JAN-DEC) • weekday (0-7 or SUN-SAT), or macros like @daily, @hourly, @weekly
          </div>

          {cronAnalysis.valid ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                {cronAnalysis.humanReadable}
              </div>
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Next 8 Scheduled Runs (UTC)</div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {cronAnalysis.nextRuns.map((run) => (
                    <div
                      key={run}
                      className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
                    >
                      {run}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
              {cronAnalysis.error}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={listOpts.trimItems}
                onChange={(e) => setListOpts((o) => ({ ...o, trimItems: e.target.checked }))}
              />
              Trim items
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={listOpts.removeEmpty}
                onChange={(e) => setListOpts((o) => ({ ...o, removeEmpty: e.target.checked }))}
              />
              Remove empty lines
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={listOpts.deduplicate}
                onChange={(e) => setListOpts((o) => ({ ...o, deduplicate: e.target.checked }))}
              />
              Deduplicate
            </label>
            <select
              value={listOpts.sort}
              onChange={(e) => setListOpts((o) => ({ ...o, sort: e.target.value as ListTransformOptions['sort'] }))}
              className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1"
            >
              <option value="none">Sort: Keep order</option>
              <option value="asc">Sort: A → Z</option>
              <option value="desc">Sort: Z → A</option>
              <option value="reverse">Reverse order</option>
            </select>
            <input
              type="text"
              value={listOpts.prefix}
              onChange={(e) => setListOpts((o) => ({ ...o, prefix: e.target.value }))}
              placeholder="Prefix"
              className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
            />
            <input
              type="text"
              value={listOpts.suffix}
              onChange={(e) => setListOpts((o) => ({ ...o, suffix: e.target.value }))}
              placeholder="Suffix"
              className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
            />
            <input
              type="text"
              value={listOpts.separator}
              onChange={(e) => setListOpts((o) => ({ ...o, separator: e.target.value }))}
              placeholder="Separator (e.g. , )"
              className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
            />
            <select
              value={listOpts.caseMode}
              onChange={(e) => setListOpts((o) => ({ ...o, caseMode: e.target.value as ListTransformOptions['caseMode'] }))}
              className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1"
            >
              <option value="keep">Case: Keep</option>
              <option value="lower">Case: lowercase</option>
              <option value="upper">Case: UPPERCASE</option>
            </select>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={8}
              value={listInput}
              onChange={(e) => setListInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Output ({listResult.count} items)</span>
                <CopyButton text={listResult.output} />
              </div>
              <textarea
                readOnly
                rows={8}
                value={listResult.output}
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
