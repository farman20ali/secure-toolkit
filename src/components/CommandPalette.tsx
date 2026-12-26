import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getToolById, matchesToolSearch, searchSubTools, tools } from '../tools/registry'
import { useToolPreferences } from '../lib/toolPreferences'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
}

interface PaletteItem {
  key: string
  icon: string
  title: string
  subtitle: string
  path: string
  badge?: string
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const { favorites, recent } = useToolPreferences()

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIdx(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [isOpen])

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim()
    if (!q) {
      const seen = new Set<string>()
      const quick: PaletteItem[] = []
      for (const id of [...favorites, ...recent]) {
        if (seen.has(id)) continue
        const t = getToolById(id)
        if (!t) continue
        seen.add(id)
        quick.push({
          key: `quick-${t.id}`,
          icon: t.icon,
          title: t.title,
          subtitle: favorites.includes(id) ? '★ Favorite' : '🕘 Recently Used',
          path: t.path,
        })
      }
      for (const t of tools) {
        if (quick.length >= 12) break
        if (seen.has(t.id)) continue
        seen.add(t.id)
        quick.push({
          key: `tool-${t.id}`,
          icon: t.icon,
          title: t.title,
          subtitle: t.description,
          path: t.path,
        })
      }
      return quick
    }

    const subMatches = searchSubTools(q).map((m) => ({
      key: `sub-${m.tool.id}-${m.subTool.id}`,
      icon: m.tool.icon,
      title: `${m.subTool.title}`,
      subtitle: `${m.tool.title} • Sub-tool`,
      path: m.path,
      badge: 'Tab',
    }))

    const toolMatches = tools
      .filter((t) => matchesToolSearch(t, q))
      .map((t) => ({
        key: `tool-${t.id}`,
        icon: t.icon,
        title: t.title,
        subtitle: t.description,
        path: t.path,
        badge: t.runtime === 'relay-or-desktop' ? 'NET' : undefined,
      }))

    return [...subMatches, ...toolMatches].slice(0, 18)
  }, [query, favorites, recent])

  useEffect(() => {
    setSelectedIdx(0)
  }, [query])

  if (!isOpen) return null

  const handleSelect = (item: PaletteItem) => {
    onClose()
    navigate(item.path)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIdx((i) => (items.length === 0 ? 0 : (i + 1) % items.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIdx((i) => (items.length === 0 ? 0 : (i - 1 + items.length) % items.length))
    } else if (e.key === 'Enter' && items[selectedIdx]) {
      e.preventDefault()
      handleSelect(items[selectedIdx]!)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-xs px-4 pt-16 sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-zinc-800 px-4 py-3">
          <span className="text-slate-400">🔍</span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any tool or sub-tool (e.g. WiFi QR, bcrypt, YAML, IPv6, JWT)..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-zinc-100 placeholder-slate-400 focus:outline-none"
          />
          <kbd className="rounded border border-slate-300 dark:border-zinc-700 px-1.5 py-0.5 text-[10px] font-mono text-slate-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">No matching tools found for "{query}".</div>
          ) : (
            items.map((item, idx) => {
              const active = idx === selectedIdx
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-lg shrink-0">{item.icon}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{item.title}</div>
                      <div className="text-[11px] opacity-75 truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  {item.badge && (
                    <span className="shrink-0 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-zinc-800 px-4 py-2 text-[10px] text-slate-500">
          <span>↑↓ Navigate • ↵ Open • ESC Close</span>
          <span>Ctrl+K / ⌘K</span>
        </div>
      </div>
    </div>
  )
}
