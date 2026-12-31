import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../context/useTheme'
import {
  getThemePreset,
  ICE_MIST_PALETTE,
  OCEAN_NIGHT_PALETTE,
  SLATE_DUSK_PALETTE,
  THEME_PRESETS,
  WARM_SAGE_PALETTE,
  type CustomThemePalette,
} from '../lib/themes'

const CUSTOM_COLOR_FIELDS: { key: keyof Omit<CustomThemePalette, 'baseMode'>; label: string }[] = [
  { key: 'bg', label: 'Background' },
  { key: 'surface', label: 'Cards & Sidebar' },
  { key: 'elevated', label: 'Inputs & Pills' },
  { key: 'border', label: 'Borders' },
  { key: 'text', label: 'Primary Text' },
  { key: 'muted', label: 'Muted Text' },
  { key: 'accent', label: 'Accent' },
]

const STARTER_BASES: { label: string; palette: CustomThemePalette }[] = [
  { label: 'Slate Dusk', palette: SLATE_DUSK_PALETTE },
  { label: 'Warm Paper', palette: WARM_SAGE_PALETTE },
  { label: 'Ocean Night', palette: OCEAN_NIGHT_PALETTE },
  { label: 'Ice Mist', palette: ICE_MIST_PALETTE },
  {
    label: 'Midnight',
    palette: {
      baseMode: 'dark',
      bg: '#09090b',
      surface: '#18181b',
      elevated: '#27272a',
      border: '#27272a',
      text: '#f4f4f5',
      muted: '#a1a1aa',
      accent: '#34d399',
    },
  },
  {
    label: 'Crisp Light',
    palette: {
      baseMode: 'light',
      bg: '#f8fafc',
      surface: '#ffffff',
      elevated: '#f1f5f9',
      border: '#cbd5e1',
      text: '#0f172a',
      muted: '#475569',
      accent: '#059669',
    },
  },
]

export function ThemeSwitcher() {
  const { theme, customPalette, setTheme, setCustomPalette, resetCustomPalette } = useTheme()
  const [open, setOpen] = useState(false)
  const [showCustomizer, setShowCustomizer] = useState(() => theme === 'custom')
  const containerRef = useRef<HTMLDivElement>(null)

  const activePreset = getThemePreset(theme)
  const activeIcon = theme === 'custom' ? '🎨' : (activePreset?.icon ?? '🌌')
  const activeName = theme === 'custom' ? 'Custom' : (activePreset?.name ?? 'Theme')

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const updateCustomField = (field: keyof Omit<CustomThemePalette, 'baseMode'>, value: string) => {
    setCustomPalette({
      ...customPalette,
      [field]: value,
    })
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Switch or customize theme"
        className="flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500/60 hover:bg-slate-200 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        <span>{activeIcon}</span>
        <span className="hidden sm:inline">{activeName}</span>
        <span className="text-[10px] opacity-70">▾</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1rem)] max-h-[82vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 z-50 space-y-2.5"
        >
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Appearance &amp; Themes
            </span>
            <button
              type="button"
              onClick={() => setShowCustomizer((prev) => !prev)}
              className="text-[11px] font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {showCustomizer ? 'Hide Customizer' : '🎨 Customize'}
            </button>
          </div>

          <div className="space-y-1.5">
            {THEME_PRESETS.map((preset) => {
              const isSelected = theme === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => setTheme(preset.id)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-200 bg-slate-50/70 hover:border-emerald-500/50 dark:border-zinc-800 dark:bg-zinc-950/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-base shrink-0">{preset.icon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                          {preset.name}
                        </span>
                        {preset.isDefault && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                        {preset.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {preset.swatch.map((color, idx) => (
                      <span
                        key={`${preset.id}-${idx}`}
                        className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/20"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    {isSelected && (
                      <span className="ml-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        ✓
                      </span>
                    )}
                  </div>
                </button>
              )
            })}

            {/* Custom Theme Entry */}
            <button
              type="button"
              role="menuitemradio"
              aria-checked={theme === 'custom'}
              onClick={() => {
                setTheme('custom')
                setShowCustomizer(true)
              }}
              className={`w-full flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                theme === 'custom'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : 'border-slate-200 bg-slate-50/70 hover:border-emerald-500/50 dark:border-zinc-800 dark:bg-zinc-950/60'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-base shrink-0">🎨</span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100">Custom Theme</div>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                    Tune colors live &amp; save to browser
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {[customPalette.bg, customPalette.surface, customPalette.accent].map((color, idx) => (
                  <span
                    key={`custom-${idx}`}
                    className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/20"
                    style={{ backgroundColor: color }}
                  />
                ))}
                {theme === 'custom' && (
                  <span className="ml-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">✓</span>
                )}
              </div>
            </button>
          </div>

          {showCustomizer && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-zinc-800 dark:bg-zinc-950 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-zinc-400">
                  Base Contrast Mode
                </span>
                <div className="inline-flex rounded-lg border border-slate-300 dark:border-zinc-700 overflow-hidden text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setCustomPalette({ ...customPalette, baseMode: 'dark' })}
                    className={`px-2 py-0.5 ${
                      customPalette.baseMode === 'dark'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300'
                    }`}
                  >
                    Dark
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomPalette({ ...customPalette, baseMode: 'light' })}
                    className={`px-2 py-0.5 ${
                      customPalette.baseMode === 'light'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300'
                    }`}
                  >
                    Light
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mr-1">
                  Start from:
                </span>
                {STARTER_BASES.map((starter) => (
                  <button
                    key={starter.label}
                    type="button"
                    onClick={() => setCustomPalette({ ...starter.palette })}
                    className="rounded border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-1.5 py-0.5 text-[10px] font-semibold hover:border-emerald-500"
                  >
                    {starter.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {CUSTOM_COLOR_FIELDS.map((field) => (
                  <label
                    key={field.key}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2 py-1 text-[10px] font-semibold cursor-pointer"
                  >
                    <span className="truncate">{field.label}</span>
                    <input
                      type="color"
                      value={customPalette[field.key]}
                      onChange={(e) => updateCustomField(field.key, e.target.value)}
                      className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-slate-500 dark:text-zinc-400">
                  Saved locally in browser
                </span>
                <button
                  type="button"
                  onClick={resetCustomPalette}
                  className="rounded-md border border-slate-300 dark:border-zinc-700 px-2 py-0.5 text-[10px] font-semibold hover:border-emerald-500"
                >
                  ↺ Reset
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
