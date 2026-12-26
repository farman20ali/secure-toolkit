export interface PkceBundle {
  codeVerifier: string
  codeChallengeS256: string
  state: string
  nonce: string
  authorizationUrl: string
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomBase64Url(byteLen: number): string {
  const bytes = new Uint8Array(byteLen)
  crypto.getRandomValues(bytes)
  return toBase64Url(bytes)
}

export async function generateOAuthPkceBundle(opts: {
  authorizeEndpoint: string
  clientId: string
  redirectUri: string
  scope: string
  verifierBytes?: number
}): Promise<PkceBundle> {
  const bytes = Math.max(32, Math.min(96, opts.verifierBytes ?? 48))
  const codeVerifier = randomBase64Url(bytes)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier))
  const codeChallengeS256 = toBase64Url(new Uint8Array(digest))
  const state = randomBase64Url(24)
  const nonce = randomBase64Url(24)

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: opts.clientId.trim() || 'your-client-id',
    redirect_uri: opts.redirectUri.trim() || 'https://app.example.com/callback',
    scope: opts.scope.trim() || 'openid profile email',
    state,
    nonce,
    code_challenge: codeChallengeS256,
    code_challenge_method: 'S256',
  })
  const base = opts.authorizeEndpoint.trim() || 'https://auth.example.com/oauth/authorize'
  const sep = base.includes('?') ? '&' : '?'

  return {
    codeVerifier,
    codeChallengeS256,
    state,
    nonce,
    authorizationUrl: `${base}${sep}${params.toString()}`,
  }
}

export interface DecodedSamlSummary {
  xml: string
  rootElement: string
  issuer?: string
  destination?: string
  nameId?: string
  audience?: string
  notBefore?: string
  notOnOrAfter?: string
  attributes: { name: string; values: string[] }[]
  warnings: string[]
}

export async function decodeSamlPayload(rawInput: string): Promise<DecodedSamlSummary> {
  let trimmed = rawInput.trim()
  if (!trimmed) throw new Error('Enter a Base64 SAMLResponse/SAMLRequest or raw XML.')

  // Support pasting an SSO redirect URL containing ?SAMLRequest=... or ?SAMLResponse=...
  if (/^https?:\/\//i.test(trimmed)) {
    const url = new URL(trimmed)
    const param = url.searchParams.get('SAMLResponse') ?? url.searchParams.get('SAMLRequest')
    if (!param) throw new Error('URL does not contain a SAMLRequest or SAMLResponse query parameter.')
    trimmed = param
  } else if (trimmed.includes('%2B') || trimmed.includes('%2F') || trimmed.includes('%3D')) {
    try {
      trimmed = decodeURIComponent(trimmed)
    } catch {
      // ignore if already decoded
    }
  }

  let xmlText = trimmed
  if (!trimmed.startsWith('<')) {
    const bin = atob(trimmed.replace(/\s+/g, ''))
    const bytes = new Uint8Array(new ArrayBuffer(bin.length))
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)

    const direct = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
    if (direct.trim().startsWith('<')) {
      xmlText = direct
    } else if (typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('deflate-raw')
      const stream = new Blob([bytes]).stream().pipeThrough(ds)
      xmlText = await new Response(stream).text()
    } else {
      throw new Error('Deflate-encoded SAMLRequest requires Web DecompressionStream support.')
    }
  }

  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlText, 'application/xml')
  const parseErr = doc.querySelector('parsererror')
  if (parseErr) {
    throw new Error('Decoded SAML payload is not well-formed XML.')
  }

  const root = doc.documentElement
  const byLocal = (name: string) =>
    Array.from(doc.getElementsByTagName('*')).filter((el) => el.localName === name)

  const issuer = byLocal('Issuer')[0]?.textContent?.trim()
  const destination = root.getAttribute('Destination') ?? undefined
  const nameId = byLocal('NameID')[0]?.textContent?.trim()
  const audience = byLocal('Audience')[0]?.textContent?.trim()
  const cond = byLocal('Conditions')[0]
  const notBefore = cond?.getAttribute('NotBefore') ?? undefined
  const notOnOrAfter = cond?.getAttribute('NotOnOrAfter') ?? undefined

  const attributes = byLocal('Attribute').map((attr) => ({
    name: attr.getAttribute('Name') ?? 'Attribute',
    values: Array.from(attr.getElementsByTagName('*'))
      .filter((c) => c.localName === 'AttributeValue')
      .map((v) => v.textContent?.trim() ?? ''),
  }))

  const warnings: string[] = []
  const signatures = byLocal('Signature')
  if (signatures.length === 0) {
    warnings.push('No XML <Signature> element found — verify assertion integrity before trusting.')
  } else if (signatures.length > 1) {
    warnings.push(`Multiple XML <Signature> elements (${signatures.length}) — review for XML Signature Wrapping (XSW).`)
  }
  if (notOnOrAfter) {
    const exp = Date.parse(notOnOrAfter)
    if (Number.isFinite(exp) && exp < Date.now()) {
      warnings.push(`Assertion expired at ${notOnOrAfter} (NotOnOrAfter).`)
    }
  }
  if (destination && destination.startsWith('http://')) {
    warnings.push('Insecure http:// Destination ACS endpoint detected.')
  }

  return {
    xml: xmlText,
    rootElement: root.localName || root.tagName,
    issuer,
    destination,
    nameId,
    audience,
    notBefore,
    notOnOrAfter,
    attributes,
    warnings,
  }
}
