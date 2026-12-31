import { createContext, useContext } from 'react'
import type { CustomThemePalette, ThemeId } from '../lib/themes'

export type Theme = ThemeId

export type ThemeContextType = {
  theme: ThemeId
  customPalette: CustomThemePalette
  toggleTheme: () => void
  setTheme: (theme: ThemeId) => void
  setCustomPalette: (palette: CustomThemePalette) => void
  resetCustomPalette: () => void
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
