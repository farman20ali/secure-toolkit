// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import {
  getLocaleDirection,
  isSupportedLocale,
  LOCALE_OPTIONS,
  translateMessage,
} from './i18nCatalog'

describe('i18nCatalog', () => {
  it('supports multiple locales with explicit text directions', () => {
    expect(LOCALE_OPTIONS.map((o) => o.code)).toEqual(['en', 'es', 'fr', 'de', 'ar'])
    expect(isSupportedLocale('es')).toBe(true)
    expect(isSupportedLocale('xx')).toBe(false)
    expect(getLocaleDirection('en')).toBe('ltr')
    expect(getLocaleDirection('ar')).toBe('rtl')
  })

  it('interpolates variables and falls back to English for untranslated keys', () => {
    expect(translateMessage('en', 'sidebar.searchPlaceholder', { count: 49 })).toBe('Search 49 tools...')
    expect(translateMessage('es', 'sidebar.searchPlaceholder', { count: 49 })).toBe('Buscar 49 herramientas...')
    expect(translateMessage('ar', 'cat.cryptography')).toBe('التشفير')
    expect(translateMessage('ar', 'cat.auth')).toBe('المصادقة وكلمات المرور')
    // Fallback key present only in EN_MESSAGES
    expect(translateMessage('fr', 'app.name')).toBe('Secure Toolkit')
  })
})
