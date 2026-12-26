import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'

interface GitEntry {
  section: string
  title: string
  command: string
  note: string
}

const GIT_COMMANDS: GitEntry[] = [
  {
    section: 'Security & Signing',
    title: 'Enable SSH commit signing',
    command: 'git config --global gpg.format ssh && git config --global user.signingkey ~/.ssh/id_ed25519.pub && git config --global commit.gpgsign true',
    note: 'Signs every commit cryptographically with your Ed25519 SSH key.',
  },
  {
    section: 'Security & Signing',
    title: 'Purge leaked secret file from entire git history',
    command: 'git filter-repo --invert-paths --path .env.secrets',
    note: 'Rewrites history to remove accidentally committed secrets (rotate the leaked secret too!).',
  },
  {
    section: 'Security & Signing',
    title: 'Safe force push without overwriting teammates',
    command: 'git push --force-with-lease',
    note: 'Fails safely if remote branch moved since your last fetch.',
  },
  {
    section: 'Branching & Sync',
    title: 'Create & switch to new branch',
    command: 'git switch -c feature/my-change',
    note: 'Modern replacement for git checkout -b.',
  },
  {
    section: 'Branching & Sync',
    title: 'Interactive rebase last N commits',
    command: 'git rebase -i HEAD~3',
    note: 'Squash, reorder, or reword recent commits before merging.',
  },
  {
    section: 'Undo & Diagnostics',
    title: 'Undo last commit keeping changes staged',
    command: 'git reset --soft HEAD~1',
    note: 'Safely uncommits without discarding working tree edits.',
  },
  {
    section: 'Undo & Diagnostics',
    title: 'Search commit history for a deleted string/token',
    command: 'git log -S "SECRET_PATTERN" -p',
    note: 'Pickaxe search finds commits that added or removed the exact string.',
  },
  {
    section: 'Undo & Diagnostics',
    title: 'Recover lost commit via reflog',
    command: 'git reflog && git checkout <commit-hash>',
    note: 'Lists local HEAD movements so orphaned commits can be recovered.',
  },
]

export default function GitMemoTool() {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return GIT_COMMANDS
    return GIT_COMMANDS.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.command.toLowerCase().includes(q) ||
        g.section.toLowerCase().includes(q) ||
        g.note.toLowerCase().includes(q),
    )
  }, [query])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌿</span>
          <span>Git Security &amp; Command Cheatsheet</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Quick reference for Git commit signing, secret history purging, safe rebasing, and reflog recovery.
        </p>
      </header>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search Git commands (e.g. signing, secret, rebase, reflog)..."
        className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-4 py-2.5 text-sm"
      />

      <div className="space-y-3">
        {filtered.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">{item.title}</span>
              <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                {item.section}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2.5">
              <code className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">{item.command}</code>
              <CopyButton text={item.command} />
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-400">{item.note}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
