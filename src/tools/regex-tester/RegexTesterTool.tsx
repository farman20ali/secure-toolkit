import { useEffect, useMemo, useRef, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { analyzeRedosRisk, evaluateRegexMatches, type RegexMatchItem } from './regex-tester.logic'

const REGEX_CHEATSHEET = [
  { token: '\\d / \\D', desc: 'Digit [0-9] / Non-digit' },
  { token: '\\w / \\W', desc: 'Word char [A-Za-z0-9_] / Non-word' },
  { token: '\\s / \\S', desc: 'Whitespace / Non-whitespace' },
  { token: '(?<name>...)', desc: 'Named capturing group' },
  { token: '(?:...)', desc: 'Non-capturing group' },
  { token: '(?=...) / (?!...)', desc: 'Positive / Negative lookahead' },
  { token: '+? / *?', desc: 'Lazy (non-greedy) quantifiers' },
]

const WORKER_TIMEOUT_MS = 1000

export default function RegexTesterTool() {
  const [pattern, setPattern] = useState('(?<proto>https?)://(?<host>[a-z0-9.-]+)')
  const [flags, setFlags] = useState('gi')
  const [testText, setTestText] = useState('Endpoints: https://api.secure-toolkit.dev and http://localhost:5173')

  const [evalState, setEvalState] = useState<{
    valid: boolean
    matches: RegexMatchItem[]
    error?: string
    running: boolean
  }>({ valid: true, matches: [], running: false })

  const reqIdRef = useRef(0)
  const workerRef = useRef<Worker | null>(null)

  const redos = useMemo(() => analyzeRedosRisk(pattern), [pattern])

  useEffect(() => {
    const reqId = ++reqIdRef.current

    if (!pattern) {
      setEvalState({ valid: true, matches: [], running: false })
      return
    }

    if (typeof Worker === 'undefined') {
      const res = evaluateRegexMatches(pattern, flags, testText)
      setEvalState({ ...res, running: false })
      return
    }

    if (!workerRef.current) {
      workerRef.current = new Worker(new URL('./regex-worker.ts', import.meta.url), { type: 'module' })
    }

    const worker = workerRef.current
    setEvalState((prev) => ({ ...prev, running: true, error: undefined }))

    const timer = setTimeout(() => {
      if (reqId !== reqIdRef.current) return
      worker.terminate()
      workerRef.current = null
      setEvalState({
        valid: false,
        matches: [],
        running: false,
        error: `Execution timed out after ${WORKER_TIMEOUT_MS}ms — likely catastrophic backtracking (ReDoS). Worker terminated safely.`,
      })
    }, WORKER_TIMEOUT_MS)

    worker.onmessage = (ev: MessageEvent<{ id: number; valid: boolean; matches: RegexMatchItem[]; error?: string }>) => {
      if (ev.data.id !== reqIdRef.current) return
      clearTimeout(timer)
      setEvalState({
        valid: ev.data.valid,
        matches: ev.data.matches,
        error: ev.data.error,
        running: false,
      })
    }

    worker.onerror = (err) => {
      if (reqId !== reqIdRef.current) return
      clearTimeout(timer)
      setEvalState({
        valid: false,
        matches: [],
        running: false,
        error: err.message || 'Regex worker error',
      })
    }

    worker.postMessage({ id: reqId, pattern, flags, testText })

    return () => {
      clearTimeout(timer)
    }
  }, [pattern, flags, testText])

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧪</span>
          <span>Regex Tester &amp; ReDoS Security Guard</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Test regular expressions in an isolated Web Worker with a 1s timeout guard and static catastrophic-backtracking analysis.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Regular expression pattern..."
            className="flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
          />
          <input
            type="text"
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            placeholder="Flags (e.g. gi)"
            className="w-28 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2.5 font-mono text-sm"
          />
          <CopyButton text={`/${pattern}/${flags}`} label="Copy Regex" />
        </div>

        {/* ReDoS Security Audit */}
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            redos.risk === 'high'
              ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
              : redos.risk === 'medium'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <div className="font-bold">
            ReDoS Static Analysis:{' '}
            {redos.risk === 'none-detected'
              ? 'No known risk pattern found (not a guarantee against backtracking)'
              : `⚠️ ${redos.risk.toUpperCase()} ReDoS Risk`}
          </div>
          {redos.findings.map((f, i) => (
            <div key={i} className="mt-1">• {f}</div>
          ))}
        </div>

        <textarea
          rows={4}
          value={testText}
          onChange={(e) => setTestText(e.target.value)}
          placeholder="Test string..."
          className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3.5 font-mono text-sm"
        />

        {evalState.running && (
          <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            Running match in isolated worker…
          </div>
        )}

        {!evalState.valid ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 font-semibold">
            {evalState.error}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">
              Matches ({evalState.matches.length})
            </div>
            {evalState.matches.length === 0 ? (
              <div className="text-xs text-slate-500">No matches found.</div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {evalState.matches.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-xs space-y-1"
                  >
                    <div>
                      <span className="text-slate-500">#{idx + 1} @{m.index}:</span>{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">{m.match}</strong>
                    </div>
                    {m.groups.length > 0 && (
                      <div className="text-[11px] text-slate-600 dark:text-zinc-400">
                        Groups: {JSON.stringify(m.namedGroups ?? m.groups)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
        <div className="text-xs font-bold uppercase text-slate-500">Regex Quick Cheatsheet</div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {REGEX_CHEATSHEET.map((c) => (
            <div key={c.token} className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2">
              <code className="font-bold text-emerald-600 dark:text-emerald-400">{c.token}</code>
              <span className="ml-2 text-slate-600 dark:text-zinc-400">{c.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
