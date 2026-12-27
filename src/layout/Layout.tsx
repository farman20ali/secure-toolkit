import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { CommandPalette } from '../components/CommandPalette'
import { useTheme } from '../context/useTheme'
import { useI18n } from '../context/useI18n'
import { LOCALE_OPTIONS, type Locale } from '../lib/i18nCatalog'
import { tools } from '../tools/registry'
import { isTauriDesktop } from '../lib/runtime'

export function Layout({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const { locale, setLocale, t } = useI18n()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const inDesktop = isTauriDesktop()

  const currentTool = tools.find((t) => t.path === location.pathname)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="flex min-h-screen bg-white text-slate-900 font-sans antialiased dark:bg-zinc-950 dark:text-zinc-100">
      {/* Sidebar for Direct Tool Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Navbar */}
        <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/90 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              {/* Mobile Sidebar Toggle */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden rounded-md border border-zinc-300 p-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                aria-label="Toggle Navigation Sidebar"
              >
                ☰ Menu
              </button>

              <Link
                to="/"
                className="flex items-center gap-2 font-bold tracking-tight text-slate-900 dark:text-zinc-50 hover:text-emerald-500 transition-colors shrink-0"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                  🛡️
                </span>
                <span className="hidden sm:inline">{t('app.name')}</span>
              </Link>

              {/* Current Location Breadcrumb */}
              {currentTool && (
                <div className="hidden md:flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 border-l border-zinc-300 dark:border-zinc-800 pl-3 min-w-0">
                  <span>/</span>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5 truncate">
                    <span>{currentTool.icon}</span>
                    <span className="truncate">{currentTool.title}</span>
                    {currentTool.runtime === 'relay-or-desktop' && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                        Relay / Desktop
                      </span>
                    )}
                    {currentTool.runtime === 'browser-hardware' && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300 shrink-0">
                        Hardware API
                      </span>
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Top Right Controls */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="flex items-center gap-2 rounded-lg border border-zinc-300 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/60 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                title="Open Command Palette (Ctrl+K)"
              >
                <span>🔍</span>
                <span className="hidden sm:inline">{t('nav.quickJump')}</span>
                <kbd className="hidden md:inline rounded border border-slate-300 dark:border-zinc-700 px-1 py-0.2 text-[10px] font-mono opacity-80">
                  Ctrl+K
                </kbd>
              </button>

              {inDesktop && (
                <span className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  🖥️ {t('nav.desktopApp')}
                </span>
              )}

              {/* Language Switcher */}
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                aria-label={t('nav.language')}
                title={t('nav.language')}
                className="rounded-lg border border-zinc-300 bg-slate-100 px-2 py-1.5 text-xs font-semibold text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 focus:border-emerald-500 focus:outline-none"
              >
                {LOCALE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {/* Theme Toggle Button */}
              <button
                onClick={toggleTheme}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                title="Toggle Light / Dark Mode"
              >
                {theme === 'dark' ? `☀️ ${t('nav.light')}` : `🌙 ${t('nav.dark')}`}
              </button>

              <a
                href="https://hub.docker.com/r/alienhub/secure-toolkit"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex rounded-lg border border-zinc-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
                title="Self-host with Docker"
              >
                Docker 🐳
              </a>

              <a
                href="https://github.com/farman20ali/secure-toolkit"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex rounded-lg border border-zinc-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              >
                GitHub ⭐
              </a>
            </div>
          </div>
        </header>

        {/* Page Content Container */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">{children}</main>

        {/* Footer */}
        <footer className="border-t border-zinc-200 dark:border-zinc-800 py-4 text-center text-xs text-slate-500 dark:text-zinc-500">
          <p>{t('footer.privacy')}</p>
        </footer>
      </div>

      <CommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  )
}
