import { useEffect, useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import {
  parseUserAgent,
  type UserAgentClientHintBrand,
} from '../link-ua-decoder/link-ua-decoder.logic'

interface NavigatorUADataLike {
  brands?: UserAgentClientHintBrand[]
  mobile?: boolean
  platform?: string
  getHighEntropyValues?: (hints: string[]) => Promise<{
    architecture?: string
    bitness?: string
    platformVersion?: string
    fullVersionList?: UserAgentClientHintBrand[]
  }>
}

function detectRuntimeEngineHints(ua: string): { likelyRealBrowser: string; mismatchNote: string | null } {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { likelyRealBrowser: 'Unavailable', mismatchNote: null }
  }
  const win = window as unknown as Record<string, unknown>
  const hasChromeGlobal = Boolean(win.chrome)
  const hasFirefoxGlobal = 'InstallTrigger' in win || 'mozInnerScreenX' in win
  const navWithUaData = navigator as Navigator & {
    userAgentData?: NavigatorUADataLike
    brave?: { isBrave?: () => Promise<boolean> }
  }
  const parsed = parseUserAgent(ua, {
    brands: navWithUaData.userAgentData?.brands,
    platform: navWithUaData.userAgentData?.platform,
    mobile: navWithUaData.userAgentData?.mobile,
  })

  if (parsed.spoofWarning) {
    return {
      likelyRealBrowser: parsed.clientHintBrowser ?? parsed.browser,
      mismatchNote: parsed.spoofWarning,
    }
  }

  if (hasChromeGlobal && !hasFirefoxGlobal && /firefox/i.test(ua)) {
    return {
      likelyRealBrowser: parsed.clientHintBrowser ?? 'Chromium / Google Chrome',
      mismatchNote:
        'Browser globals match Chromium (`window.chrome` present), while `navigator.userAgent` claims Firefox — likely a User-Agent switcher extension or DevTools override.',
    }
  }

  if (hasFirefoxGlobal && !hasChromeGlobal && /chrome/i.test(ua)) {
    return {
      likelyRealBrowser: 'Mozilla Firefox',
      mismatchNote:
        'Browser globals match Firefox (`mozInnerScreenX` present), while `navigator.userAgent` claims Chrome.',
    }
  }

  return {
    likelyRealBrowser: parsed.clientHintBrowser ?? parsed.browser,
    mismatchNote: null,
  }
}

export default function DeviceInfoTool() {
  const [refreshTick, setRefreshTick] = useState(0)
  const [highEntropy, setHighEntropy] = useState<{
    architecture?: string
    bitness?: string
    platformVersion?: string
    fullVersionList?: UserAgentClientHintBrand[]
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { userAgentData?: NavigatorUADataLike }) : null
    if (nav?.userAgentData?.getHighEntropyValues) {
      nav.userAgentData
        .getHighEntropyValues(['architecture', 'bitness', 'platformVersion', 'fullVersionList'])
        .then((vals) => {
          if (!cancelled) setHighEntropy(vals)
        })
        .catch(() => {
          if (!cancelled) setHighEntropy(null)
        })
    }
    return () => {
      cancelled = true
    }
  }, [refreshTick])

  const { rows, mismatchNote } = useMemo(() => {
    void refreshTick
    const nav = typeof navigator !== 'undefined'
      ? (navigator as Navigator & {
          userAgentData?: NavigatorUADataLike
          hardwareConcurrency?: number
          deviceMemory?: number
        })
      : null
    const scr = typeof screen !== 'undefined' ? screen : null
    const win = typeof window !== 'undefined' ? window : null

    const ua = nav?.userAgent ?? ''
    const parsedUa = parseUserAgent(ua, {
      brands: highEntropy?.fullVersionList ?? nav?.userAgentData?.brands,
      platform: nav?.userAgentData?.platform,
      mobile: nav?.userAgentData?.mobile,
    })
    const runtimeCheck = detectRuntimeEngineHints(ua)

    const clientHintsSummary = (highEntropy?.fullVersionList ?? nav?.userAgentData?.brands)
      ?.filter((b) => !/Not[_\sA-Za-z/;:-]*Brand/i.test(b.brand))
      .map((b) => `${b.brand} ${b.version}`)
      .join(', ')

    const infoRows = [
      { label: 'Detected Browser', value: runtimeCheck.likelyRealBrowser },
      { label: 'Rendering Engine', value: parsedUa.engine },
      { label: 'Detected OS / Device', value: `${parsedUa.os} (${parsedUa.deviceType})` },
      {
        label: 'UA Client Hints (userAgentData)',
        value: clientHintsSummary || 'Not supported in this browser (Firefox/Safari rely on UA string)',
      },
      { label: 'Raw User Agent', value: ua || 'Unavailable' },
      {
        label: 'Platform & Architecture',
        value:
          [
            nav?.userAgentData?.platform || nav?.platform || 'Unavailable',
            highEntropy?.architecture ? `${highEntropy.architecture}${highEntropy.bitness ? ` (${highEntropy.bitness}-bit)` : ''}` : null,
          ]
            .filter(Boolean)
            .join(' • '),
      },
      { label: 'Languages', value: nav?.languages?.join(', ') || nav?.language || 'Unavailable' },
      { label: 'CPU Logical Cores', value: String(nav?.hardwareConcurrency ?? 'Hidden') },
      { label: 'Device Memory (GB)', value: String(nav?.deviceMemory ?? 'Hidden/Unsupported') },
      { label: 'Screen Resolution', value: scr ? `${scr.width} × ${scr.height} (${scr.colorDepth}-bit)` : 'Unavailable' },
      { label: 'Viewport Size', value: win ? `${win.innerWidth} × ${win.innerHeight} @ ${win.devicePixelRatio}x DPR` : 'Unavailable' },
      { label: 'Timezone', value: Intl.DateTimeFormat().resolvedOptions().timeZone },
      { label: 'Web Crypto Subtle', value: typeof crypto !== 'undefined' && Boolean(crypto.subtle) ? '✅ Available' : '❌ Unavailable' },
      { label: 'WebAuthn Passkeys', value: win && 'PublicKeyCredential' in win ? '✅ Available' : '❌ Unavailable' },
      { label: 'MediaDevices API', value: nav && 'mediaDevices' in nav ? '✅ Available' : '❌ Unavailable' },
      { label: 'Cookies Enabled', value: nav?.cookieEnabled ? 'Yes' : 'No' },
    ]
    return { rows: infoRows, mismatchNote: runtimeCheck.mismatchNote }
  }, [refreshTick, highEntropy])

  const jsonExport = useMemo(
    () => JSON.stringify(Object.fromEntries(rows.map((r) => [r.label, r.value])), null, 2),
    [rows],
  )

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>💻</span>
          <span>Device &amp; Browser Security Info</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Inspect detected browser vs User-Agent Client Hints, viewport, hardware specs, WebCrypto/WebAuthn support, and browser fingerprinting exposure locally.
        </p>
      </header>

      {mismatchNote && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 space-y-1">
          <div className="font-bold">⚠️ User-Agent Mismatch / Extension Spoofing Detected</div>
          <p>{mismatchNote}</p>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => setRefreshTick((t) => t + 1)}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:border-emerald-500"
        >
          ↺ Refresh
        </button>
        <CopyButton text={jsonExport} label="Copy Device Report JSON" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => (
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
