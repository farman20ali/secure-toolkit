// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  applyThemeToDocument,
  computeThemeCssVars,
  DEFAULT_THEME_ID,
  ICE_MIST_PALETTE,
  isValidThemeId,
  mixHex,
  OCEAN_NIGHT_PALETTE,
  sanitizeCustomPalette,
  SLATE_DUSK_PALETTE,
  THEME_PRESETS,
  WARM_SAGE_PALETTE,
} from './themes'

describe('theme registry & customizer', () => {
  it('provides Slate Dusk as default along with Warm Paper, Ocean Night, Ice Mist, Midnight Dark, and Crisp Light', () => {
    const ids = THEME_PRESETS.map((t) => t.id)
    expect(ids).toContain('slate-dusk')
    expect(ids).toContain('warm-sage')
    expect(ids).toContain('ocean-night')
    expect(ids).toContain('ice-mist')
    expect(ids).toContain('dark')
    expect(ids).toContain('light')
    expect(DEFAULT_THEME_ID).toBe('slate-dusk')
    expect(isValidThemeId('slate-dusk')).toBe(true)
    expect(isValidThemeId('custom')).toBe(true)
    expect(isValidThemeId('unknown-theme')).toBe(false)
  })

  it('mixes hex colors and sanitizes invalid custom palettes', () => {
    expect(mixHex('#000000', '#ffffff', 0.5)).toBe('#808080')
    const sanitized = sanitizeCustomPalette({ baseMode: 'light', bg: 'not-a-hex' })
    expect(sanitized.baseMode).toBe('light')
    expect(sanitized.bg).toBe(WARM_SAGE_PALETTE.bg)
  })

  it('computes dark and light CSS custom properties and applies them to document', () => {
    const darkVars = computeThemeCssVars(SLATE_DUSK_PALETTE)
    expect(darkVars['--color-zinc-950']).toBe(SLATE_DUSK_PALETTE.bg)
    expect(darkVars['--color-zinc-900']).toBe(SLATE_DUSK_PALETTE.surface)

    applyThemeToDocument('slate-dusk', SLATE_DUSK_PALETTE)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.getAttribute('data-theme')).toBe('slate-dusk')
    expect(document.documentElement.style.getPropertyValue('--st-bg')).toBe(SLATE_DUSK_PALETTE.bg)

    applyThemeToDocument('dark', SLATE_DUSK_PALETTE)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--st-bg')).toBe('')

    applyThemeToDocument('warm-sage', SLATE_DUSK_PALETTE)
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--st-light-bg')).toBe(WARM_SAGE_PALETTE.bg)

    applyThemeToDocument('ocean-night', SLATE_DUSK_PALETTE)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--st-bg')).toBe(OCEAN_NIGHT_PALETTE.bg)

    applyThemeToDocument('ice-mist', SLATE_DUSK_PALETTE)
    expect(document.documentElement.classList.contains('light')).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--st-light-bg')).toBe(ICE_MIST_PALETTE.bg)
  })
})
