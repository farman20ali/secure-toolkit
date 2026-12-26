export interface HarAuditFinding {
  entryIndex: number
  method: string
  url: string
  status: number
  timeMs: number
  issue: string
  severity: 'danger' | 'warning'
}

export interface HarSummary {
  totalRequests: number
  totalTransferBytes: number
  totalDurationMs: number
  hosts: string[]
  statusBuckets: Record<string, number>
  findings: HarAuditFinding[]
  slowestRequests: { method: string; url: string; status: number; timeMs: number }[]
}

interface RawHarHeader {
  name?: string
  value?: string
}

interface RawHarEntry {
  time?: number
  request?: { method?: string; url?: string; headers?: RawHarHeader[] }
  response?: { status?: number; content?: { size?: number }; bodySize?: number; headers?: RawHarHeader[] }
}

export function analyzeHarJson(rawJson: string): HarSummary {
  const parsed = JSON.parse(rawJson) as { log?: { entries?: RawHarEntry[] } }
  const entries = parsed?.log?.entries
  if (!Array.isArray(entries)) {
    throw new Error('Invalid HAR JSON: expected `log.entries` array.')
  }

  const hosts = new Set<string>()
  const statusBuckets: Record<string, number> = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0, other: 0 }
  const findings: HarAuditFinding[] = []
  let totalTransferBytes = 0
  let totalDurationMs = 0

  const requestRows = entries.map((e, idx) => {
    const method = e.request?.method ?? 'GET'
    const url = e.request?.url ?? ''
    const status = e.response?.status ?? 0
    const timeMs = Math.round(e.time ?? 0)
    const size = Math.max(0, e.response?.bodySize ?? e.response?.content?.size ?? 0)

    totalTransferBytes += size
    totalDurationMs += timeMs

    try {
      const u = new URL(url)
      hosts.add(u.hostname)
      if (u.protocol === 'http:' && u.hostname !== 'localhost' && u.hostname !== '127.0.0.1') {
        findings.push({
          entryIndex: idx,
          method,
          url,
          status,
          timeMs,
          issue: 'Plaintext http:// request in HAR capture',
          severity: 'warning',
        })
      }
      for (const [k] of u.searchParams.entries()) {
        if (/^(api_?key|token|access_token|secret|password|auth)$/i.test(k)) {
          findings.push({
            entryIndex: idx,
            method,
            url,
            status,
            timeMs,
            issue: `Sensitive query parameter "${k}" exposed in URL`,
            severity: 'danger',
          })
        }
      }
    } catch {
      // ignore malformed URL
    }

    for (const h of e.request?.headers ?? []) {
      const name = (h.name ?? '').toLowerCase()
      const val = h.value ?? ''
      if ((name === 'authorization' || name === 'cookie' || name === 'x-api-key') && val.length > 0) {
        findings.push({
          entryIndex: idx,
          method,
          url,
          status,
          timeMs,
          issue: `HAR contains sensitive request header "${h.name}" — sanitize before sharing file!`,
          severity: 'danger',
        })
      }
    }

    if (status >= 200 && status < 300) statusBuckets['2xx']!++
    else if (status >= 300 && status < 400) statusBuckets['3xx']!++
    else if (status >= 400 && status < 500) statusBuckets['4xx']!++
    else if (status >= 500 && status < 600) statusBuckets['5xx']!++
    else statusBuckets.other!++

    return { method, url, status, timeMs }
  })

  const slowestRequests = [...requestRows].sort((a, b) => b.timeMs - a.timeMs).slice(0, 8)
  return {
    totalRequests: entries.length,
    totalTransferBytes,
    totalDurationMs,
    hosts: Array.from(hosts),
    statusBuckets,
    findings,
    slowestRequests,
  }
}

export interface ExifTagEntry {
  tag: string
  value: string
  privacyRisk?: boolean
}

const EXIF_TAG_NAMES: Record<number, { name: string; privacyRisk?: boolean }> = {
  0x010f: { name: 'Camera Make' },
  0x0110: { name: 'Camera Model', privacyRisk: true },
  0x0112: { name: 'Orientation' },
  0x0131: { name: 'Software / Editor', privacyRisk: true },
  0x0132: { name: 'Modify DateTime', privacyRisk: true },
  0x013b: { name: 'Artist / Author', privacyRisk: true },
  0x8298: { name: 'Copyright' },
  0x8769: { name: 'ExifIFD Pointer' },
  0x8825: { name: 'GPSInfo IFD Pointer (Location Data!)', privacyRisk: true },
  0x9003: { name: 'DateTimeOriginal', privacyRisk: true },
}

function readAscii(view: DataView, offset: number, count: number): string {
  let out = ''
  for (let i = 0; i < count && offset + i < view.byteLength; i++) {
    const ch = view.getUint8(offset + i)
    if (ch === 0) break
    if (ch >= 32 && ch < 127) out += String.fromCharCode(ch)
  }
  return out.trim()
}

/**
 * Pure DataView JPEG APP1 (Exif) metadata parser requiring zero external dependencies.
 */
export function parseJpegExifTags(buffer: ArrayBuffer): ExifTagEntry[] {
  const view = new DataView(buffer)
  if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) {
    return []
  }

  let offset = 2
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset, false)
    if (marker === 0xffda || marker === 0xffd9) break
    const segLen = view.getUint16(offset + 2, false)
    if (segLen < 2 || offset + 2 + segLen > view.byteLength) break

    if (marker === 0xffe1 && segLen >= 16) {
      const exifMagic = readAscii(view, offset + 4, 6)
      if (exifMagic === 'Exif') {
        const tiffStart = offset + 10
        const endianMark = view.getUint16(tiffStart, false)
        const littleEndian = endianMark === 0x4949
        if (!littleEndian && endianMark !== 0x4d4d) return []
        const ifd0Offset = view.getUint32(tiffStart + 4, littleEndian)
        const ifd0Abs = tiffStart + ifd0Offset
        if (ifd0Abs + 2 > view.byteLength) return []

        const entryCount = view.getUint16(ifd0Abs, littleEndian)
        const tags: ExifTagEntry[] = []

        const readIfd = (absOffset: number, count: number) => {
          for (let i = 0; i < count; i++) {
            const entryOff = absOffset + 2 + i * 12
            if (entryOff + 12 > view.byteLength) break
            const tagId = view.getUint16(entryOff, littleEndian)
            const type = view.getUint16(entryOff + 2, littleEndian)
            const valCount = view.getUint32(entryOff + 4, littleEndian)
            const valOrPtrOffset = entryOff + 8
            const meta = EXIF_TAG_NAMES[tagId]

            if (tagId === 0x8769) {
              const subAbs = tiffStart + view.getUint32(valOrPtrOffset, littleEndian)
              if (subAbs + 2 <= view.byteLength) {
                const subCount = view.getUint16(subAbs, littleEndian)
                readIfd(subAbs, Math.min(subCount, 64))
              }
              continue
            }

            if (tagId === 0x8825) {
              tags.push({
                tag: 'GPS Location IFD',
                value: 'Embedded GPS coordinates present in file!',
                privacyRisk: true,
              })
              continue
            }

            if (!meta) continue
            let valueStr = ''
            if (type === 2) {
              const strStart = valCount <= 4 ? valOrPtrOffset : tiffStart + view.getUint32(valOrPtrOffset, littleEndian)
              valueStr = readAscii(view, strStart, valCount)
            } else if (type === 3 && valCount === 1) {
              valueStr = String(view.getUint16(valOrPtrOffset, littleEndian))
            } else if (type === 4 && valCount === 1) {
              valueStr = String(view.getUint32(valOrPtrOffset, littleEndian))
            }

            if (valueStr) {
              tags.push({ tag: meta.name, value: valueStr, privacyRisk: meta.privacyRisk })
            }
          }
        }

        readIfd(ifd0Abs, Math.min(entryCount, 64))
        return tags
      }
    }
    offset += 2 + segLen
  }
  return []
}
