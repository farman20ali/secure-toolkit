import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  computeStructuralJsonDiff,
  parseStructuredData,
  serializeStructuredData,
  type StructuredFormat,
} from './data-converter.logic'

const SAMPLE_JSON = `{
  "service": "secure-toolkit",
  "version": 2,
  "features": ["yaml", "toml", "xml", "csv"],
  "security": {
    "csp": true,
    "tlsMin": "1.3"
  }
}`

const DATA_CONVERTER_TABS = ['convert', 'diff'] as const

export default function DataConverterTool() {
  const [tab, setTab] = useTabParam(DATA_CONVERTER_TABS, 'convert')
  const [sourceFormat, setSourceFormat] = useState<StructuredFormat>('json')
  const [targetFormat, setTargetFormat] = useState<StructuredFormat>('yaml')
  const [sourceText, setSourceText] = useState(SAMPLE_JSON)
  const [neutralizeCsv, setNeutralizeCsv] = useState(true)

  const [leftJson, setLeftJson] = useState('{\n  "port": 8080,\n  "tls": false,\n  "roles": ["user"]\n}')
  const [rightJson, setRightJson] = useState('{\n  "port": 8443,\n  "tls": true,\n  "roles": ["user", "admin"]\n}')

  const conversion = useMemo(() => {
    try {
      const parsed = parseStructuredData(sourceText, sourceFormat)
      const output = serializeStructuredData(parsed, targetFormat, { neutralizeCsvFormulas: neutralizeCsv })
      return { ok: true as const, output }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [sourceText, sourceFormat, targetFormat, neutralizeCsv])

  const diffResult = useMemo(() => {
    try {
      const l = JSON.parse(leftJson)
      const r = JSON.parse(rightJson)
      return { ok: true as const, diffs: computeStructuralJsonDiff(l, r) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [leftJson, rightJson])

  const formats: StructuredFormat[] = ['json', 'yaml', 'toml', 'xml', 'csv']

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🔄</span>
          <span>Structured Data Converter &amp; JSON Diff</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert between JSON, YAML, TOML, XML, and CSV (with CSV formula-injection guard), or run a structural JSON diff.
        </p>
      </header>

      <div className="flex gap-4 border-b border-slate-200 dark:border-zinc-800">
        {[
          { id: 'convert', label: 'JSON / YAML / TOML / XML / CSV Converter' },
          { id: 'diff', label: 'Structural JSON Diff' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'convert' | 'diff')}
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

      {tab === 'convert' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="font-semibold">From:</label>
              <select
                value={sourceFormat}
                onChange={(e) => setSourceFormat(e.target.value as StructuredFormat)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono uppercase"
              >
                {formats.map((f) => (
                  <option key={f} value={f}>{f.toUpperCase()}</option>
                ))}
              </select>
              <span className="font-bold">→</span>
              <label className="font-semibold">To:</label>
              <select
                value={targetFormat}
                onChange={(e) => setTargetFormat(e.target.value as StructuredFormat)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono uppercase"
              >
                {formats.map((f) => (
                  <option key={f} value={f}>{f.toUpperCase()}</option>
                ))}
              </select>
            </div>

            {targetFormat === 'csv' && (
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input type="checkbox" checked={neutralizeCsv} onChange={(e) => setNeutralizeCsv(e.target.checked)} />
                Neutralize CSV formula injection (=, +, -, @)
              </label>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={14}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">{targetFormat.toUpperCase()} Output</span>
                {conversion.ok && <CopyButton text={conversion.output} />}
              </div>
              {conversion.ok ? (
                <textarea
                  readOnly
                  rows={14}
                  value={conversion.output}
                  className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400"
                />
              ) : (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
                  {conversion.error}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <textarea
              rows={10}
              value={leftJson}
              onChange={(e) => setLeftJson(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
            <textarea
              rows={10}
              value={rightJson}
              onChange={(e) => setRightJson(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
          </div>

          {diffResult.ok ? (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">
                Structural Differences ({diffResult.diffs.length})
              </div>
              {diffResult.diffs.length === 0 ? (
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  ✅ Objects are structurally identical.
                </div>
              ) : (
                <div className="space-y-2">
                  {diffResult.diffs.map((d, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-bold">{d.path}</span>
                      <span
                        className={
                          d.kind === 'added'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : d.kind === 'removed'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {d.kind === 'added' && `+ ${JSON.stringify(d.rightValue)}`}
                        {d.kind === 'removed' && `- ${JSON.stringify(d.leftValue)}`}
                        {d.kind === 'changed' && `${JSON.stringify(d.leftValue)} → ${JSON.stringify(d.rightValue)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-red-500">{diffResult.error}</div>
          )}
        </div>
      )}
    </div>
  )
}
