import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { transformList, type ListTransformOptions } from '../cron-list/cron-list.logic'

export default function ListConverterTool() {
  const [listInput, setListInput] = useState(
    'api-gateway\nauth-service\napi-gateway\nbilling-worker\n  cache-redis  \nmetrics-exporter',
  )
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

  const listResult = useMemo(() => transformList(listInput, listOpts), [listInput, listOpts])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📋</span>
          <span>List Converter &amp; Deduplicator</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Trim, deduplicate, sort, re-case, wrap items with custom prefix/suffix quotes or SQL tuples, and join with custom separators.
        </p>
      </header>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'SQL IN (...) Tuple', opts: { prefix: "'", suffix: "'", separator: ', ', sort: 'asc' as const } },
              { label: 'JSON Strings', opts: { prefix: '"', suffix: '"', separator: ', ', sort: 'asc' as const } },
              { label: 'Markdown Bullets', opts: { prefix: '- ', suffix: '', separator: '\n', sort: 'none' as const } },
              { label: 'Plain Lines (Unique Sorted)', opts: { prefix: '', suffix: '', separator: '\n', sort: 'asc' as const } },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setListOpts((o) => ({ ...o, ...preset.opts }))}
                className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-semibold hover:border-emerald-500/60"
              >
                Preset: {preset.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setListInput('api-gateway\nauth-service\napi-gateway\nbilling-worker\n  cache-redis  \nmetrics-exporter')
              setListOpts({
                trimItems: true,
                removeEmpty: true,
                deduplicate: true,
                sort: 'asc',
                caseMode: 'keep',
                prefix: '"',
                suffix: '"',
                separator: ', ',
              })
            }}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
          >
            ↺ Reset
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={listOpts.trimItems}
              onChange={(e) => setListOpts((o) => ({ ...o, trimItems: e.target.checked }))}
            />
            Trim whitespace
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={listOpts.removeEmpty}
              onChange={(e) => setListOpts((o) => ({ ...o, removeEmpty: e.target.checked }))}
            />
            Remove empty lines
          </label>
          <label className="flex items-center gap-2 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={listOpts.deduplicate}
              onChange={(e) => setListOpts((o) => ({ ...o, deduplicate: e.target.checked }))}
            />
            Deduplicate items
          </label>
          <select
            value={listOpts.sort}
            onChange={(e) => setListOpts((o) => ({ ...o, sort: e.target.value as ListTransformOptions['sort'] }))}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1.5 font-semibold"
          >
            <option value="none">Sort: Keep order</option>
            <option value="asc">Sort: A → Z</option>
            <option value="desc">Sort: Z → A</option>
            <option value="reverse">Reverse order</option>
          </select>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Prefix</label>
            <input
              type="text"
              value={listOpts.prefix}
              onChange={(e) => setListOpts((o) => ({ ...o, prefix: e.target.value }))}
              placeholder="Prefix"
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Suffix</label>
            <input
              type="text"
              value={listOpts.suffix}
              onChange={(e) => setListOpts((o) => ({ ...o, suffix: e.target.value }))}
              placeholder="Suffix"
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Separator</label>
            <input
              type="text"
              value={listOpts.separator === '\n' ? '\\n' : listOpts.separator}
              onChange={(e) =>
                setListOpts((o) => ({ ...o, separator: e.target.value === '\\n' ? '\n' : e.target.value }))
              }
              placeholder="Separator (e.g. , or \n)"
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Case</label>
            <select
              value={listOpts.caseMode}
              onChange={(e) => setListOpts((o) => ({ ...o, caseMode: e.target.value as ListTransformOptions['caseMode'] }))}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1"
            >
              <option value="keep">Keep case</option>
              <option value="lower">lowercase</option>
              <option value="upper">UPPERCASE</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase text-slate-500">Input Lines</span>
            <textarea
              rows={10}
              value={listInput}
              onChange={(e) => setListInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Output ({listResult.count} items)</span>
              <CopyButton text={listResult.output} />
            </div>
            <textarea
              readOnly
              rows={10}
              value={listResult.output}
              className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
