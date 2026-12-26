import { describe, expect, it } from 'vitest'
import { DNS_RECORD_TYPE_GUIDES, normalizeDohJsonResponse } from './network-diagnostics.logic'

describe('Network Diagnostics DoH Parser', () => {
  it('normalizes RFC 8484 JSON DNS responses from Cloudflare/Google/AdGuard', () => {
    const parsed = normalizeDohJsonResponse(
      'Cloudflare DoH (1.1.1.1)',
      'https://cloudflare-dns.com/dns-query',
      {
        Status: 0,
        Answer: [
          { name: 'example.com', type: 1, TTL: 300, data: '93.184.215.14' },
          { name: 'example.com', type: 28, TTL: 300, data: '2606:2800:21f:cb07:6820:80da:af6b:8b2c' },
        ],
      },
      18,
    )

    expect(parsed.statusText).toBe('NOERROR')
    expect(parsed.records).toHaveLength(2)
    expect(parsed.records[0]?.typeName).toBe('A')
    expect(parsed.records[1]?.typeName).toBe('AAAA')
    expect(DNS_RECORD_TYPE_GUIDES.length).toBeGreaterThanOrEqual(10)
  })
})
