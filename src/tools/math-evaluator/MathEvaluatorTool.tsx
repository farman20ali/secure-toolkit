import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import mathSymbolsData from '../../data/math-keyboard-symbols.json'
import { evaluateMathExpression, normalizeMathExpression } from './math-evaluator.logic'

interface SymbolEntry {
  char: string
  name: string
  category: string
  latex: string
  evalTemplate?: string
  explanation: string
  example: string
}

const EVAL_TEMPLATE_MAP: Record<string, string> = {
  '√': 'sqrt()',
  '∛': 'cbrt()',
  '∜': 'nthroot(, 4)',
  '×': ' * ',
  '÷': ' / ',
  '−': ' - ',
  '·': ' * ',
  'π': 'pi',
  'τ': 'tau',
  'φ': 'phi',
  '²': '^2',
  '³': '^3',
  '⁰': '^0',
  '¹': '^1',
}

function resolveEvalInsertion(sym: SymbolEntry): { snippet: string; supported: boolean } {
  if (sym.evalTemplate) return { snippet: sym.evalTemplate, supported: true }
  if (sym.char in EVAL_TEMPLATE_MAP) return { snippet: EVAL_TEMPLATE_MAP[sym.char]!, supported: true }
  if (/^[+\-*/%^!().0-9]$/.test(sym.char)) return { snippet: sym.char, supported: true }
  return { snippet: sym.char, supported: false }
}

const FUNCTION_DOCS: { sig: string; example: string; desc: string }[] = [
  { sig: 'sqrt(x)', example: 'sqrt(144)', desc: 'Square root of x (also accepts √144 or √(144))' },
  { sig: 'cbrt(x)', example: 'cbrt(27)', desc: 'Cube root of x (also accepts ∛27)' },
  { sig: 'hypot(a, b, ...)', example: 'hypot(3, 4)', desc: 'Euclidean hypotenuse √(a² + b² + ...)' },
  { sig: 'pow(a, b)', example: 'pow(2, 10)', desc: 'Raises base a to exponent b (same as 2 ^ 10)' },
  { sig: 'abs(x)', example: 'abs(-42.5)', desc: 'Absolute value' },
  { sig: 'round / floor / ceil / trunc', example: 'round(3.6) + floor(2.9)', desc: 'Rounding modes to nearest, down, up, or toward zero' },
  { sig: 'log / log2 / ln / exp', example: 'log2(1024) + ln(e ^ 2)', desc: 'Base-10 log, base-2 log, natural log, and eˣ' },
  { sig: 'sin / cos / tan / asin / acos / atan', example: 'sin(pi / 2) + cos(0)', desc: 'Trigonometric & inverse trig functions (radians)' },
  { sig: 'min(...) / max(...)', example: 'max(10, 42, 7) - min(3, 9)', desc: 'Smallest or largest argument from any list' },
  { sig: 'nthroot(x, n)', example: 'nthroot(81, 4)', desc: 'Calculates the nth root of x (e.g. 4th root of 81 = 3)' },
]

const SYMBOLS: SymbolEntry[] = mathSymbolsData as SymbolEntry[]
const SYMBOL_CATEGORIES = ['All', ...Array.from(new Set(SYMBOLS.map((s) => s.category)))]

const PRINTABLE_ASCII_ALL = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')
const KEYBOARD_SYMBOLS_STRING = SYMBOLS.filter((s) => s.category === 'Keyboard Symbols')
  .map((s) => s.char)
  .join(' ')
const MATH_SYMBOLS_STRING = SYMBOLS.filter(
  (s) => s.category === 'Math Operators' || s.category === 'Relations & Logic' || s.category === 'Greek Letters',
)
  .map((s) => s.char)
  .join(' ')

const MATH_TABS = ['evaluator', 'symbols'] as const

const EXAMPLES = [
  '2 + 3 * 4 ^ 2',
  '(1024 * 8) / 100',
  'sqrt(144) + 5!',
  'sin(pi / 4) * cos(pi / 4)',
  'log2(4096) + ln(e ^ 3)',
  'round(hypot(3, 4) * 100) / 100',
]

export default function MathEvaluatorTool() {
  const [tab, setTab] = useTabParam(MATH_TABS, 'evaluator')
  const [expression, setExpression] = useState('2 ^ 10 + sqrt(144)')

  // Symbol library filters
  const [symbolQuery, setSymbolQuery] = useState('')
  const [symbolCategory, setSymbolCategory] = useState('All')

  const normalizedPreview = useMemo(() => normalizeMathExpression(expression), [expression])

  const evaluation = useMemo(() => {
    if (!expression.trim()) return { ok: true as const, value: '' }
    try {
      const val = evaluateMathExpression(expression)
      return { ok: true as const, value: String(val) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) }
    }
  }, [expression])

  const filteredSymbols = useMemo(() => {
    const q = symbolQuery.trim().toLowerCase()
    return SYMBOLS.filter((s) => {
      if (symbolCategory !== 'All' && s.category !== symbolCategory) return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.char.toLowerCase().includes(q) ||
        s.latex.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.explanation.toLowerCase().includes(q) ||
        s.example.toLowerCase().includes(q)
      )
    })
  }, [symbolQuery, symbolCategory])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧮</span>
          <span>Safe Math Evaluator &amp; Symbol Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Evaluate arithmetic expressions safely (zero <code>eval()</code>), or browse &amp; copy every math operator, Greek letter, and keyboard special character.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
        <div className="flex gap-4">
          {[
            { id: 'evaluator', label: 'Math Expression Evaluator' },
            { id: 'symbols', label: 'Math & Keyboard Symbols / Characters' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'evaluator' | 'symbols')}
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
        <button
          type="button"
          onClick={() => {
            if (tab === 'evaluator') {
              setExpression('2 ^ 10 + sqrt(144)')
            } else {
              setSymbolQuery('')
              setSymbolCategory('All')
            }
          }}
          className="mb-2 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset {tab === 'evaluator' ? 'Expression' : 'Filters'}
        </button>
      </div>

      {tab === 'evaluator' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="math-expr" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                  Expression (supports Unicode √, ∛, ×, ÷, −, π, ² or function syntax)
                </label>
                {normalizedPreview && normalizedPreview !== expression.trim() && (
                  <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    Parsed as: <strong>{normalizedPreview}</strong>
                  </span>
                )}
              </div>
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

          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/30 p-5 text-xs text-slate-600 dark:text-zinc-400 space-y-3">
            <div className="font-bold text-slate-800 dark:text-zinc-200">
              Supported Operators, Constants &amp; Functions (click any function to test it)
            </div>
            <p>
              <strong>Operators:</strong> <code>+</code> <code>-</code> <code>−</code> <code>*</code> <code>×</code> <code>/</code> <code>÷</code> <code>%</code> <code>^</code> (power) <code>!</code> (factorial) <code>√x</code> <code>∛x</code>
              {' • '}
              <strong>Constants:</strong> <code>pi</code> (<code>π</code>), <code>e</code>, <code>tau</code> (<code>τ</code>), <code>phi</code> (<code>φ</code>), <code>ln2</code>, <code>ln10</code>
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {FUNCTION_DOCS.map((fn) => (
                <button
                  key={fn.sig}
                  type="button"
                  onClick={() => setExpression(fn.example)}
                  className="text-left rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 hover:border-emerald-500 transition space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-bold text-emerald-600 dark:text-emerald-400">{fn.sig}</code>
                    <span className="font-mono text-[10px] text-sky-600 dark:text-sky-400">Try: {fn.example}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400">{fn.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Bulk Copy Actions */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Bulk Copy Packs ({SYMBOLS.length} cataloged symbols &amp; keyboard keys):
            </div>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={PRINTABLE_ASCII_ALL} label="Copy All Printable Keyboard ASCII (95 chars)" />
              <CopyButton text={KEYBOARD_SYMBOLS_STRING} label="Copy Keyboard Special Symbols" />
              <CopyButton text={MATH_SYMBOLS_STRING} label="Copy All Math & Greek Symbols" />
              <CopyButton text={filteredSymbols.map((s) => s.char).join(' ')} label={`Copy Filtered (${filteredSymbols.length})`} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={symbolQuery}
                onChange={(e) => setSymbolQuery(e.target.value)}
                placeholder="Search math or keyboard character (e.g. integral, alpha, backslash, cmd, <=)..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 text-sm"
              />
              <span className="text-xs font-semibold text-slate-500 flex items-center px-1">
                {filteredSymbols.length} shown
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {SYMBOL_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSymbolCategory(cat)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    symbolCategory === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredSymbols.map((sym) => (
                <div
                  key={`${sym.category}-${sym.name}-${sym.char}`}
                  className="flex flex-col justify-between gap-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`flex h-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-mono font-bold text-emerald-600 dark:text-emerald-400 ${
                        sym.char.length > 2 ? 'min-w-[3.25rem] px-2 text-xs' : 'w-10 text-xl'
                      }`}
                    >
                      {sym.char}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 break-words">{sym.name}</div>
                      <div className="text-[10px] text-slate-500">{sym.category}</div>
                      <div className="font-mono text-[10px] text-slate-500 truncate">LaTeX: {sym.latex}</div>
                    </div>
                  </div>
                  <div className="space-y-1 text-[11px] leading-snug">
                    <p className="text-slate-600 dark:text-zinc-400">{sym.explanation}</p>
                    <div className="rounded-md border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-1 font-mono text-[10px] text-sky-700 dark:text-sky-300 break-words">
                      <span className="font-sans font-semibold text-slate-400">Ex: </span>
                      {sym.example}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <CopyButton text={sym.char} label="Copy Char" />
                    <CopyButton text={sym.latex} label="LaTeX" />
                    {(() => {
                      const mapped = resolveEvalInsertion(sym)
                      if (!mapped.supported) return null
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setExpression((prev) =>
                              prev.trim() ? `${prev}${mapped.snippet}` : mapped.snippet,
                            )
                            setTab('evaluator')
                          }}
                          title={`Inserts "${mapped.snippet}" into the evaluator`}
                          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:border-emerald-500"
                        >
                          Use as {mapped.snippet.trim()}
                        </button>
                      )
                    })()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
