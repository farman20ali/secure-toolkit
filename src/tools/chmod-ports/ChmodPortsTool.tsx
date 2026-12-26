import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  auditChmodSecurity,
  chmodMatrixToOctal,
  chmodMatrixToSymbolic,
  chmodOctalToMatrix,
  chmodSymbolicToMatrix,
  explainChmodConditions,
  generateRandomEphemeralPort,
  WELL_KNOWN_PORTS,
  type ChmodMatrix,
} from './chmod-ports.logic'

const CHMOD_PORTS_TABS = ['chmod', 'ports'] as const

const CHMOD_PRESETS = [
  { octal: '755', label: '755 (rwxr-xr-x)', hint: 'Standard executable / web dir' },
  { octal: '644', label: '644 (rw-r--r--)', hint: 'Standard readable config / web file' },
  { octal: '600', label: '600 (rw-------)', hint: 'SSH keys & secrets (owner only)' },
  { octal: '400', label: '400 (r--------)', hint: 'Read-only key (PEM / cert)' },
  { octal: '700', label: '700 (rwx------)', hint: 'Private user directory (.ssh)' },
  { octal: '1777', label: '1777 (rwxrwxrwt)', hint: 'Shared /tmp with sticky protection' },
  { octal: '4755', label: '4755 (rwsr-xr-x)', hint: 'SUID executable (audit carefully)' },
] as const

export default function ChmodPortsTool() {
  const [tab, setTab] = useTabParam(CHMOD_PORTS_TABS, 'chmod')

  const [matrix, setMatrix] = useState<ChmodMatrix>(() => chmodOctalToMatrix('755'))
  const [octalInput, setOctalInput] = useState('755')
  const [symbolicInput, setSymbolicInput] = useState(() => chmodMatrixToSymbolic(chmodOctalToMatrix('755')))
  const [symbolicError, setSymbolicError] = useState('')
  const [octalError, setOctalError] = useState('')

  const [randomPorts, setRandomPorts] = useState<number[]>(() =>
    Array.from({ length: 6 }, () => generateRandomEphemeralPort()),
  )
  const [portFilter, setPortFilter] = useState('')

  const octal = useMemo(() => chmodMatrixToOctal(matrix), [matrix])
  const symbolic = useMemo(() => chmodMatrixToSymbolic(matrix), [matrix])
  const securityAudit = useMemo(() => auditChmodSecurity(matrix), [matrix])
  const conditions = useMemo(() => explainChmodConditions(matrix), [matrix])

  const applyMatrix = (next: ChmodMatrix) => {
    setMatrix(next)
    setOctalInput(chmodMatrixToOctal(next))
    setSymbolicInput(chmodMatrixToSymbolic(next))
    setOctalError('')
    setSymbolicError('')
  }

  const handleOctalChange = (val: string) => {
    setOctalInput(val)
    try {
      const next = chmodOctalToMatrix(val)
      setMatrix(next)
      setSymbolicInput(chmodMatrixToSymbolic(next))
      setOctalError('')
      setSymbolicError('')
    } catch {
      setOctalError('Enter 3 or 4 octal digits (0–7), e.g. 755 or 4755.')
    }
  }

  const handleSymbolicChange = (val: string) => {
    setSymbolicInput(val)
    try {
      const next = chmodSymbolicToMatrix(val)
      setMatrix(next)
      setOctalInput(chmodMatrixToOctal(next))
      setSymbolicError('')
      setOctalError('')
    } catch (e) {
      setSymbolicError(e instanceof Error ? e.message : 'Invalid symbolic chmod string')
    }
  }

  const togglePerm = (role: 'owner' | 'group' | 'others', perm: 'read' | 'write' | 'execute') => {
    const next: ChmodMatrix = {
      ...matrix,
      [role]: { ...matrix[role], [perm]: !matrix[role][perm] },
    }
    applyMatrix(next)
  }

  const toggleSpecial = (flag: 'setuid' | 'setgid' | 'sticky') => {
    const next: ChmodMatrix = {
      ...matrix,
      special: { ...matrix.special, [flag]: !matrix.special[flag] },
    }
    applyMatrix(next)
  }

  const resetChmod = () => applyMatrix(chmodOctalToMatrix('755'))

  const resetPorts = () => {
    setPortFilter('')
    setRandomPorts(Array.from({ length: 6 }, () => generateRandomEphemeralPort()))
  }

  const filteredPorts = useMemo(() => {
    const q = portFilter.trim().toLowerCase()
    return Object.entries(WELL_KNOWN_PORTS).filter(
      ([port, svc]) => !q || port.includes(q) || svc.toLowerCase().includes(q),
    )
  }, [portFilter])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🔒</span>
          <span>Linux Chmod &amp; Port Generator Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert between Octal code, Symbolic mode, permission checkboxes, and plain-English access conditions with security audits.
        </p>
      </header>

      <div className="flex gap-4 border-b border-slate-200 dark:border-zinc-800">
        {[
          { id: 'chmod', label: 'Chmod Permissions Calculator' },
          { id: 'ports', label: 'Random Port & Service Lookup' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'chmod' | 'ports')}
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

      {tab === 'chmod' ? (
        <div className="space-y-5">
          {/* Presets & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">Presets:</span>
              {CHMOD_PRESETS.map((p) => (
                <button
                  key={p.octal}
                  type="button"
                  title={p.hint}
                  onClick={() => applyMatrix(chmodOctalToMatrix(p.octal))}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-mono font-semibold transition ${
                    octal === p.octal || (p.octal.length === 3 && octal === `0${p.octal}`)
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-emerald-500/50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={resetChmod}
              className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
            >
              ↺ Reset (755)
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-500">Octal Code (editable)</label>
                <CopyButton text={octal} />
              </div>
              <input
                type="text"
                maxLength={4}
                value={octalInput}
                onChange={(e) => handleOctalChange(e.target.value)}
                placeholder="755"
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-lg font-bold"
              />
              {octalError && <p className="mt-1 text-[11px] text-rose-500">{octalError}</p>}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-500">Symbolic Mode (editable)</label>
                <CopyButton text={symbolic} />
              </div>
              <input
                type="text"
                maxLength={10}
                value={symbolicInput}
                onChange={(e) => handleSymbolicChange(e.target.value)}
                placeholder="rwxr-xr-x or -rwxr-xr-x"
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400"
              />
              {symbolicError && <p className="mt-1 text-[11px] text-rose-500">{symbolicError}</p>}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">CLI Command</div>
                <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  chmod {octal} file
                </div>
                <div className="text-[11px] text-slate-400 mt-1">r=4 • w=2 • x=1</div>
              </div>
              <CopyButton text={`chmod ${octal} `} label="Copy" />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {(['owner', 'group', 'others'] as const).map((role) => (
              <div
                key={role}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2.5"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{role}</div>
                {(['read', 'write', 'execute'] as const).map((perm) => (
                  <label key={perm} className="flex items-center justify-between text-sm cursor-pointer">
                    <span className="capitalize">
                      {perm} <span className="text-xs text-slate-400 font-mono">({perm === 'read' ? '4/r' : perm === 'write' ? '2/w' : '1/x'})</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={matrix[role][perm]}
                      onChange={() => togglePerm(role, perm)}
                    />
                  </label>
                ))}
              </div>
            ))}

            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Special Flags</div>
              {(
                [
                  { id: 'setuid', label: 'SUID (4000)' },
                  { id: 'setgid', label: 'SGID (2000)' },
                  { id: 'sticky', label: 'Sticky (1000)' },
                ] as const
              ).map((sp) => (
                <label key={sp.id} className="flex items-center justify-between text-sm cursor-pointer">
                  <span>{sp.label}</span>
                  <input
                    type="checkbox"
                    checked={matrix.special[sp.id]}
                    onChange={() => toggleSpecial(sp.id)}
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Code / Symbolic -> Conditions & Explanation */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Permission Conditions &amp; Plain-English Explanation
              </h2>
              <CopyButton text={conditions.summary} label="Copy Summary" />
            </div>
            <p className="rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 px-4 py-2.5 text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
              {conditions.summary}
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {conditions.conditions.map((c) => (
                <div
                  key={c.role}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-100">{c.role}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {c.bits}
                      </span>
                      <span className="rounded bg-slate-200 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        {c.accessText}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">{c.explanation}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {securityAudit.map((a, i) => (
              <div
                key={i}
                className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                  a.level === 'danger'
                    ? 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                    : a.level === 'warning'
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                      : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {a.level === 'ok' ? '✅' : '⚠️'} {a.message}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-slate-500">Random Ephemeral Ports (1024–65535)</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetPorts}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-zinc-300"
                >
                  ↺ Reset
                </button>
                <button
                  type="button"
                  onClick={() => setRandomPorts(Array.from({ length: 6 }, () => generateRandomEphemeralPort()))}
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
                >
                  Regenerate
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {randomPorts.map((p, idx) => (
                <div
                  key={`${p}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5"
                >
                  <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">{p}</span>
                  <CopyButton text={String(p)} />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={portFilter}
                onChange={(e) => setPortFilter(e.target.value)}
                placeholder="Search well-known ports (e.g. 5432, ssh, smtp, redis)..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2 text-sm"
              />
              {portFilter && (
                <button
                  type="button"
                  onClick={() => setPortFilter('')}
                  className="rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-zinc-300"
                >
                  ↺ Clear
                </button>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {filteredPorts.map(([port, svc]) => (
                <div
                  key={port}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 text-xs"
                >
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{port}</span>
                  <span className="text-slate-700 dark:text-zinc-300">{svc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
