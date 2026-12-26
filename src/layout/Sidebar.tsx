import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { categories, matchesToolSearch, tools, type ToolCategory } from '../tools/registry'
import { isTauriDesktop } from '../lib/runtime'
import { useI18n } from '../context/useI18n'
import type { TranslationKey } from '../lib/i18nCatalog'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation()
  const [searchQuery, setSearchQuery] = useState('')
  const [collapsed, setCollapsed] = useState<Partial<Record<ToolCategory, boolean>>>({})
  const inDesktop = isTauriDesktop()
  const { t } = useI18n()

  const filteredTools = tools.filter((t) => matchesToolSearch(t, searchQuery))

  const activeCategoryIds = categories
    .filter((cat) => tools.some((t) => t.category === cat.id))
    .map((cat) => cat.id)

  const areAllCollapsed = activeCategoryIds.every((id) => Boolean(collapsed[id]))

  const toggleCategory = (catId: ToolCategory) => {
    setCollapsed((prev) => ({ ...prev, [catId]: !prev[catId] }))
  }

  const expandAllCategories = () => {
    setCollapsed({})
  }

  const collapseAllCategories = () => {
    const next: Partial<Record<ToolCategory, boolean>> = {}
    for (const id of activeCategoryIds) next[id] = true
    setCollapsed(next)
  }

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs lg:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 h-dvh flex-col overflow-hidden overscroll-contain border-r border-slate-200 bg-white/95 text-slate-800 backdrop-blur-md transition-transform duration-300 ease-in-out dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-100 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:flex ${
          isOpen ? 'flex translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Header & Search (always pinned at top of sidebar) */}
        <div className="shrink-0 p-4 border-b border-slate-200 dark:border-zinc-800 space-y-3 bg-white/95 dark:bg-zinc-950/95">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              onClick={onClose}
              className="flex items-center gap-2.5 font-extrabold text-sm tracking-tight text-slate-900 dark:text-zinc-50 hover:text-emerald-500 transition-colors"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/30 shadow-xs">
                🛡️
              </span>
              <span>{t('app.name')}</span>
            </Link>
            <button
              onClick={onClose}
              className="lg:hidden rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
              aria-label="Close sidebar"
            >
              ✕
            </button>
          </div>

          {/* Sidebar Quick Tool Search */}
          <div className="relative">
            <input
              type="text"
              placeholder={t('sidebar.searchPlaceholder', { count: tools.length })}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
              >
                ✕
              </button>
            )}
          </div>

          {/* Expand / Collapse All Categories Bar */}
          {!searchQuery && (
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                {t('sidebar.categories', { count: activeCategoryIds.length })}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={expandAllCategories}
                  disabled={!Object.values(collapsed).some(Boolean)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:border-emerald-500/50 hover:text-emerald-600 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-emerald-400 transition-colors"
                >
                  ▾ {t('sidebar.expandAll')}
                </button>
                <button
                  type="button"
                  onClick={collapseAllCategories}
                  disabled={areAllCollapsed}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:border-emerald-500/50 hover:text-emerald-600 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-emerald-400 transition-colors"
                >
                  ▸ {t('sidebar.collapseAll')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Tools List (scrolls independently without scrolling the main viewport) */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-3 text-xs">
          {searchQuery ? (
            <div className="space-y-1">
              <div className="px-2 pb-1 font-bold uppercase text-[11px] tracking-wider text-emerald-700 dark:text-emerald-400">
                {t('sidebar.searchResults', { count: filteredTools.length })}
              </div>
              {filteredTools.map((tool) => {
                const isActive = location.pathname === tool.path
                return (
                  <Link
                    key={tool.id}
                    to={tool.path}
                    onClick={onClose}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 font-medium transition-all duration-150 ${
                      isActive
                        ? 'bg-emerald-500/15 text-emerald-600 font-bold border-l-2 border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-400'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-sm shrink-0">{tool.icon}</span>
                      <span className="truncate">{tool.title}</span>
                    </span>
                    {tool.runtime === 'relay-or-desktop' && (
                      <span className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300">
                        NET
                      </span>
                    )}
                  </Link>
                )
              })}
              {filteredTools.length === 0 && (
                <div className="px-2 text-slate-400 dark:text-zinc-500 text-[11px]">{t('sidebar.noMatches', { query: searchQuery })}</div>
              )}
            </div>
          ) : (
            categories.map((cat) => {
              const catTools = tools.filter((t) => t.category === cat.id)
              if (catTools.length === 0) return null
              const isCollapsed = Boolean(collapsed[cat.id])

              return (
                <div key={cat.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    aria-expanded={!isCollapsed}
                    className="w-full flex items-center justify-between gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/8 px-2.5 py-1.5 text-left font-extrabold uppercase text-[11px] tracking-wider text-emerald-800 hover:bg-emerald-500/15 dark:border-emerald-500/25 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70 transition-colors"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <span className="text-xs">{cat.icon}</span>
                      <span className="truncate">{t(`cat.${cat.id}` as TranslationKey)}</span>
                      <span className="rounded bg-emerald-600/15 px-1.5 py-0.2 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                        {catTools.length}
                      </span>
                    </span>
                    <span className="text-xs font-bold opacity-80">{isCollapsed ? '▸' : '▾'}</span>
                  </button>
                  {!isCollapsed &&
                    catTools.map((tool) => {
                      const isActive = location.pathname === tool.path
                      return (
                        <Link
                          key={tool.id}
                          to={tool.path}
                          onClick={onClose}
                          className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 font-medium transition-all duration-150 ${
                            isActive
                              ? 'bg-emerald-500/15 text-emerald-600 font-bold border-l-2 border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-400'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="text-sm shrink-0">{tool.icon}</span>
                            <span className="truncate">{tool.title}</span>
                          </span>
                          {tool.runtime === 'relay-or-desktop' && (
                            <span
                              title="Requires local relay or Tauri desktop app"
                              className="shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300"
                            >
                              NET
                            </span>
                          )}
                        </Link>
                      )
                    })}
                </div>
              )
            })
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="shrink-0 p-3 border-t border-slate-200 dark:border-zinc-800 text-center text-[11px] font-medium text-slate-500 dark:text-zinc-500">
          {inDesktop ? `🖥️ ${t('sidebar.desktopMode')}` : `🛡️ ${t('sidebar.browserMode')}`}
        </div>
      </aside>
    </>
  )
}
