export type ThemeBaseMode = 'dark' | 'light'

export interface CustomThemePalette {
  baseMode: ThemeBaseMode
  bg: string
  surface: string
  elevated: string
  border: string
  text: string
  muted: string
  accent: string
}

export interface ThemePreset {
  id: string
  name: string
  icon: string
  description: string
  baseMode: ThemeBaseMode
  isDefault?: boolean
  swatch: [string, string, string]
  palette?: CustomThemePalette
}

export const DEFAULT_THEME_ID = 'slate-dusk'

export const SLATE_DUSK_PALETTE: CustomThemePalette = {
  baseMode: 'dark',
  bg: '#141b26',
  surface: '#1b2434',
  elevated: '#243044',
  border: '#2c3a50',
  text: '#e6edf6',
  muted: '#94a3b8',
  accent: '#34d399',
}

export const WARM_SAGE_PALETTE: CustomThemePalette = {
  baseMode: 'light',
  bg: '#f2efe7',
  surface: '#faf8f2',
  elevated: '#e8e3d6',
  border: '#cfc8b8',
  text: '#1e262c',
  muted: '#525e68',
  accent: '#047857',
}

export const DEFAULT_CUSTOM_PALETTE: CustomThemePalette = { ...SLATE_DUSK_PALETTE }

/**
 * Extensible theme registry. Add more preset objects here to expose
 * additional built-in themes automatically in the theme switcher.
 */
export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'slate-dusk',
    name: 'Slate Dusk',
    icon: '🌌',
    description: 'Eye-comfort cool slate with balanced contrast',
    baseMode: 'dark',
    isDefault: true,
    swatch: ['#141b26', '#1b2434', '#34d399'],
    palette: SLATE_DUSK_PALETTE,
  },
  {
    id: 'warm-sage',
    name: 'Warm Paper',
    icon: '🍃',
    description: 'Low-glare warm daylight paper & forest emerald',
    baseMode: 'light',
    swatch: ['#f2efe7', '#faf8f2', '#047857'],
    palette: WARM_SAGE_PALETTE,
  },
  {
    id: 'dark',
    name: 'Midnight Dark',
    icon: '🌙',
    description: 'Original ultra-dark zinc theme',
    baseMode: 'dark',
    swatch: ['#09090b', '#18181b', '#34d399'],
  },
  {
    id: 'light',
    name: 'Crisp Light',
    icon: '☀️',
    description: 'Original bright white & slate theme',
    baseMode: 'light',
    swatch: ['#f8fafc', '#ffffff', '#059669'],
  },
]

export type ThemeId = string

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value)
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return hexA
  const t = Math.min(1, Math.max(0, weightB))
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ]
  const [r1, g1, b1] = parse(hexA)
  const [r2, g2, b2] = parse(hexB)
  const ch = (a: number, b: number) =>
    Math.round(a + (b - a) * t)
      .toString(16)
      .padStart(2, '0')
  return `#${ch(r1!, r2!)}${ch(g1!, g2!)}${ch(b1!, b2!)}`
}

export function sanitizeCustomPalette(raw: unknown): CustomThemePalette {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CUSTOM_PALETTE }
  const obj = raw as Record<string, unknown>
  const baseMode: ThemeBaseMode = obj.baseMode === 'light' ? 'light' : 'dark'
  const fallback = baseMode === 'light' ? WARM_SAGE_PALETTE : SLATE_DUSK_PALETTE
  return {
    baseMode,
    bg: isValidHexColor(obj.bg) ? obj.bg : fallback.bg,
    surface: isValidHexColor(obj.surface) ? obj.surface : fallback.surface,
    elevated: isValidHexColor(obj.elevated) ? obj.elevated : fallback.elevated,
    border: isValidHexColor(obj.border) ? obj.border : fallback.border,
    text: isValidHexColor(obj.text) ? obj.text : fallback.text,
    muted: isValidHexColor(obj.muted) ? obj.muted : fallback.muted,
    accent: isValidHexColor(obj.accent) ? obj.accent : fallback.accent,
  }
}

export function isValidThemeId(id: string | null): id is ThemeId {
  if (!id) return false
  return id === 'custom' || THEME_PRESETS.some((p) => p.id === id)
}

export function getThemePreset(id: ThemeId): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => p.id === id)
}

const MANAGED_CSS_VARS = [
  '--st-bg',
  '--st-surface',
  '--st-elevated',
  '--st-border',
  '--st-text',
  '--st-muted',
  '--st-accent',
  '--st-light-bg',
  '--st-light-surface',
  '--st-light-elevated',
  '--st-light-border',
  '--st-light-text',
  '--st-light-label',
  '--st-light-muted',
  '--st-light-placeholder',
  '--st-light-accent',
  '--st-light-accent-solid',
  '--st-light-accent-hover',
  '--color-white',
  '--color-slate-50',
  '--color-slate-100',
  '--color-slate-200',
  '--color-slate-300',
  '--color-slate-700',
  '--color-slate-800',
  '--color-slate-900',
  '--color-slate-950',
  '--color-zinc-50',
  '--color-zinc-100',
  '--color-zinc-200',
  '--color-zinc-300',
  '--color-zinc-400',
  '--color-zinc-500',
  '--color-zinc-700',
  '--color-zinc-800',
  '--color-zinc-900',
  '--color-zinc-950',
  '--color-emerald-400',
  '--color-emerald-500',
  '--color-emerald-600',
  '--color-emerald-700',
] as const

export function computeThemeCssVars(palette: CustomThemePalette): Record<string, string> {
  if (palette.baseMode === 'dark') {
    const hoverBorder = mixHex(palette.border, palette.text, 0.16)
    return {
      '--st-bg': palette.bg,
      '--st-surface': palette.surface,
      '--st-elevated': palette.elevated,
      '--st-border': palette.border,
      '--st-text': palette.text,
      '--st-muted': palette.muted,
      '--st-accent': palette.accent,
      '--color-zinc-950': palette.bg,
      '--color-slate-950': palette.bg,
      '--color-zinc-900': palette.surface,
      '--color-slate-900': palette.surface,
      '--color-zinc-800': palette.border,
      '--color-slate-800': palette.elevated,
      '--color-zinc-700': hoverBorder,
      '--color-slate-700': hoverBorder,
      '--color-zinc-50': palette.text,
      '--color-zinc-100': palette.text,
      '--color-zinc-200': mixHex(palette.text, palette.muted, 0.15),
      '--color-zinc-300': mixHex(palette.text, palette.muted, 0.32),
      '--color-zinc-400': palette.muted,
      '--color-zinc-500': mixHex(palette.muted, palette.bg, 0.15),
      '--color-emerald-400': palette.accent,
      '--color-emerald-500': palette.accent,
      '--color-emerald-600': mixHex(palette.accent, '#000000', 0.18),
    }
  }

  const darkerAccent = mixHex(palette.accent, '#000000', 0.15)
  return {
    '--st-light-bg': palette.bg,
    '--st-light-surface': palette.surface,
    '--st-light-elevated': palette.elevated,
    '--st-light-border': palette.border,
    '--st-light-text': palette.text,
    '--st-light-label': mixHex(palette.text, palette.muted, 0.28),
    '--st-light-muted': palette.muted,
    '--st-light-placeholder': mixHex(palette.muted, palette.surface, 0.42),
    '--st-light-accent': palette.accent,
    '--st-light-accent-solid': palette.accent,
    '--st-light-accent-hover': darkerAccent,
    '--color-white': palette.surface,
    '--color-slate-50': palette.bg,
    '--color-slate-100': palette.elevated,
    '--color-slate-200': palette.border,
    '--color-slate-300': palette.border,
    '--color-slate-900': palette.text,
    '--color-emerald-600': palette.accent,
    '--color-emerald-700': darkerAccent,
    '--color-emerald-500': mixHex(palette.accent, '#ffffff', 0.12),
  }
}

export function applyThemeToDocument(themeId: ThemeId, customPalette: CustomThemePalette): void {
  const root = document.documentElement
  const body = document.body
  const preset = getThemePreset(themeId)
  const palette = themeId === 'custom' ? customPalette : preset?.palette
  const baseMode: ThemeBaseMode =
    themeId === 'custom' ? customPalette.baseMode : (preset?.baseMode ?? 'dark')

  for (const prop of MANAGED_CSS_VARS) {
    root.style.removeProperty(prop)
  }

  root.setAttribute('data-theme', themeId)
  if (baseMode === 'dark') {
    root.classList.add('dark')
    root.classList.remove('light')
    body.classList.add('dark')
    body.classList.remove('light')
    root.style.colorScheme = 'dark'
  } else {
    root.classList.add('light')
    root.classList.remove('dark')
    body.classList.add('light')
    body.classList.remove('dark')
    root.style.colorScheme = 'light'
  }

  if (palette) {
    const vars = computeThemeCssVars(palette)
    for (const [key, val] of Object.entries(vars)) {
      root.style.setProperty(key, val)
    }
  } else {
    root.style.removeProperty('color-scheme')
  }
}
