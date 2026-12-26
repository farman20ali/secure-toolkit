import { describe, expect, it } from 'vitest'
import { decodeSafeLinkUrl, normalizeAndAuditEmail, parseUserAgent } from './link-ua-decoder.logic'

describe('link-ua-decoder.logic', () => {
  it('decodes Outlook SafeLinks and strips tracking query params', () => {
    const res = decodeSafeLinkUrl(
      'https://nam10.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2Fdocs%3Fid%3D1%26utm_source%3Dnewsletter%26fbclid%3Dabc&data=123',
    )
    expect(res.provider).toBe('Microsoft Defender SafeLinks')
    expect(res.cleanedUrl).toBe('https://example.com/docs?id=1')
    expect(res.removedTrackingParams).toEqual(['utm_source', 'fbclid'])
  })

  it('normalizes Gmail aliases and flags non-ASCII homoglyphs', () => {
    const gmail = normalizeAndAuditEmail('Alice.Smith+work@googlemail.com')
    expect(gmail.normalized).toBe('alicesmith@gmail.com')
    const spoof = normalizeAndAuditEmail('аdmin@example.com')
    expect(spoof.warnings.length).toBeGreaterThan(0)
  })

  it('parses User-Agent strings and detects Client Hints spoof mismatch', () => {
    const ua = parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36')
    expect(ua.browser).toContain('Chrome')
    expect(ua.engine).toContain('Blink')
    expect(ua.os).toContain('Windows')
    expect(ua.isBot).toBe(false)

    const mismatch = parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:132.0) Gecko/20100101 Firefox/132.0', {
      brands: [{ brand: 'Google Chrome', version: '131' }],
      platform: 'Windows',
    })
    expect(mismatch.clientHintBrowser).toBe('Google Chrome 131')
    expect(mismatch.spoofWarning).toContain('Google Chrome 131')
  })
})
