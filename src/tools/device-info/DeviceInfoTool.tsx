import { useMemo } from 'react'
import { CopyButton } from '../../components/CopyButton'

export default function DeviceInfoTool() {
  const info = useMemo(() => {
    const nav = typeof navigator !== 'undefined' ? navigator : null
    const scr = typeof screen !== 'undefined' ? screen : null
    const win = typeof window !== 'undefined' ? window : null

    const rows = [
      { label: 'User Agent', value: nav?.userAgent ?? 'Unavailable' },
      { label: 'Platform', value: nav?.platform ?? 'Unavailable' },
      { label: 'Languages', value: nav?.languages?.join(', ') || nav?.language || 'Unavailable' },
      { label: 'CPU Logical Cores', value: String((nav as Navigator & { hardwareConcurrency?: number })?.hardwareConcurrency ?? 'Hidden') },
      { label: 'Device Memory (GB)', value: String((nav as Navigator & { deviceMemory?: number })?.deviceMemory ?? 'Hidden/Unsupported') },
      { label: 'Screen Resolution', value: scr ? `${scr.width} × ${scr.height} (${scr.colorDepth}-bit)` : 'Unavailable' },
      { label: 'Viewport Size', value: win ? `${win.innerWidth} × ${win.innerHeight} @ ${win.devicePixelRatio}x DPR` : 'Unavailable' },
      { label: 'Timezone', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
      { label: 'Web Crypto Subtle', value: typeof crypto !== 'undefined' && Boolean(crypto.subtle) ? '✅ Available' : '❌ Unavailable' },
      { label: 'WebAuthn Passkeys', value: win && 'PublicKeyCredential' in win ? '✅ Available' : '❌ Unavailable' },
      { label: 'MediaDevices API', value: nav && 'mediaDevices' in nav ? '✅ Available' : '❌ Unavailable' },
      { label: 'Cookies Enabled', value: nav?.cookieEnabled ? 'Yes' : 'No' },
    ]
    return rows
  }, [])

  const jsonExport = useMemo(
    () => JSON.stringify(Object.fromEntries(info.map((r) => [r.label, r.value])), null, 2),
    [info],
  )

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>💻</span>
          <span>Device &amp; Browser Security Info</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Inspect device viewport, navigator properties, WebCrypto/WebAuthn support, and browser fingerprinting exposure locally.
        </p>
      </header>

      <div className="flex justify-end">
        <CopyButton text={jsonExport} label="Copy Device Report JSON" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {info.map((row) => (
          <div
            key={row.label}
            className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-1"
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{row.label}</div>
            <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
              {row.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
