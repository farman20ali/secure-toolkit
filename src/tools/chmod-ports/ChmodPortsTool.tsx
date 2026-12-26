import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  auditChmodSecurity,
  chmodMatrixToOctal,
  chmodMatrixToSymbolic,
  chmodOctalToMatrix,
  generateRandomEphemeralPort,
  WELL_KNOWN_PORTS,
  type ChmodMatrix,
} from './chmod-ports.logic'

const CHMOD_PORTS_TABS = ['chmod', 'ports'] as const

export default function ChmodPortsTool() {
  const [tab, setTab] = useTabParam(CHMOD_PORTS_TABS, 'chmod')

  const [matrix, setMatrix] = useState<ChmodMatrix>(() => chmodOctalToMatrix('755'))
  const [octalInput, setOctalInput] = useState('755')

  const [randomPorts, setRandomPorts] = useState<number[]>(() =>
    Array.from({ length: 6 }, () => generateRandomEphemeralPort()),
  )
  const [portFilter, setPortFilter] = useState('')

  const octal = useMemo(() => chmodMatrixToOctal(matrix), [matrix])
  const symbolic = useMemo(() => chmodMatrixToSymbolic(matrix), [matrix])
  const securityAudit = useMemo(() => auditChmodSecurity(matrix), [matrix])

  const handleOctalChange = (val: string) => {
    setOctalInput(val)
    try {
      setMatrix(chmodOctalToMatrix(val))
    } catch {
      // Keep previous matrix while user types
    }
  }

  const togglePerm = (role: 'owner' | 'group' | 'others', perm: 'read' | 'write' | 'execute') => {
    setMatrix((prev) => {
      const next = {
        ...prev,
        [role]: { ...prev[role], [perm]: !prev[role][perm] },
      }
      setOctalInput(chmodMatrixToOctal(next))
      return next
    })
  }

  const toggleSpecial = (flag: 'setuid' | 'setgid' | 'sticky') => {
    setMatrix((prev) => {
      const next = {
        ...prev,
        special: { ...prev.special, [flag]: !prev.special[flag] },
      }
      setOctalInput(chmodMatrixToOctal(next))
      return next
    })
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
          Calculate Unix chmod permissions with least-privilege security warnings and generate collision-safe ephemeral ports.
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
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
              <label className="block text-xs font-semibold text-slate-500 mb-1">Octal Mode</label>
              <input
                type="text"
                maxLength={4}
                value={octalInput}
                onChange={(e) => handleOctalChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-lg font-bold"
              />
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">Symbolic Mode</div>
                <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{symbolic}</div>
              </div>
              <CopyButton text={symbolic} />
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-500">Command</div>
                <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  chmod {octal} file
                </div>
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
                    <span className="capitalize">{perm}</span>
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
                  { id: 'setuid', label: 'SUID (4)' },
                  { id: 'setgid', label: 'SGID (2)' },
                  { id: 'sticky', label: 'Sticky (1)' },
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
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Random Ephemeral Ports (1024–65535)</span>
              <button
                type="button"
                onClick={() => setRandomPorts(Array.from({ length: 6 }, () => generateRandomEphemeralPort()))}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Regenerate
              </button>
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
            <input
              type="text"
              value={portFilter}
              onChange={(e) => setPortFilter(e.target.value)}
              placeholder="Search well-known ports (e.g. 5432, ssh, smtp, redis)..."
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2 text-sm"
            />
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
