import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { convertIntegerBase, fromRomanNumeral, toRomanNumeral, toRomanParenthesized } from './number-base.logic'

const COMMON_BASES = [
  { label: 'Binary (2)', base: 2 },
  { label: 'Octal (8)', base: 8 },
  { label: 'Decimal (10)', base: 10 },
  { label: 'Hexadecimal (16)', base: 16 },
  { label: 'Base36 (36)', base: 36 },
  { label: 'Base64 Alphabet (64)', base: 64 },
]

export default function NumberBaseTool() {
  const [inputNumber, setInputNumber] = useState('255')
  const [inputBase, setInputBase] = useState(10)
  const [customOutBase, setCustomOutBase] = useState(32)

  const [decimalForRoman, setDecimalForRoman] = useState('2026')
  const [romanInput, setRomanInput] = useState('MMXXVI')

  const baseResults = useMemo(() => {
    if (!inputNumber.trim()) return { ok: true as const, rows: [] as { label: string; base: number; value: string }[] }
    try {
      const targets = [
        ...COMMON_BASES,
        ...(COMMON_BASES.some((b) => b.base === customOutBase)
          ? []
          : [{ label: `Custom Base (${customOutBase})`, base: customOutBase }]),
      ]
      const rows = targets.map((t) => ({
        ...t,
        value: convertIntegerBase(inputNumber, inputBase, t.base),
      }))
      return { ok: true as const, rows }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [inputNumber, inputBase, customOutBase])

  const romanFromDec = useMemo(() => {
    if (!decimalForRoman.trim()) return { ok: true as const, val: '', paren: '' }
    try {
      const n = Number(decimalForRoman)
      return { ok: true as const, val: toRomanNumeral(n), paren: toRomanParenthesized(n) }
    } catch (e) {
      return { ok: false as const, err: e instanceof Error ? e.message : String(e) }
    }
  }, [decimalForRoman])

  const decFromRoman = useMemo(() => {
    if (!romanInput.trim()) return { ok: true as const, val: '' }
    try {
      return { ok: true as const, val: String(fromRomanNumeral(romanInput)) }
    } catch (e) {
      return { ok: false as const, err: e instanceof Error ? e.message : String(e) }
    }
  }, [romanInput])

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🔢</span>
          <span>Integer Base &amp; Roman Numeral Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Arbitrary-precision BigInt base conversion (Base 2–64) and bidirectional Roman numeral converter.
        </p>
      </header>

      {/* Integer Base Converter */}
      <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Arbitrary-Precision Integer Base Converter
          </h2>
          <button
            type="button"
            onClick={() => {
              setInputNumber('255')
              setInputBase(10)
              setCustomOutBase(32)
            }}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
          >
            ↺ Reset Bases
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Input Number</label>
            <input
              type="text"
              value={inputNumber}
              onChange={(e) => setInputNumber(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Input Base (2–64)</label>
            <input
              type="number"
              min={2}
              max={64}
              value={inputBase}
              onChange={(e) => setInputBase(Math.max(2, Math.min(64, Number(e.target.value) || 10)))}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="font-semibold text-slate-600 dark:text-zinc-400">Extra Custom Target Base:</span>
          <input
            type="number"
            min={2}
            max={64}
            value={customOutBase}
            onChange={(e) => setCustomOutBase(Math.max(2, Math.min(64, Number(e.target.value) || 2)))}
            className="w-20 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
          />
        </div>

        {baseResults.ok ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {baseResults.rows.map((r) => (
              <div
                key={r.base}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-500">{r.label}</div>
                  <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400 break-all">
                    {r.value || '—'}
                  </div>
                </div>
                <CopyButton text={r.value} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
            {baseResults.error}
          </div>
        )}
      </section>

      {/* Roman Numerals */}
      <section className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
            Extended Roman Numeral Converter (1 – 3,999,999 via Vinculum Overline / Parentheses)
          </h2>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {['2026', '4000', '15499', '1999999'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setDecimalForRoman(sample)}
                className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 font-mono hover:border-emerald-500"
              >
                {Number(sample).toLocaleString()}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setDecimalForRoman('2026')
                setRomanInput('MMXXVI')
              }}
              className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
            >
              ↺ Reset
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-xs font-semibold">Arabic Integer → Roman (1 – 3,999,999)</label>
            <input
              type="number"
              min={1}
              max={3999999}
              value={decimalForRoman}
              onChange={(e) => setDecimalForRoman(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm"
            />
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5">
              <div className="min-w-0">
                <div className={`font-mono text-sm font-bold break-all ${romanFromDec.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                  {romanFromDec.ok ? romanFromDec.val || '—' : romanFromDec.err}
                </div>
                {romanFromDec.ok && romanFromDec.paren && romanFromDec.paren !== romanFromDec.val && (
                  <div className="font-mono text-[11px] text-slate-500">
                    ASCII / Vinculum parens: <strong>{romanFromDec.paren}</strong>
                  </div>
                )}
              </div>
              {romanFromDec.ok && romanFromDec.val && <CopyButton text={romanFromDec.val} />}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold">Roman → Arabic Integer (supports V̅ or (V) for ×1000)</label>
            <input
              type="text"
              value={romanInput}
              onChange={(e) => setRomanInput(e.target.value)}
              placeholder="e.g. MMXXVI, (XV)CDXCIX, or I̅V̅"
              className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-sm uppercase"
            />
            <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5">
              <span className={`font-mono text-sm font-bold ${decFromRoman.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
                {decFromRoman.ok && decFromRoman.val ? Number(decFromRoman.val).toLocaleString() : decFromRoman.ok ? '—' : decFromRoman.err}
              </span>
              {decFromRoman.ok && decFromRoman.val && <CopyButton text={decFromRoman.val} />}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
