import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import gitCommandsData from '../../data/git-commands.json'

interface GitCommandEntry {
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  category: string
  title: string
  command: string
  example: string
  useCase: string
  note: string
}

const GIT_COMMANDS: GitCommandEntry[] = gitCommandsData as GitCommandEntry[]
const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const
const CATEGORIES = ['All', ...Array.from(new Set(GIT_COMMANDS.map((g) => g.category)))]

export default function GitMemoTool() {
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All')
  const [category, setCategory] = useState('All')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GIT_COMMANDS.filter((g) => {
      if (level !== 'All' && g.level !== level) return false
      if (category !== 'All' && g.category !== category) return false
      if (!q) return true
      return (
        g.title.toLowerCase().includes(q) ||
        g.command.toLowerCase().includes(q) ||
        g.example.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.useCase.toLowerCase().includes(q) ||
        g.note.toLowerCase().includes(q)
      )
    })
  }, [query, level, category])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌿</span>
          <span>Git Security &amp; Command Reference</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Searchable Git cheatsheet from Beginner to Advanced with runnable examples, commit signing, history purging, worktrees, bisect, and reflog recovery.
        </p>
      </header>

      <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Git commands, flags, or examples (e.g. rebase, stash, worktree, bisect, filter-repo)..."
            className="flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 text-sm"
          />
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-1 text-xs">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  level === lvl ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  category === cat
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {filtered.length} / {GIT_COMMANDS.length} commands
          </span>
          {(query || level !== 'All' || category !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setLevel('All')
                setCategory('All')
              }}
              className="rounded-lg border border-slate-300 dark:border-zinc-700 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
            >
              ↺ Reset Filters
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={`${item.category}-${item.title}`}
            className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">{item.title}</span>
              <div className="flex items-center gap-1.5">
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    item.level === 'Beginner'
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : item.level === 'Intermediate'
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {item.level}
                </span>
                <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  {item.category}
                </span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Syntax</div>
                  <code className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">{item.command}</code>
                </div>
                <CopyButton text={item.command} />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Example</div>
                  <code className="font-mono text-xs text-sky-700 dark:text-sky-300 break-all">{item.example}</code>
                </div>
                <CopyButton text={item.example} label="Copy Ex" />
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5 text-slate-700 dark:text-zinc-300">
                <span className="font-bold text-emerald-700 dark:text-emerald-300">When to use: </span>
                {item.useCase}
              </div>
              <p className="text-slate-600 dark:text-zinc-400 px-1">
                <span className="font-semibold text-slate-700 dark:text-zinc-300">How it works: </span>
                {item.note}
              </p>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-8 text-center text-xs text-slate-500">
            No Git commands match "{query}".
          </div>
        )}
      </div>
    </div>
  )
}
