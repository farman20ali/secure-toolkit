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

export interface ParsedUserAgent {
  browser: string
  os: string
  deviceType: 'Mobile' | 'Tablet' | 'Desktop' | 'Bot / CLI'
  engine: string
  isBot: boolean
}

export function parseUserAgent(ua: string): ParsedUserAgent {
  const s = ua.trim()
  const isBot = /bot|crawl|spider|curl|wget|python-requests|postman|headless/i.test(s)

  let browser = 'Unknown'
  const edg = s.match(/Edg\/([\d.]+)/)
  const opr = s.match(/OPR\/([\d.]+)/)
  const chrome = s.match(/Chrome\/([\d.]+)/)
  const firefox = s.match(/Firefox\/([\d.]+)/)
  const safari = s.match(/Version\/([\d.]+).*Safari/)
  const curl = s.match(/curl\/([\d.]+)/i)
  if (edg) browser = `Microsoft Edge ${edg[1]}`
  else if (opr) browser = `Opera ${opr[1]}`
  else if (chrome) browser = `Chrome ${chrome[1]}`
  else if (firefox) browser = `Firefox ${firefox[1]}`
  else if (safari) browser = `Safari ${safari[1]}`
  else if (curl) browser = `cURL ${curl[1]}`
  else if (isBot) browser = 'Automated Client / Bot'

  let os = 'Unknown'
  if (/Windows NT 10\.0/i.test(s)) os = 'Windows 10/11'
  else if (/Mac OS X ([\d_]+)/i.test(s)) os = `macOS ${s.match(/Mac OS X ([\d_]+)/i)![1]!.replace(/_/g, '.')}`
  else if (/Android ([\d.]+)/i.test(s)) os = `Android ${s.match(/Android ([\d.]+)/i)![1]}`
  else if (/iPhone OS ([\d_]+)/i.test(s)) os = `iOS ${s.match(/iPhone OS ([\d_]+)/i)![1]!.replace(/_/g, '.')}`
  else if (/Linux/i.test(s)) os = 'Linux'

  let engine = 'Unknown'
  if (/AppleWebKit/i.test(s)) engine = 'WebKit / Blink'
  else if (/Gecko\//i.test(s)) engine = 'Gecko'

  const deviceType: ParsedUserAgent['deviceType'] = isBot
    ? 'Bot / CLI'
    : /iPad|Tablet/i.test(s)
      ? 'Tablet'
      : /Mobile|iPhone|Android/i.test(s)
        ? 'Mobile'
        : 'Desktop'

  return { browser, os, deviceType, engine, isBot }
}
