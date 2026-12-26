import { describe, expect, it } from 'vitest'
import { analyzeHarJson, parseJpegExifTags } from './har-exif.logic'

describe('HAR Auditor & Image EXIF Parser', () => {
  it('detects exposed Authorization headers and api_key params in HAR JSON', () => {
    const sample = JSON.stringify({
      log: {
        entries: [
          {
            time: 120,
            request: {
              method: 'POST',
              url: 'http://api.example.com/auth?api_key=abc',
              headers: [{ name: 'Authorization', value: 'Bearer xyz' }],
            },
            response: { status: 200, bodySize: 512 },
          },
        ],
      },
    })
    const res = analyzeHarJson(sample)
    expect(res.totalRequests).toBe(1)
    expect(res.findings.length).toBeGreaterThanOrEqual(3)
    expect(res.slowestRequests[0]?.timeMs).toBe(120)
  })

  it('safely handles non-JPEG buffers cleanly when checking EXIF', () => {
    const emptyBuf = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]).buffer
    expect(parseJpegExifTags(emptyBuf)).toEqual([])
  })
})
