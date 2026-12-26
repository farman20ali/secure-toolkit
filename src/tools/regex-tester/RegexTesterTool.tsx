import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { analyzeRedosRisk, evaluateRegexMatches } from './regex-tester.logic'

const REGEX_CHEATSHEET = [
  { token: '\\d / \\D', desc: 'Digit [0-9] / Non-digit' },
  { token: '\\w / \\W', desc: 'Word char [A-Za-z0-9_] / Non-word' },
  { token: '\\s / \\S', desc: 'Whitespace / Non-whitespace' },
  { token: '(?<name>...)', desc: 'Named capturing group' },
  { token: '(?:...)', desc: 'Non-capturing group' },
  { token: '(?=...) / (?!...)', desc: 'Positive / Negative lookahead' },
  { token: '+? / *?', desc: 'Lazy (non-greedy) quantifiers' },
]

export default function RegexTesterTool() {
  const [pattern, setPattern] = useState('(?<proto>https?)://(?<host>[a-z0-9.-]+)')
  const [flags, setFlags] = useState('gi')
  const [testText, setTestText] = useState('Endpoints: https://api.secure-toolkit.dev and http://localhost:5173')

  const redos = useMemo(() => analyzeRedosRisk(pattern), [pattern])
  const evalResult = useMemo(() => evaluateRegexMatches(pattern, flags, testText), [pattern, flags, testText])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧪</span>
          <span>Regex Tester &amp; ReDoS Security Guard</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Test regular expressions with capture groups and check for catastrophic backtracking (ReDoS) vulnerabilities.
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
            ReDoS Static Analysis: {redos.risk === 'safe' ? '✅ No nested quantifier patterns detected' : `⚠️ ${redos.risk.toUpperCase()} ReDoS Risk`}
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

        {!evalResult.valid ? (
          <div className="text-xs text-red-500 font-semibold">{evalResult.error}</div>
        ) : (
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">
              Matches ({evalResult.matches.length})
            </div>
            {evalResult.matches.length === 0 ? (
              <div className="text-xs text-slate-500">No matches found.</div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {evalResult.matches.map((m, idx) => (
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
