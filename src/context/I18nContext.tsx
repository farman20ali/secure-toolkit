import { useCallback, useEffect, useState } from 'react'
import { I18nContext } from './useI18n'
import {
  detectInitialLocale,
  getLocaleDirection,
  translateMessage,
  type Locale,
  type TranslationKey,
} from '../lib/i18nCatalog'

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => detectInitialLocale())
  const dir = getLocaleDirection(locale)

  useEffect(() => {
    try {
      localStorage.setItem('secure_toolkit_locale', locale)
    } catch {
      // Ignore storage quota errors
    }
    document.documentElement.lang = locale
    document.documentElement.dir = dir
  }, [locale, dir])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
  }, [])

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translateMessage(locale, key, vars),
    [locale],
  )

  return (
    <I18nContext.Provider value={{ locale, dir, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  )
}
