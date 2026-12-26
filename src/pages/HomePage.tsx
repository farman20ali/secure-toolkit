import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  categories,
  getToolById,
  matchesToolSearch,
  searchSubTools,
  tools,
  type ToolCategory,
  type ToolRuntime,
} from '../tools/registry'
import { ToolCard } from '../components/ToolCard'
import { isTauriDesktop } from '../lib/runtime'
import { useToolPreferences } from '../lib/toolPreferences'
import { useI18n } from '../context/useI18n'
import type { TranslationKey } from '../lib/i18nCatalog'

export function HomePage() {
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'all'>('all')
  const [runtimeFilter, setRuntimeFilter] = useState<ToolRuntime | 'all'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const inDesktop = isTauriDesktop()
  const { favorites, recent, toggleFavorite, clearRecent } = useToolPreferences()
  const { t } = useI18n()

  const filteredTools = tools.filter((tool) => {
    const matchesCategory = activeCategory === 'all' || tool.category === activeCategory
    const matchesRuntime = runtimeFilter === 'all' || tool.runtime === runtimeFilter
    const matchesSearch = matchesToolSearch(tool, searchQuery)
    return matchesCategory && matchesRuntime && matchesSearch
  })

  const subToolMatches = searchQuery.trim() ? searchSubTools(searchQuery).slice(0, 8) : []
  const favoriteTools = favorites.map(getToolById).filter((t): t is NonNullable<typeof t> => Boolean(t))
  const recentTools = recent
    .filter((id) => !favorites.includes(id))
    .map(getToolById)
    .filter((t): t is NonNullable<typeof t> => Boolean(t))

  const showQuickSections = !searchQuery.trim() && activeCategory === 'all' && runtimeFilter === 'all'

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <section className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          {inDesktop ? `🖥️ ${t('home.badgeDesktop')}` : `🛡️ ${t('home.badgeBrowser')}`}
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
          {t('home.title')}
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
          {t('home.subtitle')} <kbd className="rounded border border-slate-300 dark:border-zinc-700 px-1.5 py-0.5 text-[11px] font-mono">Ctrl+K</kbd>
        </p>

        {/* Dashboard Search Input */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1 max-w-xl">
            <input
              type="text"
              placeholder={t('home.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pl-10 text-sm text-slate-900 shadow-xs placeholder-slate-400 focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder-zinc-500"
            />
            <span className="absolute left-3.5 top-3 text-slate-400 dark:text-zinc-500">🔍</span>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-3 text-xs text-slate-400 hover:text-slate-600 dark:text-zinc-500 dark:hover:text-zinc-300"
              >
                ✕ {t('home.clear')}
              </button>
            )}
          </div>

          {/* Runtime Filter */}
          <select
            value={runtimeFilter}
            onChange={(e) => setRuntimeFilter(e.target.value as ToolRuntime | 'all')}
            aria-label="Filter by execution mode"
            className="rounded-xl border border-slate-300 bg-white px-3 py-3 text-xs font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="all">{t('home.allRuntimes', { count: tools.length })}</option>
            <option value="browser-only">{t('home.runtimeBrowser')}</option>
            <option value="browser-hardware">{t('home.runtimeHardware')}</option>
            <option value="relay-or-desktop">{t('home.runtimeDesktop')}</option>
          </select>
        </div>
      </section>

      {/* Sub-Tool Direct Jump Results when searching */}
      {subToolMatches.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            {t('home.subToolMatches')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {subToolMatches.map(({ tool, subTool, path }) => (
              <Link
                key={`${tool.id}-${subTool.id}`}
                to={path}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:border-emerald-500 hover:bg-emerald-500/15 transition"
              >
                <span>{tool.icon}</span>
                <span>{subTool.title}</span>
                <span className="text-[10px] text-slate-500 dark:text-zinc-400">({tool.title})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Favorites Section */}
      {showQuickSections && favoriteTools.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <span>★</span>
            <span>{t('home.favorites', { count: favoriteTools.length })}</span>
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {favoriteTools.map((tool) => (
              <ToolCard
                key={`fav-${tool.id}`}
                tool={tool}
                isFavorite
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recently Used Section */}
      {showQuickSections && recentTools.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center gap-1.5">
              <span>🕘</span>
              <span>{t('home.recent')}</span>
            </h2>
            <button
              type="button"
              onClick={clearRecent}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200"
            >
              {t('home.clearRecent')}
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {recentTools.map((tool) => (
              <ToolCard
                key={`recent-${tool.id}`}
                tool={tool}
                isFavorite={favorites.includes(tool.id)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* Category Pills & Tools Grid */}
      <section className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-3">
          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              onClick={() => setActiveCategory('all')}
              className={`rounded-lg px-3.5 py-1.5 font-semibold transition-colors ${
                activeCategory === 'all'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {t('home.allUtilities', { count: tools.length })}
            </button>
            {categories.map((cat) => {
              const count = tools.filter((t) => t.category === cat.id).length
              if (count === 0) return null
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors ${
                    activeCategory === cat.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{t(`cat.${cat.id}` as TranslationKey)}</span>
                  <span className="opacity-70 text-[10px]">({count})</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Search Results / Tools Grid */}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {filteredTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isFavorite={favorites.includes(tool.id)}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>

        {filteredTools.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-800 p-8 text-center text-sm text-slate-500 dark:text-zinc-400">
            {t('home.noResults', { query: searchQuery })}
          </div>
        )}
      </section>
    </div>
  )
}
