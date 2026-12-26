export interface ParsedCurlCommand {
  method: string
  url: string
  headers: Record<string, string>
  body: string
  warnings: string[]
}

function tokenizeShellCommand(cmd: string): string[] {
  const normalized = cmd.replace(/\\\r?\n/g, ' ').trim()
  const tokens: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < normalized.length) {
        current += normalized[++i]!
      } else if (ch === quote) {
        quote = null
      } else {
        current += ch
      }
      continue
    }

    if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }
  if (current.length > 0) tokens.push(current)
  return tokens
}

export function parseCurlCommand(raw: string): ParsedCurlCommand {
  const tokens = tokenizeShellCommand(raw)
  if (tokens.length === 0) throw new Error('Enter a cURL command')
  const startIdx = tokens[0]?.toLowerCase() === 'curl' ? 1 : 0

  let method = ''
  let url = ''
  const headers: Record<string, string> = {}
  const bodyParts: string[] = []
  const warnings: string[] = []

  for (let i = startIdx; i < tokens.length; i++) {
    const tok = tokens[i]!
    if (tok === '-X' || tok === '--request') {
      method = (tokens[++i] ?? 'GET').toUpperCase()
    } else if (tok === '-H' || tok === '--header') {
      const hdr = tokens[++i] ?? ''
      const colonIdx = hdr.indexOf(':')
      if (colonIdx > 0) {
        headers[hdr.slice(0, colonIdx).trim()] = hdr.slice(colonIdx + 1).trim()
      }
    } else if (tok === '-d' || tok === '--data' || tok === '--data-raw' || tok === '--data-binary') {
      bodyParts.push(tokens[++i] ?? '')
    } else if (tok === '-u' || tok === '--user') {
      const creds = tokens[++i] ?? ''
      headers['Authorization'] = `Basic ${btoa(creds)}`
      warnings.push('Inline Basic Auth (-u) detected — encoded as Authorization header; never commit credentials.')
    } else if (tok === '-k' || tok === '--insecure') {
      warnings.push('TLS verification disabled (--insecure / -k) — vulnerable to MitM attacks.')
    } else if (!tok.startsWith('-') && /^https?:\/\//i.test(tok)) {
      url = tok
    } else if (!tok.startsWith('-') && !url && tok.includes('.')) {
      url = `https://${tok}`
    }
  }

  if (!url) throw new Error('Could not find a target URL in the cURL command.')
  if (url.startsWith('http://') && !/^http:\/\/(localhost|127\.0\.0\.1)\b/i.test(url)) {
    warnings.push('Cleartext http:// endpoint detected — traffic & headers can be intercepted.')
  }
  for (const [k, v] of Object.entries(headers)) {
    if (/authorization|api-key|x-api-key|token|secret/i.test(k) && v.length > 0) {
      warnings.push(`Sensitive credential header "${k}" present — redact before sharing snippets.`)
    }
  }

  const body = bodyParts.join('&')
  const resolvedMethod = method || (body ? 'POST' : 'GET')
  return { method: resolvedMethod, url, headers, body, warnings }
}

export function generateCodeFromCurl(
  parsed: ParsedCurlCommand,
  target: 'fetch' | 'python' | 'go',
): string {
  const hdrJson = JSON.stringify(parsed.headers, null, 2)
  if (target === 'fetch') {
    const opts: string[] = [`  method: '${parsed.method}',`]
    if (Object.keys(parsed.headers).length > 0) {
      opts.push(`  headers: ${hdrJson.replace(/\n/g, '\n  ')},`)
    }
    if (parsed.body) {
      opts.push(`  body: ${JSON.stringify(parsed.body)},`)
    }
    return `const response = await fetch(${JSON.stringify(parsed.url)}, {\n${opts.join('\n')}\n});\nconst data = await response.json();`
  }

  if (target === 'python') {
    const hdrEntries = Object.entries(parsed.headers)
      .map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
      .join('\n')
    const hdrBlock = hdrEntries ? `headers = {\n${hdrEntries}\n}\n` : 'headers = {}\n'
    const dataLine = parsed.body ? `data = ${JSON.stringify(parsed.body)}\n` : ''
    return `import requests\n\n${hdrBlock}${dataLine}res = requests.request(${JSON.stringify(parsed.method)}, ${JSON.stringify(parsed.url)}, headers=headers${parsed.body ? ', data=data' : ''}, timeout=15)\nprint(res.status_code, res.text)`
  }

  const bodyArg = parsed.body ? `strings.NewReader(${JSON.stringify(parsed.body)})` : 'nil'
  const headerLines = Object.entries(parsed.headers)
    .map(([k, v]) => `\treq.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`)
    .join('\n')
  return `req, err := http.NewRequest(${JSON.stringify(parsed.method)}, ${JSON.stringify(parsed.url)}, ${bodyArg})\nif err != nil {\n\tpanic(err)\n}\n${headerLines ? headerLines + '\n' : ''}resp, err := (&http.Client{Timeout: 15 * time.Second}).Do(req)`
}

async function hmacHex(alg: 'SHA-256' | 'SHA-512', secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: alg },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const x = a.trim().toLowerCase()
  const y = b.trim().toLowerCase()
  if (x.length !== y.length) return false
  let diff = 0
  for (let i = 0; i < x.length; i++) {
    diff |= x.charCodeAt(i) ^ y.charCodeAt(i)
  }
  return diff === 0
}

export type WebhookProvider = 'github' | 'stripe' | 'slack' | 'generic-sha256'

export async function signAndVerifyWebhook(opts: {
  provider: WebhookProvider
  secret: string
  payload: string
  timestamp?: string
  candidateHeader?: string
}): Promise<{
  headerName: string
  generatedHeader: string
  rawHex: string
  verified: boolean | null
  signedPayloadPreview: string
}> {
  const ts = (opts.timestamp ?? String(Math.floor(Date.now() / 1000))).trim()

  if (opts.provider === 'github') {
    const hex = await hmacHex('SHA-256', opts.secret, opts.payload)
    const generatedHeader = `sha256=${hex}`
    const candidate = opts.candidateHeader?.trim()
    const verified = candidate
      ? timingSafeHexEqual(candidate.replace(/^sha256=/i, ''), hex)
      : null
    return {
      headerName: 'X-Hub-Signature-256',
      generatedHeader,
      rawHex: hex,
      verified,
      signedPayloadPreview: '<raw HTTP body>',
    }
  }

  if (opts.provider === 'stripe') {
    const signedPayload = `${ts}.${opts.payload}`
    const hex = await hmacHex('SHA-256', opts.secret, signedPayload)
    const generatedHeader = `t=${ts},v1=${hex}`
    const candidate = opts.candidateHeader?.trim()
    let verified: boolean | null = null
    if (candidate) {
      const v1Match = candidate.match(/(?:^|,)v1=([a-f0-9]+)/i)?.[1] ?? candidate
      verified = timingSafeHexEqual(v1Match, hex)
    }
    return {
      headerName: 'Stripe-Signature',
      generatedHeader,
      rawHex: hex,
      verified,
      signedPayloadPreview: `${ts}.<raw HTTP body>`,
    }
  }

  if (opts.provider === 'slack') {
    const base = `v0:${ts}:${opts.payload}`
    const hex = await hmacHex('SHA-256', opts.secret, base)
    const generatedHeader = `v0=${hex}`
    const candidate = opts.candidateHeader?.trim()
    const verified = candidate ? timingSafeHexEqual(candidate.replace(/^v0=/i, ''), hex) : null
    return {
      headerName: 'X-Slack-Signature',
      generatedHeader,
      rawHex: hex,
      verified,
      signedPayloadPreview: `v0:${ts}:<raw HTTP body>`,
    }
  }

  const hex = await hmacHex('SHA-256', opts.secret, opts.payload)
  const candidate = opts.candidateHeader?.trim()
  return {
    headerName: 'X-Signature-256',
    generatedHeader: hex,
    rawHex: hex,
    verified: candidate ? timingSafeHexEqual(candidate, hex) : null,
    signedPayloadPreview: '<raw HTTP body>',
  }
}

export interface HeaderAuditFinding {
  header: string
  status: 'pass' | 'warn' | 'missing'
  value?: string
  recommendation: string
}

export function auditHttpSecurityHeaders(rawHeaders: string): {
  score: number
  findings: HeaderAuditFinding[]
} {
  const map = new Map<string, string>()
  for (const line of rawHeaders.split(/\r?\n/)) {
    const idx = line.indexOf(':')
    if (idx > 0) {
      map.set(line.slice(0, idx).trim().toLowerCase(), line.slice(idx + 1).trim())
    }
  }

  const findings: HeaderAuditFinding[] = []
  let points = 0

  const hsts = map.get('strict-transport-security')
  if (!hsts) {
    findings.push({ header: 'Strict-Transport-Security', status: 'missing', recommendation: 'Add `max-age=31536000; includeSubDomains` to enforce HTTPS.' })
  } else if (!/max-age=\d{6,}/i.test(hsts)) {
    findings.push({ header: 'Strict-Transport-Security', status: 'warn', value: hsts, recommendation: 'Increase HSTS max-age to at least 15768000s (6 months) or 31536000s (1 year).' })
    points += 10
  } else {
    findings.push({ header: 'Strict-Transport-Security', status: 'pass', value: hsts, recommendation: 'Strong HTTPS HSTS policy configured.' })
    points += 20
  }

  const csp = map.get('content-security-policy')
  if (!csp) {
    findings.push({ header: 'Content-Security-Policy', status: 'missing', recommendation: "Define strict CSP (e.g. default-src 'self'; object-src 'none'; frame-ancestors 'none')." })
  } else if (csp.includes("'unsafe-inline'") || csp.includes("'unsafe-eval'") || /\s\*/.test(csp)) {
    findings.push({ header: 'Content-Security-Policy', status: 'warn', value: csp, recommendation: "CSP contains 'unsafe-inline', 'unsafe-eval', or wildcard '*' — consider nonces/hashes." })
    points += 15
  } else {
    findings.push({ header: 'Content-Security-Policy', status: 'pass', value: csp, recommendation: 'Strict CSP active without unsafe script directives.' })
    points += 25
  }

  const xcto = map.get('x-content-type-options')
  if (xcto?.toLowerCase() === 'nosniff') {
    findings.push({ header: 'X-Content-Type-Options', status: 'pass', value: xcto, recommendation: 'MIME-sniffing blocked cleanly.' })
    points += 15
  } else {
    findings.push({ header: 'X-Content-Type-Options', status: 'missing', value: xcto, recommendation: 'Set `X-Content-Type-Options: nosniff`.' })
  }

  const xfo = map.get('x-frame-options')
  if (xfo || csp?.toLowerCase().includes('frame-ancestors')) {
    findings.push({ header: 'Clickjacking Protection (X-Frame-Options / frame-ancestors)', status: 'pass', value: xfo ?? 'CSP frame-ancestors', recommendation: 'Protected against iframe clickjacking.' })
    points += 15
  } else {
    findings.push({ header: 'X-Frame-Options', status: 'missing', recommendation: "Add `X-Frame-Options: DENY` or CSP `frame-ancestors 'none'`." })
  }

  const ref = map.get('referrer-policy')
  if (ref && !ref.toLowerCase().includes('unsafe-url')) {
    findings.push({ header: 'Referrer-Policy', status: 'pass', value: ref, recommendation: 'Referrer leakage constrained.' })
    points += 15
  } else {
    findings.push({ header: 'Referrer-Policy', status: 'missing', value: ref, recommendation: 'Set `Referrer-Policy: strict-origin-when-cross-origin` or `no-referrer`.' })
  }

  const perm = map.get('permissions-policy')
  if (perm) {
    findings.push({ header: 'Permissions-Policy', status: 'pass', value: perm, recommendation: 'Browser sensor/API permissions scoped.' })
    points += 10
  } else {
    findings.push({ header: 'Permissions-Policy', status: 'missing', recommendation: 'Restrict unused browser features (e.g. `geolocation=(), camera=(), microphone=()`).' })
  }

  return { score: Math.min(100, points), findings }
}
