import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Syncs an active tab state with the URL query parameter (?tab=...) so
 * sub-tools inside multi-tool pages are bookmarkable and deep-linkable.
 */
export function useTabParam<T extends string>(
  validTabs: readonly T[],
  defaultTab: T,
  paramName = 'tab',
): [T, (nextTab: T) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const raw = searchParams.get(paramName)
  const activeTab = raw && (validTabs as readonly string[]).includes(raw) ? (raw as T) : defaultTab

  const setActiveTab = useCallback(
    (nextTab: T) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (nextTab === defaultTab) {
            next.delete(paramName)
          } else {
            next.set(paramName, nextTab)
          }
          return next
        },
        { replace: true },
      )
    },
    [defaultTab, paramName, setSearchParams],
  )

  return [activeTab, setActiveTab]
}
