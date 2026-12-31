import { useEffect, useState } from 'react'
import { ThemeContext } from './useTheme'
import {
  applyThemeToDocument,
  DEFAULT_CUSTOM_PALETTE,
  DEFAULT_THEME_ID,
  isValidThemeId,
  sanitizeCustomPalette,
  THEME_PRESETS,
  type CustomThemePalette,
  type ThemeId,
} from '../lib/themes'

const THEME_STORAGE_KEY = 'secure_toolkit_theme'
const CUSTOM_PALETTE_STORAGE_KEY = 'secure_toolkit_custom_theme'

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (isValidThemeId(saved)) return saved
    return DEFAULT_THEME_ID
  })

  const [customPalette, setCustomPaletteState] = useState<CustomThemePalette>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_PALETTE_STORAGE_KEY)
      if (!raw) return { ...DEFAULT_CUSTOM_PALETTE }
      return sanitizeCustomPalette(JSON.parse(raw))
    } catch {
      return { ...DEFAULT_CUSTOM_PALETTE }
    }
  })

  useEffect(() => {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
    localStorage.setItem(CUSTOM_PALETTE_STORAGE_KEY, JSON.stringify(customPalette))
    applyThemeToDocument(theme, customPalette)
  }, [theme, customPalette])

  const toggleTheme = () => {
    setThemeState((prev) => {
      const idx = THEME_PRESETS.findIndex((p) => p.id === prev)
      const nextIdx = idx === -1 ? 0 : (idx + 1) % THEME_PRESETS.length
      return THEME_PRESETS[nextIdx]!.id
    })
  }

  const setTheme = (t: ThemeId) => {
    setThemeState(isValidThemeId(t) ? t : DEFAULT_THEME_ID)
  }

  const setCustomPalette = (palette: CustomThemePalette) => {
    setCustomPaletteState(sanitizeCustomPalette(palette))
    setThemeState('custom')
  }

  const resetCustomPalette = () => {
    setCustomPaletteState({ ...DEFAULT_CUSTOM_PALETTE })
    setThemeState('custom')
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        customPalette,
        toggleTheme,
        setTheme,
        setCustomPalette,
        resetCustomPalette,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}
