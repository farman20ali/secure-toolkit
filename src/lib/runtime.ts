export function isTauriDesktop(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
}
