import { isTauriDesktop } from '../lib/runtime'
import type { ToolRuntime } from '../tools/registry'

interface RuntimeBannerProps {
  runtime: ToolRuntime
  detail?: string
}

export function RuntimeBanner({ runtime, detail }: RuntimeBannerProps) {
  const inDesktop = isTauriDesktop()

  if (runtime === 'browser-only') {
    return null
  }

  if (runtime === 'browser-hardware') {
    return (
      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-900 dark:text-sky-200 flex items-start gap-3">
        <span className="text-base leading-none mt-0.5">🔌</span>
        <div className="space-y-0.5">
          <div className="font-bold">
            Browser + Device / Hardware API Mode
          </div>
          <p className="opacity-90 leading-relaxed">
            {detail ??
              'This utility executes locally without external servers, but requires browser/OS hardware APIs or permissions (e.g., WebAuthn authenticator, camera, or device capabilities).'}
          </p>
        </div>
      </div>
    )
  }

  // relay-or-desktop
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-xs flex items-start gap-3 ${
        inDesktop
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
          : 'border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-200'
      }`}
    >
      <span className="text-base leading-none mt-0.5">{inDesktop ? '🖥️' : '⚠️'}</span>
      <div className="space-y-1">
        <div className="font-bold">
          {inDesktop
            ? 'Desktop Native Backend Active (Tauri)'
            : 'Not Purely Browser-Based — Requires Local Relay or Desktop App for Live Execution'}
        </div>
        <p className="opacity-90 leading-relaxed">
          {detail ??
            (inDesktop
              ? 'Running inside the Tauri desktop app: native Rust sockets/network commands are available directly without running a separate Node relay.'
              : 'Web browsers restrict raw TCP/SMTP/DNS sockets for security. Offline simulation, validation, and code generation work in the browser; live network execution requires running `npm run relay` locally or using the Tauri Desktop build.')}
        </p>
      </div>
    </div>
  )
}
