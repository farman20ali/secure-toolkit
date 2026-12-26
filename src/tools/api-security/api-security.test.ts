import { describe, expect, it } from 'vitest'
import {
  auditHttpSecurityHeaders,
  generateCodeFromCurl,
  parseCurlCommand,
  signAndVerifyWebhook,
} from './api-security.logic'

describe('API, cURL, Webhook HMAC & CSP Studio', () => {
  it('parses cURL commands, detects insecure flags/headers, and generates code', () => {
    const parsed = parseCurlCommand(
      `curl -k -X POST http://api.example.com/v1/login -H "Authorization: Bearer secret" -d '{"ok":true}'`,
    )
    expect(parsed.method).toBe('POST')
    expect(parsed.url).toBe('http://api.example.com/v1/login')
    expect(parsed.warnings.length).toBeGreaterThanOrEqual(3)
    const js = generateCodeFromCurl(parsed, 'fetch')
    expect(js).toContain("method: 'POST'")
    expect(js).toContain('fetch("http://api.example.com/v1/login"')
  })

  it('signs and constant-time verifies GitHub and Stripe webhooks', async () => {
    const body = '{"event":"ping"}'
    const gh = await signAndVerifyWebhook({
      provider: 'github',
      secret: 'topsecret',
      payload: body,
    })
    expect(gh.generatedHeader.startsWith('sha256=')).toBe(true)

    const verified = await signAndVerifyWebhook({
      provider: 'github',
      secret: 'topsecret',
      payload: body,
      candidateHeader: gh.generatedHeader,
    })
    expect(verified.verified).toBe(true)

    const failed = await signAndVerifyWebhook({
      provider: 'github',
      secret: 'topsecret',
      payload: body,
      candidateHeader: 'sha256=0000',
    })
    expect(failed.verified).toBe(false)
  })

  it('scores HTTP response security headers', () => {
    const good = auditHttpSecurityHeaders(
      `Strict-Transport-Security: max-age=31536000\nContent-Security-Policy: default-src 'self'\nX-Content-Type-Options: nosniff\nX-Frame-Options: DENY\nReferrer-Policy: no-referrer\nPermissions-Policy: geolocation=()`,
    )
    expect(good.score).toBe(100)
    const empty = auditHttpSecurityHeaders('')
    expect(empty.score).toBe(0)
  })
})
