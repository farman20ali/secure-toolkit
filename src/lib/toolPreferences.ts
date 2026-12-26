import { useCallback, useEffect, useState } from 'react'

const FAVORITES_KEY = 'secure_toolkit_favorites'
const RECENT_KEY = 'secure_toolkit_recent'
const PREFS_EVENT = 'secure-toolkit-prefs-updated'
const MAX_RECENT = 6

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function writeIdList(key: string, ids: string[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(ids))
    window.dispatchEvent(new CustomEvent(PREFS_EVENT))
  } catch {
    // Ignore storage quota errors
  }
}

export function getFavorites(): string[] {
  return readIdList(FAVORITES_KEY)
}

export function toggleFavoriteTool(toolId: string): string[] {
  const current = getFavorites()
  const exists = current.includes(toolId)
  const next = exists ? current.filter((id) => id !== toolId) : [toolId, ...current]
  writeIdList(FAVORITES_KEY, next)
  return next
}

export function getRecentTools(): string[] {
  return readIdList(RECENT_KEY)
}

export function recordRecentTool(toolId: string): void {
  const current = getRecentTools()
  const next = [toolId, ...current.filter((id) => id !== toolId)].slice(0, MAX_RECENT)
  writeIdList(RECENT_KEY, next)
}

export function clearRecentTools(): void {
  writeIdList(RECENT_KEY, [])
}

export function useToolPreferences() {
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites())
  const [recent, setRecent] = useState<string[]>(() => getRecentTools())

  const refresh = useCallback(() => {
    setFavorites(getFavorites())
    setRecent(getRecentTools())
  }, [])

  useEffect(() => {
    window.addEventListener(PREFS_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(PREFS_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [refresh])

  const toggleFavorite = useCallback((toolId: string) => {
    toggleFavoriteTool(toolId)
  }, [])

  const clearRecent = useCallback(() => {
    clearRecentTools()
  }, [])

  return { favorites, recent, toggleFavorite, clearRecent }
}
