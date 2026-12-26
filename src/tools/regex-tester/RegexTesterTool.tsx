import { useEffect, useMemo, useRef, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import regexCheatsheetData from '../../data/regex-cheatsheet.json'
import {
  analyzeRedosRisk,
  evaluateRegexMatches,
  explainRegexPattern,
  type RegexMatchItem,
} from './regex-tester.logic'

interface RegexCheatEntry {
  category: string
  token: string
  title: string
  description: string
  examplePattern: string
  exampleFlags: string
  exampleInput: string
}

const ALL_REGEX_TOKENS: RegexCheatEntry[] = regexCheatsheetData as RegexCheatEntry[]
const CHEAT_CATEGORIES = ['All', ...Array.from(new Set(ALL_REGEX_TOKENS.map((r) => r.category)))]
const REGEX_TABS = ['workbench', 'cheatsheet'] as const

const FLAG_OPTIONS: { flag: string; label: string; desc: string }[] = [
  { flag: 'g', label: 'g (global)', desc: 'Find all matches instead of stopping after first' },
  { flag: 'i', label: 'i (insensitive)', desc: 'Case-insensitive matching' },
  { flag: 'm', label: 'm (multiline)', desc: '^ and $ match start/end of each line' },
  { flag: 's', label: 's (dotAll)', desc: '. matches newline characters too' },
  { flag: 'u', label: 'u (unicode)', desc: 'Full Unicode code-point awareness' },
  { flag: 'v', label: 'v (unicodeSets)', desc: 'ES2024 Unicode set notation & properties' },
  { flag: 'y', label: 'y (sticky)', desc: 'Match only from exact lastIndex' },
  { flag: 'd', label: 'd (indices)', desc: 'Include start/end indices on match groups' },
]

const REGEX_PRESETS: { name: string; pattern: string; flags: string; sample: string }[] = [
  {
    name: 'URL with Named Groups',
    pattern: '(?<proto>https?)://(?<host>[a-z0-9.-]+)(?::(?<port>\\d+))?',
    flags: 'gi',
    sample: 'Endpoints: https://api.secure-toolkit.dev:8443 and http://localhost:5173',
  },
  {
    name: 'Email Addresses',
    pattern: '(?<user>[A-Za-z0-9._%+-]+)@(?<domain>[A-Za-z0-9.-]+\\.[A-Za-z]{2,})',
    flags: 'g',
    sample: 'Contact security@corp.example or alice.ops+alerts@service.io',
  },
  {
    name: 'IPv4 Addresses',
    pattern: '\\b(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d{2}|[1-9]?\\d)){3}\\b',
    flags: 'g',
    sample: 'Allow 10.0.12.4 and 192.168.1.254, reject 999.1.2.3',
  },
  {
    name: 'UUID v4 / v7',
    pattern: '\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b',
    flags: 'gi',
    sample: 'Request ID: 550e8400-e29b-41d4-a716-446655440000',
  },
  {
    name: 'JWT Token',
    pattern: '\\beyJ[A-Za-z0-9_-]{4,}\\.[A-Za-z0-9_-]{4,}\\.[A-Za-z0-9_-]{4,}\\b',
    flags: 'g',
    sample: 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
  },
  {
    name: 'Semantic Version (SemVer)',
    pattern: 'v?(?<major>0|[1-9]\\d*)\\.(?<minor>0|[1-9]\\d*)\\.(?<patch>0|[1-9]\\d*)',
    flags: 'gm',
    sample: 'v1.4.0\n2.10.3\n0.0.9',
  },
]

const REGEX_CHEATSHEET = [
  { group: 'Classes', token: '\\d', desc: 'Digit [0-9]' },
  { group: 'Classes', token: '\\w', desc: 'Word [A-Za-z0-9_]' },
  { group: 'Classes', token: '\\s', desc: 'Whitespace' },
  { group: 'Anchors', token: '^', desc: 'Start of string/line' },
  { group: 'Anchors', token: '$', desc: 'End of string/line' },
  { group: 'Anchors', token: '\\b', desc: 'Word boundary' },
  { group: 'Groups', token: '(?<name>...)', desc: 'Named capturing group' },
  { group: 'Groups', token: '(?:...)', desc: 'Non-capturing group' },
  { group: 'Lookaround', token: '(?=...)', desc: 'Positive lookahead' },
  { group: 'Lookaround', token: '(?!...)', desc: 'Negative lookahead' },
  { group: 'Quantifiers', token: '+?', desc: 'Lazy 1+ times' },
  { group: 'Quantifiers', token: '{2,5}', desc: 'Range 2 to 5' },
]

const WORKER_TIMEOUT_MS = 1000

const MATCH_COLORS = [
  'bg-emerald-500/25 border-b-2 border-emerald-500 text-emerald-950 dark:text-emerald-100',
  'bg-sky-500/25 border-b-2 border-sky-500 text-sky-950 dark:text-sky-100',
  'bg-amber-500/25 border-b-2 border-amber-500 text-amber-950 dark:text-amber-100',
]

export default function RegexTesterTool() {
  const [mainTab, setMainTab] = useTabParam(REGEX_TABS, 'workbench')
  const [cheatQuery, setCheatQuery] = useState('')
  const [cheatCat, setCheatCat] = useState('All')

  const [pattern, setPattern] = useState('(?<proto>https?)://(?<host>[a-z0-9.-]+)(?::(?<port>\\d+))?')
  const [flags, setFlags] = useState('gi')
  const [testText, setTestText] = useState('Endpoints: https://api.secure-toolkit.dev:8443 and http://localhost:5173')
  const [replacement, setReplacement] = useState('$<proto>://$<host>')
  const [rightTab, setRightTab] = useState<'matches' | 'explain' | 'replace' | 'code'>('matches')
  const [codeLang, setCodeLang] = useState<'js' | 'python' | 'go' | 'rust'>('js')

  const [evalState, setEvalState] = useState<{
    valid: boolean
    matches: RegexMatchItem[]
    substituted?: string
    durationMs: number
    error?: string
    running: boolean
  }>({ valid: true, matches: [], substituted: testText, durationMs: 0, running: false })

  const reqIdRef = useRef(0)
  const workerRef = useRef<Worker | null>(null)

  const redos = useMemo(() => analyzeRedosRisk(pattern), [pattern])
  const explanation = useMemo(() => explainRegexPattern(pattern), [pattern])

  useEffect(() => {
    const reqId = ++reqIdRef.current

    if (!pattern) {
      setEvalState({ valid: true, matches: [], substituted: testText, durationMs: 0, running: false })
      return
    }

    if (typeof Worker === 'undefined') {
      const res = evaluateRegexMatches(pattern, flags, testText, replacement)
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
        durationMs: WORKER_TIMEOUT_MS,
        running: false,
        error: `Execution timed out after ${WORKER_TIMEOUT_MS}ms — likely catastrophic backtracking (ReDoS). Worker terminated safely.`,
      })
    }, WORKER_TIMEOUT_MS)

    worker.onmessage = (
      ev: MessageEvent<{
        id: number
        valid: boolean
        matches: RegexMatchItem[]
        substituted?: string
        durationMs: number
        error?: string
      }>,
    ) => {
      if (ev.data.id !== reqIdRef.current) return
      clearTimeout(timer)
      setEvalState({
        valid: ev.data.valid,
        matches: ev.data.matches,
        substituted: ev.data.substituted,
        durationMs: ev.data.durationMs,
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
        durationMs: 0,
        running: false,
        error: err.message || 'Regex worker error',
      })
    }

    worker.postMessage({ id: reqId, pattern, flags, testText, replacement })

    return () => {
      clearTimeout(timer)
    }
  }, [pattern, flags, testText, replacement])

  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  const toggleFlag = (flag: string) => {
    setFlags((prev) => {
      if (prev.includes(flag)) return prev.replace(flag, '')
      // Keep u and v mutually exclusive per JS RegExp rules
      if (flag === 'v') return `${prev.replace(/u/g, '')}v`
      if (flag === 'u') return `${prev.replace(/v/g, '')}u`
      return `${prev}${flag}`
    })
  }

  const filteredCheats = useMemo(() => {
    const q = cheatQuery.trim().toLowerCase()
    return ALL_REGEX_TOKENS.filter((r) => {
      if (cheatCat !== 'All' && r.category !== cheatCat) return false
      if (!q) return true
      return (
        r.token.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.examplePattern.toLowerCase().includes(q)
      )
    })
  }, [cheatQuery, cheatCat])

  const highlightedSegments = useMemo(() => {
    if (!evalState.valid || evalState.matches.length === 0) {
      return [{ text: testText, matchIdx: -1 }]
    }
    const segs: { text: string; matchIdx: number }[] = []
    let cursor = 0
    evalState.matches.forEach((m, idx) => {
      if (m.index > cursor) {
        segs.push({ text: testText.slice(cursor, m.index), matchIdx: -1 })
      }
      const end = Math.max(m.index, m.end)
      if (end > m.index) {
        segs.push({ text: testText.slice(m.index, end), matchIdx: idx })
      }
      cursor = Math.max(cursor, end)
    })
    if (cursor < testText.length) {
      segs.push({ text: testText.slice(cursor), matchIdx: -1 })
    }
    return segs
  }, [testText, evalState.valid, evalState.matches])

  const generatedCode = useMemo(() => {
    const escaped = pattern.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
    switch (codeLang) {
      case 'js':
        return `const regex = /${pattern}/${flags};\nconst matches = [...input.matchAll(regex)];`
      case 'python':
        return `import re\npattern = re.compile(r'${pattern.replace(/'/g, "\\'")}')\nmatches = list(pattern.finditer(text))`
      case 'go':
        return `re := regexp.MustCompile(\`${pattern}\`)\nmatches := re.FindAllStringSubmatch(input, -1)`
      case 'rust':
        return `let re = Regex::new("${escaped}").unwrap();\nfor caps in re.captures_iter(text) { /* ... */ }`
    }
  }, [pattern, flags, codeLang])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🧪</span>
          <span>Regex Workbench &amp; ReDoS Security Guard</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Regex101-inspired expression lab with all JS/ECMA flags (<code>g, i, m, s, u, v, y, d</code>), live highlighted matches, token explanation, substitution, full regex cheatsheet with demos, and ReDoS timeout protection.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'workbench', label: 'Regex Tester Workbench' },
          { id: 'cheatsheet', label: `All Regex Tokens & Examples (${ALL_REGEX_TOKENS.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMainTab(t.id as 'workbench' | 'cheatsheet')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mainTab === t.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {mainTab === 'workbench' ? (
        <div className="space-y-6">
      {/* Pattern + Flags + Presets Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-bold text-slate-500 uppercase mr-1">Presets:</span>
            {REGEX_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setPattern(p.pattern)
                  setFlags(p.flags)
                  setTestText(p.sample)
                }}
                className="rounded-md border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-0.5 font-semibold hover:border-emerald-500"
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-500">
              {evalState.running ? 'Running…' : `${evalState.matches.length} matches (${evalState.durationMs} ms)`}
            </span>
            <button
              type="button"
              onClick={() => {
                setPattern('(?<proto>https?)://(?<host>[a-z0-9.-]+)(?::(?<port>\\d+))?')
                setFlags('gi')
                setTestText('Endpoints: https://api.secure-toolkit.dev:8443 and http://localhost:5173')
                setReplacement('$<proto>://$<host>')
              }}
              className="rounded-md border border-slate-300 dark:border-zinc-700 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
            >
              ↺ Reset
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="flex flex-1 items-center rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 focus-within:border-emerald-500">
            <span className="font-mono text-slate-400 select-none">/</span>
            <input
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="Regular expression pattern..."
              className="w-full bg-transparent px-2 py-2.5 font-mono text-sm focus:outline-none"
            />
            <span className="font-mono text-slate-400 select-none">/{flags}</span>
          </div>
          <CopyButton text={`/${pattern}/${flags}`} label="Copy Regex" />
        </div>

        {/* Interactive Flag Toggles */}
        <div className="flex flex-wrap gap-2">
          {FLAG_OPTIONS.map((f) => {
            const active = flags.includes(f.flag)
            return (
              <button
                key={f.flag}
                type="button"
                title={f.desc}
                onClick={() => toggleFlag(f.flag)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-300 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:border-emerald-500/50'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>

        {/* ReDoS Security Audit */}
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs ${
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
      </div>

      {/* Main Workspace: Test String + Highlighted Preview on Left, Matches/Explain/Substitution/Code on Right */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-slate-500">Test String</label>
            <textarea
              rows={5}
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="Enter text to test against the regex..."
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3.5 font-mono text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase text-slate-500">Highlighted Matches Preview</div>
            <div className="min-h-28 max-h-60 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 font-mono text-xs whitespace-pre-wrap break-words leading-relaxed">
              {highlightedSegments.map((seg, i) =>
                seg.matchIdx >= 0 ? (
                  <mark
                    key={i}
                    title={`Match #${seg.matchIdx + 1}`}
                    className={`rounded-xs px-0.5 ${MATCH_COLORS[seg.matchIdx % MATCH_COLORS.length]}`}
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                ),
              )}
            </div>
          </div>

          {!evalState.valid && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 font-semibold">
              {evalState.error}
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
            {[
              { id: 'matches', label: `Match Info (${evalState.matches.length})` },
              { id: 'explain', label: `Explanation (${explanation.length})` },
              { id: 'replace', label: 'Substitution' },
              { id: 'code', label: 'Code Generator' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setRightTab(t.id as 'matches' | 'explain' | 'replace' | 'code')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  rightTab === t.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {rightTab === 'matches' && (
            <div className="space-y-2.5 max-h-96 overflow-y-auto">
              {evalState.matches.length === 0 ? (
                <div className="text-xs text-slate-500 py-4">No matches found.</div>
              ) : (
                evalState.matches.map((m, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        <span className="font-bold text-slate-500">Match {idx + 1}</span>{' '}
                        <span className="text-[11px] text-slate-400">[{m.index}–{m.end}]</span>
                      </span>
                      <CopyButton text={m.match} label="Copy" />
                    </div>
                    <div className="font-bold text-emerald-600 dark:text-emerald-400 break-all">{m.match}</div>
                    {m.groups.map((g, gi) => (
                      <div key={gi} className="text-[11px] text-slate-600 dark:text-zinc-400 pl-2 border-l-2 border-emerald-500/40">
                        Group {gi + 1}: <strong className="text-slate-800 dark:text-zinc-200">{g || '—'}</strong>
                      </div>
                    ))}
                    {m.namedGroups &&
                      Object.entries(m.namedGroups).map(([name, val]) => (
                        <div key={name} className="text-[11px] text-sky-600 dark:text-sky-400 pl-2 border-l-2 border-sky-500/40">
                          Group <code>&lt;{name}&gt;</code>: <strong>{val || '—'}</strong>
                        </div>
                      ))}
                  </div>
                ))
              )}
            </div>
          )}

          {rightTab === 'explain' && (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {explanation.length === 0 ? (
                <div className="text-xs text-slate-500">Enter a regex pattern to inspect token-by-token explanations.</div>
              ) : (
                explanation.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs"
                  >
                    <code className="shrink-0 rounded bg-emerald-500/15 px-2 py-0.5 font-mono font-bold text-emerald-700 dark:text-emerald-300">
                      {item.token}
                    </code>
                    <span className="text-slate-600 dark:text-zinc-300">{item.description}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {rightTab === 'replace' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Substitution Template (supports <code>$1</code>, <code>$&lt;name&gt;</code>, <code>$&amp;</code>)
                </label>
                <input
                  type="text"
                  value={replacement}
                  onChange={(e) => setReplacement(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 font-mono text-xs"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Substituted Result</span>
                <CopyButton text={evalState.substituted ?? ''} label="Copy Result" />
              </div>
              <pre className="min-h-36 max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 font-mono text-xs text-emerald-600 dark:text-emerald-400 whitespace-pre-wrap break-words">
                {evalState.substituted ?? ''}
              </pre>
            </div>
          )}

          {rightTab === 'code' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-1.5 text-xs">
                  {(['js', 'python', 'go', 'rust'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCodeLang(lang)}
                      className={`rounded-md px-2.5 py-1 font-semibold uppercase ${
                        codeLang === lang
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-700 dark:bg-zinc-950 dark:text-zinc-300'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
                <CopyButton text={generatedCode} label="Copy Code" />
              </div>
              <pre className="overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {generatedCode}
              </pre>
            </div>
          )}
        </div>
      </div>

      {/* Click-to-Insert Quick Reference */}
      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
        <div className="text-xs font-bold uppercase text-slate-500">
          Quick Token Reference (click to append to pattern)
        </div>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4 text-xs">
          {REGEX_CHEATSHEET.map((c) => (
            <button
              key={c.token}
              type="button"
              onClick={() => setPattern((p) => `${p}${c.token}`)}
              className="text-left rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2 hover:border-emerald-500 transition"
            >
              <code className="font-bold text-emerald-600 dark:text-emerald-400">{c.token}</code>
              <span className="ml-2 text-slate-600 dark:text-zinc-400">{c.desc}</span>
            </button>
          ))}
        </div>
      </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
            <input
              type="text"
              value={cheatQuery}
              onChange={(e) => setCheatQuery(e.target.value)}
              placeholder="Search regex tokens, digits, quantifiers, lookahead, flags..."
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 text-sm"
            />
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {CHEAT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCheatCat(cat)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    cheatCat === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredCheats.map((item) => (
              <div
                key={`${item.category}-${item.token}`}
                className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <code className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {item.token}
                    </code>
                    <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">{item.title}</span>
                  </div>
                  <span className="rounded bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500 shrink-0">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400">{item.description}</p>
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-2.5 font-mono text-[11px] space-y-1">
                  <div>
                    <span className="text-slate-400">Pattern:</span>{' '}
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      /{item.examplePattern}/{item.exampleFlags}
                    </span>
                  </div>
                  <div className="truncate">
                    <span className="text-slate-400">Input:</span>{' '}
                    <span className="text-slate-700 dark:text-zinc-300">{item.exampleInput.replace(/\n/g, ' \\n ')}</span>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <CopyButton text={item.examplePattern} label="Copy Pattern" />
                  <button
                    type="button"
                    onClick={() => {
                      setPattern(item.examplePattern)
                      setFlags(item.exampleFlags)
                      setTestText(item.exampleInput)
                      setMainTab('workbench')
                    }}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Try Example in Workbench →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
