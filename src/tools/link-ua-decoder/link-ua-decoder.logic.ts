export interface DecodedSafeLink {
  provider: string
  originalUrl: string
  cleanedUrl: string
  removedTrackingParams: string[]
}

const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
  'fbclid', 'gclid', 'msclkid', 'mc_cid', 'mc_eid', 'yclid', '_hsenc', '_hsmi',
])

export function decodeSafeLinkUrl(rawInput: string): DecodedSafeLink {
  const trimmed = rawInput.trim()
  if (!trimmed) throw new Error('URL is empty')
  const parsed = new URL(trimmed)
  let provider = 'Direct URL'
  let targetUrl = trimmed

  if (parsed.hostname.endsWith('safelinks.protection.outlook.com')) {
    provider = 'Microsoft Defender SafeLinks'
    const inner = parsed.searchParams.get('url')
    if (inner) targetUrl = decodeURIComponent(inner)
  } else if (parsed.hostname.includes('urldefense.proofpoint.com') || parsed.hostname.includes('urldefense.com')) {
    provider = 'Proofpoint URLDefense'
    const uParam = parsed.searchParams.get('u')
    if (uParam) {
      targetUrl = decodeURIComponent(uParam.replace(/-/g, '%').replace(/_/g, '/'))
    } else {
      const v3Match = trimmed.match(/__([^_]+)__/)
      if (v3Match?.[1]) targetUrl = v3Match[1]
    }
  } else if ((parsed.hostname.includes('google.') && parsed.pathname === '/url') || parsed.hostname === 'l.facebook.com') {
    provider = parsed.hostname === 'l.facebook.com' ? 'Facebook Link Shim' : 'Google Redirect'
    const inner = parsed.searchParams.get('q') ?? parsed.searchParams.get('url') ?? parsed.searchParams.get('u')
    if (inner) targetUrl = inner
  }

  const cleaned = new URL(targetUrl)
  const removedTrackingParams: string[] = []
  for (const key of Array.from(cleaned.searchParams.keys())) {
    if (TRACKING_PARAMS.has(key.toLowerCase())) {
      removedTrackingParams.push(key)
      cleaned.searchParams.delete(key)
    }
  }

  return {
    provider,
    originalUrl: targetUrl,
    cleanedUrl: cleaned.toString(),
    removedTrackingParams,
  }
}

export interface NormalizedEmailResult {
  original: string
  normalized: string
  localPart: string
  domain: string
  warnings: string[]
}

export function normalizeAndAuditEmail(email: string): NormalizedEmailResult {
  const trimmed = email.trim()
  const atIdx = trimmed.lastIndexOf('@')
  if (atIdx <= 0 || atIdx === trimmed.length - 1) {
    throw new Error('Invalid email address')
  }
  const rawLocal = trimmed.slice(0, atIdx)
  const rawDomain = trimmed.slice(atIdx + 1)
  const domain = rawDomain.toLowerCase()
  const warnings: string[] = []

  // Check for non-ASCII homoglyphs
  if (/[^\x20-\x7E]/.test(trimmed)) {
    warnings.push('Contains non-ASCII Unicode characters (potential homoglyph spoofing risk).')
  }
  if (domain.includes('xn--')) {
    warnings.push('Punycode IDN domain detected — inspect target domain carefully.')
  }

  let local = rawLocal.toLowerCase()
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    const plusIdx = local.indexOf('+')
    if (plusIdx !== -1) local = local.slice(0, plusIdx)
    local = local.replace(/\./g, '')
  } else {
    const plusIdx = local.indexOf('+')
    if (plusIdx !== -1) local = local.slice(0, plusIdx)
  }

  return {
    original: trimmed,
    normalized: `${local}@${domain === 'googlemail.com' ? 'gmail.com' : domain}`,
    localPart: rawLocal,
    domain,
    warnings,
  }
}

export interface UserAgentClientHintBrand {
  brand: string
  version: string
}

export interface UserAgentClientHintsInput {
  brands?: UserAgentClientHintBrand[]
  platform?: string
  mobile?: boolean
  isBrave?: boolean
}

export interface ParsedUserAgent {
  browser: string
  os: string
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'Bot / CLI'
  engine: string
  isBot: boolean
  clientHintBrowser?: string
  spoofWarning?: string
}

function resolveClientHintBrowser(hints?: UserAgentClientHintsInput): string | undefined {
  if (!hints?.brands?.length) return undefined
  if (hints.isBrave) {
    const cr = hints.brands.find((b) => /Chromium/i.test(b.brand))
    return cr ? `Brave (Chromium ${cr.version})` : 'Brave'
  }
  const preferred = hints.brands.find(
    (b) => !/Not[_\sA-Za-z/;:-]*Brand/i.test(b.brand) && !/^Chromium$/i.test(b.brand),
  )
  const target = preferred ?? hints.brands.find((b) => !/Not[_\sA-Za-z/;:-]*Brand/i.test(b.brand))
  return target ? `${target.brand} ${target.version}`.trim() : undefined
}

export function parseUserAgent(ua: string, clientHints?: UserAgentClientHintsInput): ParsedUserAgent {
  const s = ua.trim()
  const isBot = /bot|crawl|spider|curl|wget|python-requests|postman|headless/i.test(s)

  let browser = 'Unknown'
  const edg = s.match(/\b(?:Edg|EdgA|EdgiOS)\/([\d.]+)/)
  const opr = s.match(/\b(?:OPR|OPiOS)\/([\d.]+)/)
  const samsung = s.match(/\bSamsungBrowser\/([\d.]+)/)
  const vivaldi = s.match(/\bVivaldi\/([\d.]+)/)
  const firefox = s.match(/\b(?:Firefox|FxiOS)\/([\d.]+)/)
  const chrome = s.match(/\b(?:Chrome|CriOS|Chromium)\/([\d.]+)/)
  const safari = s.match(/\bVersion\/([\d.]+).*Safari\//)
  const curl = s.match(/curl\/([\d.]+)/i)

  if (edg) browser = `Microsoft Edge ${edg[1]}`
  else if (opr) browser = `Opera ${opr[1]}`
  else if (samsung) browser = `Samsung Internet ${samsung[1]}`
  else if (vivaldi) browser = `Vivaldi ${vivaldi[1]}`
  else if (clientHints?.isBrave && chrome) browser = `Brave (Chrome ${chrome[1]})`
  else if (firefox) browser = `Firefox ${firefox[1]}`
  else if (chrome) browser = `Chrome ${chrome[1]}`
  else if (safari) browser = `Safari ${safari[1]}`
  else if (curl) browser = `cURL ${curl[1]}`
  else if (isBot) browser = 'Automated Client / Bot'

  const clientHintBrowser = resolveClientHintBrowser(clientHints)
  let spoofWarning: string | undefined
  if (clientHintBrowser && browser !== 'Unknown') {
    const chLower = clientHintBrowser.toLowerCase()
    const uaLower = browser.toLowerCase()
    if (
      (/chrome|chromium|edge|opera|brave/.test(chLower) && uaLower.includes('firefox')) ||
      (chLower.includes('firefox') && /chrome|edge|opera/.test(uaLower))
    ) {
      spoofWarning = `User-Agent string reports "${browser}", but Chromium Client Hints (navigator.userAgentData) identifies "${clientHintBrowser}". Likely modified by a browser extension or DevTools UA override.`
    }
  }

  let os = 'Unknown'
  if (clientHints?.platform) {
    os = clientHints.platform
  }
  if (/Windows NT 10\.0/i.test(s)) os = 'Windows 10/11'
  else if (/Windows NT 6\.3/i.test(s)) os = 'Windows 8.1'
  else if (/Windows NT 6\.1/i.test(s)) os = 'Windows 7'
  else if (/Mac OS X ([\d_]+)/i.test(s)) os = `macOS ${s.match(/Mac OS X ([\d_]+)/i)![1]!.replace(/_/g, '.')}`
  else if (/Android ([\d.]+)/i.test(s)) os = `Android ${s.match(/Android ([\d.]+)/i)![1]}`
  else if (/iPhone OS ([\d_]+)/i.test(s)) os = `iOS ${s.match(/iPhone OS ([\d_]+)/i)![1]!.replace(/_/g, '.')}`
  else if (/CrOS/i.test(s)) os = 'ChromeOS'
  else if (/Linux/i.test(s) && os === 'Unknown') os = 'Linux'

  let engine = 'Unknown'
  if (/\b(?:Chrome|Chromium|Edg|EdgA|OPR|Vivaldi|SamsungBrowser)\//i.test(s) || clientHintBrowser) {
    engine = 'Blink (Chromium)'
  } else if (/\bGecko\/\d+/i.test(s) || firefox) {
    engine = 'Gecko (Firefox)'
  } else if (/AppleWebKit/i.test(s)) {
    engine = 'WebKit'
  }

  const deviceType: ParsedUserAgent['deviceType'] = isBot
    ? 'Bot / CLI'
    : clientHints?.mobile
      ? 'Mobile'
      : /iPad|Tablet/i.test(s)
        ? 'Tablet'
        : /Mobile|iPhone|Android/i.test(s)
          ? 'Mobile'
          : 'Desktop'

  return { browser, os, deviceType, engine, isBot, clientHintBrowser, spoofWarning }
}
