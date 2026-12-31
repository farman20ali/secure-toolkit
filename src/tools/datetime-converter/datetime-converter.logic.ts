export interface DateConversionResult {
  valid: boolean
  date?: Date
  unixSeconds?: number
  unixMillis?: number
  isoUtc?: string
  isoLocal?: string
  rfc2822?: string
  sqlDatetime?: string
  fileTimestamp?: string
  localReadable?: string
  excelSerial?: number
  julianDay?: number
  dayOfYear?: number
  isoWeek?: number
  clockEmoji?: string
  unicodeCalendars?: { label: string; value: string }[]
  relative?: string
  error?: string
}

const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)

const CLOCK_FACES = ['🕛', '🕧', '🕐', '🕜', '🕑', '🕝', '🕒', '🕞', '🕓', '🕟', '🕔', '🕠', '🕕', '🕡', '🕖', '🕢', '🕗', '🕣', '🕘', '🕤', '🕙', '🕥', '🕚', '🕦']

function getClockEmoji(date: Date): string {
  const h12 = date.getHours() % 12
  const half = date.getMinutes() >= 30 ? 1 : 0
  return CLOCK_FACES[h12 * 2 + half] ?? '🕒'
}

function getIsoWeekAndDay(date: Date): { week: number; dayOfYear: number } {
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1)
  const dayOfYear = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - startOfYear) / 86400000) + 1

  const tmp = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const dayNum = tmp.getUTCDay() || 7
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return { week, dayOfYear }
}

function buildCalendarViews(date: Date): { label: string; value: string }[] {
  const calendars: { label: string; locale: string }[] = [
    { label: 'Gregorian (Full)', locale: 'en-US-u-ca-gregory' },
    { label: 'Islamic / Hijri', locale: 'en-US-u-ca-islamic-umalqura' },
    { label: 'Persian / Solar Hijri', locale: 'en-US-u-ca-persian' },
    { label: 'Japanese Imperial', locale: 'en-US-u-ca-japanese' },
    { label: 'Chinese Lunar', locale: 'en-US-u-ca-chinese' },
  ]
  return calendars.map((c) => {
    try {
      const formatted = new Intl.DateTimeFormat(c.locale, {
        dateStyle: 'full',
        timeStyle: 'short',
      }).format(date)
      return { label: c.label, value: formatted }
    } catch {
      return { label: c.label, value: date.toDateString() }
    }
  })
}

export function formatRelativeTime(targetMs: number, nowMs = Date.now()): string {
  const diffSec = Math.round((targetMs - nowMs) / 1000)
  const abs = Math.abs(diffSec)
  const suffix = diffSec >= 0 ? 'from now' : 'ago'
  if (abs < 60) return `${abs}s ${suffix}`
  if (abs < 3600) return `${Math.round(abs / 60)}m ${suffix}`
  if (abs < 86400) return `${Math.round(abs / 3600)}h ${suffix}`
  return `${Math.round(abs / 86400)}d ${suffix}`
}

export type DateOffsetUnit = 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'years'

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function formatDateWithPattern(date: Date, pattern: string, useUtc = false): string {
  if (Number.isNaN(date.getTime()) || !pattern) return ''

  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  const year = useUtc ? date.getUTCFullYear() : date.getFullYear()
  const monthIdx = useUtc ? date.getUTCMonth() : date.getMonth()
  const day = useUtc ? date.getUTCDate() : date.getDate()
  const dow = useUtc ? date.getUTCDay() : date.getDay()
  const hours24 = useUtc ? date.getUTCHours() : date.getHours()
  const hours12 = hours24 % 12 || 12
  const minutes = useUtc ? date.getUTCMinutes() : date.getMinutes()
  const seconds = useUtc ? date.getUTCSeconds() : date.getSeconds()
  const millis = useUtc ? date.getUTCMilliseconds() : date.getMilliseconds()
  const ampm = hours24 >= 12 ? 'PM' : 'AM'

  let tz = 'Z'
  if (!useUtc) {
    const offMin = -date.getTimezoneOffset()
    const sign = offMin >= 0 ? '+' : '-'
    const absOff = Math.abs(offMin)
    tz = `${sign}${pad(Math.floor(absOff / 60))}:${pad(absOff % 60)}`
  }

  const tokenMap: Record<string, string> = {
    yyyy: String(year).padStart(4, '0'),
    YYYY: String(year).padStart(4, '0'),
    yy: String(year).slice(-2),
    YY: String(year).slice(-2),
    MMMM: MONTHS_LONG[monthIdx]!,
    MMM: MONTHS_SHORT[monthIdx]!,
    MM: pad(monthIdx + 1),
    M: String(monthIdx + 1),
    dd: pad(day),
    DD: pad(day),
    d: String(day),
    D: String(day),
    EEEE: DAYS_LONG[dow]!,
    EEE: DAYS_SHORT[dow]!,
    HH: pad(hours24),
    H: String(hours24),
    hh: pad(hours12),
    h: String(hours12),
    mm: pad(minutes),
    m: String(minutes),
    ss: pad(seconds),
    s: String(seconds),
    SSS: pad(millis, 3),
    A: ampm,
    a: ampm.toLowerCase(),
    Z: tz,
    ZZ: tz.replace(':', ''),
  }

  return pattern.replace(
    /'([^']*)'|YYYY|yyyy|YY|yy|MMMM|MMM|MM|M|DD|dd|D|d|EEEE|EEE|HH|H|hh|h|mm|m|ss|s|SSS|ZZ|Z|A|a/g,
    (match, quoted: string | undefined) => {
      if (quoted !== undefined) return quoted
      return tokenMap[match] ?? match
    },
  )
}

export function addDateOffset(baseDate: Date, amount: number, unit: DateOffsetUnit): Date {
  const next = new Date(baseDate.getTime())
  switch (unit) {
    case 'minutes':
      next.setMinutes(next.getMinutes() + amount)
      break
    case 'hours':
      next.setHours(next.getHours() + amount)
      break
    case 'days':
      next.setDate(next.getDate() + amount)
      break
    case 'weeks':
      next.setDate(next.getDate() + amount * 7)
      break
    case 'months':
      next.setMonth(next.getMonth() + amount)
      break
    case 'years':
      next.setFullYear(next.getFullYear() + amount)
      break
  }
  return next
}

export interface DateDifferenceResult {
  direction: 'after' | 'before' | 'same'
  years: number
  days: number
  hours: number
  minutes: number
  seconds: number
  summary: string
  totalYears: string
  totalDays: string
  totalHours: string
  totalMinutes: string
  totalSeconds: number
}

export function calculateDateDifference(baseDate: Date, targetDate: Date): DateDifferenceResult {
  const diffMs = targetDate.getTime() - baseDate.getTime()
  const direction: DateDifferenceResult['direction'] =
    diffMs === 0 ? 'same' : diffMs > 0 ? 'after' : 'before'

  const start = diffMs >= 0 ? baseDate : targetDate
  const end = diffMs >= 0 ? targetDate : baseDate

  let years = end.getFullYear() - start.getFullYear()
  const candidate = new Date(start.getTime())
  candidate.setFullYear(start.getFullYear() + years)
  if (candidate.getTime() > end.getTime()) {
    years = Math.max(0, years - 1)
    candidate.setTime(start.getTime())
    candidate.setFullYear(start.getFullYear() + years)
  }

  const remSec = Math.floor(Math.max(0, end.getTime() - candidate.getTime()) / 1000)
  const days = Math.floor(remSec / 86400)
  const hours = Math.floor((remSec % 86400) / 3600)
  const minutes = Math.floor((remSec % 3600) / 60)
  const seconds = remSec % 60

  const absMs = Math.abs(diffMs)
  const totalSeconds = Math.floor(absMs / 1000)
  const totalMinutes = (absMs / 60000).toFixed(2)
  const totalHours = (absMs / 3600000).toFixed(2)
  const totalDays = (absMs / 86400000).toFixed(4)
  const totalYears = (absMs / (365.2425 * 86400000)).toFixed(4)

  return {
    direction,
    years,
    days,
    hours,
    minutes,
    seconds,
    summary: `${years}y ${days}d ${hours}h ${minutes}m ${seconds}s`,
    totalYears,
    totalDays,
    totalHours,
    totalMinutes,
    totalSeconds,
  }
}

export function formatLocalDateTimeInput(date: Date): string {
  return formatDateWithPattern(date, 'yyyy-MM-dd HH:mm:ss', false)
}

export function parseFlexibleDate(
  input: string,
  formatHint: 'auto' | 'unix-s' | 'unix-ms' | 'excel' = 'auto',
  nowMs = Date.now(),
): DateConversionResult {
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
    if (Math.abs(num) < 1e11) {
      date = new Date(num * 1000)
    } else {
      date = new Date(num)
    }
  } else {
    // Parse explicit local yyyy-MM-dd HH:mm[:ss[.SSS]] (or with T without timezone) consistently across browsers
    const localMatch = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(trimmed)
    if (localMatch) {
      const year = Number(localMatch[1])
      const month = Number(localMatch[2])
      const day = Number(localMatch[3])
      const hour = Number(localMatch[4])
      const minute = Number(localMatch[5])
      const second = Number(localMatch[6] ?? '0')
      const msPart = Number((localMatch[7] ?? '0').padEnd(3, '0'))
      const candidate = new Date(year, month - 1, day, hour, minute, second, msPart)
      if (
        candidate.getFullYear() === year &&
        candidate.getMonth() === month - 1 &&
        candidate.getDate() === day &&
        candidate.getHours() === hour &&
        candidate.getMinutes() === minute &&
        candidate.getSeconds() === second
      ) {
        date = candidate
      }
    } else {
      const parsed = new Date(trimmed)
      if (!Number.isNaN(parsed.getTime())) date = parsed
    }
  }

  if (!date || Number.isNaN(date.getTime())) {
    return { valid: false, error: 'Unable to parse input as a valid date or timestamp' }
  }

  const ms = date.getTime()
  const pad = (n: number) => String(n).padStart(2, '0')
  const offsetMin = -date.getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const absOff = Math.abs(offsetMin)
  const tzOffset = `${sign}${pad(Math.floor(absOff / 60))}:${pad(absOff % 60)}`
  const isoLocal = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${tzOffset}`

  const isoUtc = date.toISOString()
  const sqlDatetime = isoUtc.replace('T', ' ').slice(0, 19)
  const fileTimestamp = `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}_${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  const julianDay = Number((ms / 86400000 + 2440587.5).toFixed(5))
  const { week, dayOfYear } = getIsoWeekAndDay(date)

  return {
    valid: true,
    date,
    unixSeconds: Math.floor(ms / 1000),
    unixMillis: ms,
    isoUtc,
    isoLocal,
    rfc2822: date.toUTCString(),
    sqlDatetime,
    fileTimestamp,
    localReadable: date.toLocaleString(),
    excelSerial: Number(((ms - EXCEL_EPOCH_MS) / (86400 * 1000)).toFixed(6)),
    julianDay,
    dayOfYear,
    isoWeek: week,
    clockEmoji: getClockEmoji(date),
    unicodeCalendars: buildCalendarViews(date),
    relative: formatRelativeTime(ms, nowMs),
  }
}
