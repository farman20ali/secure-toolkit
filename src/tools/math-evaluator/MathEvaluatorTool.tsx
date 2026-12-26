import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { evaluateMathExpression } from './math-evaluator.logic'

const EXAMPLES = [
  '2 + 3 * 4 ^ 2',
  '(1024 * 8) / 100',
  'sqrt(144) + 5!',
  'sin(pi / 4) * cos(pi / 4)',
  'log2(4096) + ln(e ^ 3)',
  'round(hypot(3, 4) * 100) / 100',
]

export default function MathEvaluatorTool() {
  const [expression, setExpression] = useState('2 ^ 10 + sqrt(144)')

  const evaluation = useMemo(() => {
    if (!expression.trim()) return { ok: true as const, value: '' }
    try {
      const val = evaluateMathExpression(expression)
      return { ok: true as const, value: String(val) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) }
    }
  }, [expression])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧮</span>
          <span>Safe Math Expression Evaluator</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Evaluate arithmetic, powers, factorials, trigonometry, and logarithms using a safe recursive-descent parser (zero <code>eval()</code>).
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="space-y-2">
          <label htmlFor="math-expr" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
            Expression
          </label>
          <input
            id="math-expr"
            type="text"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            placeholder="e.g. (2 + 3) * 4 ^ 2 + sqrt(81)"
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-3 font-mono text-base text-slate-900 dark:text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setExpression(ex)}
              className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-950 px-2.5 py-1 font-mono text-xs text-slate-700 dark:text-zinc-300 hover:border-emerald-500/50 transition"
            >
              {ex}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-500">
              Result
            </div>
            {evaluation.ok ? (
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 break-all">
                {evaluation.value || '—'}
              </div>
            ) : (
              <div className="mt-1 text-sm font-medium text-red-600 dark:text-red-400">
                {evaluation.error}
              </div>
            )}
          </div>
          {evaluation.ok && evaluation.value && <CopyButton text={evaluation.value} />}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/30 p-4 text-xs text-slate-600 dark:text-zinc-400 space-y-1">
        <div className="font-bold text-slate-800 dark:text-zinc-200">Supported Functions &amp; Constants</div>
        <p>
          <strong>Operators:</strong> <code>+</code> <code>-</code> <code>*</code> <code>/</code> <code>%</code> <code>^</code> (power) <code>!</code> (factorial)
        </p>
        <p>
          <strong>Constants:</strong> <code>pi</code>, <code>e</code>, <code>tau</code>, <code>phi</code>, <code>ln2</code>, <code>ln10</code>
        </p>
        <p>
          <strong>Functions:</strong> <code>sqrt</code>, <code>cbrt</code>, <code>abs</code>, <code>sin</code>, <code>cos</code>, <code>tan</code>, <code>asin</code>, <code>acos</code>, <code>atan</code>, <code>log</code>, <code>log2</code>, <code>ln</code>, <code>exp</code>, <code>floor</code>, <code>ceil</code>, <code>round</code>, <code>pow(a,b)</code>, <code>min(...)</code>, <code>max(...)</code>, <code>hypot(...)</code>
        </p>
      </div>
    </div>
  )
}
