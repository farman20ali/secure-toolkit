export interface DateConversionResult {
  valid: boolean
  date?: Date
  unixSeconds?: number
  unixMillis?: number
  isoUtc?: string
  rfc2822?: string
  localReadable?: string
  excelSerial?: number
  relative?: string
  error?: string
}

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)

export function formatRelativeTime(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000)
  const abs = Math.abs(diffSec)
  const suffix = diffSec >= 0 ? 'from now' : 'ago'
  if (abs < 60) return `${abs}s ${suffix}`
  if (abs < 3600) return `${Math.round(abs / 60)}m ${suffix}`
  if (abs < 86400) return `${Math.round(abs / 3600)}h ${suffix}`
  return `${Math.round(abs / 86400)}d ${suffix}`
}

export function parseFlexibleDate(input: string, formatHint: 'auto' | 'unix-s' | 'unix-ms' | 'excel' = 'auto', nowMs = Date.now()): DateConversionResult {
  const trimmed = input.trim()
  if (!trimmed) return { valid: false, error: 'Enter a timestamp or date string' }

  let date: Date | null = null
  const num = Number(trimmed)
  const isNumeric = /^-?\d+(?:\.\d+)?$/.test(trimmed) && Number.isFinite(num)

  if (formatHint === 'unix-s' && isNumeric) {
    date = new Date(num * 1000)
  } else if (formatHint === 'unix-ms' && isNumeric) {
    date = new Date(num)
  } else if (formatHint === 'excel' && isNumeric) {
    date = new Date(EXCEL_EPOCH_MS + num * 86400 * 1000)
  } else if (isNumeric) {
    // Auto-detect seconds vs milliseconds vs Excel serial
    if (Math.abs(num) < 1e6) {
      // Likely seconds close to 1970 or Excel serial? Treat >= 20000 and < 100000 with decimal or explicit? Standard: < 1e11 is seconds
      date = new Date(num * 1000)
    } else if (Math.abs(num) < 1e11) {
      date = new Date(num * 1000)
    } else {
      date = new Date(num)
    }
  } else {
    const parsed = new Date(trimmed)
    if (!Number.isNaN(parsed.getTime())) date = parsed
  }

  if (!date || Number.isNaN(date.getTime())) {
    return { valid: false, error: 'Unable to parse input as a valid date or timestamp' }
  }

  const ms = date.getTime()
  return {
    valid: true,
    date,
    unixSeconds: Math.floor(ms / 1000),
    unixMillis: ms,
    isoUtc: date.toISOString(),
    rfc2822: date.toUTCString(),
    localReadable: date.toLocaleString(),
    excelSerial: Number(((ms - EXCEL_EPOCH_MS) / (86400 * 1000)).toFixed(6)),
    relative: formatRelativeTime(ms, nowMs),
  }
}
