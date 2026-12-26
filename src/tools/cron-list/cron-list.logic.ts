export interface CronDescription {
  valid: boolean
  humanReadable: string
  nextRuns: string[]
  error?: string
}

const CRON_MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
}

const MONTH_NAMES: Record<string, number> = {
  JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6,
  JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12,
}

const DOW_NAMES: Record<string, number> = {
  SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6,
}

function parseAtom(token: string, min: number, max: number, nameMap?: Record<string, number>): number {
  const upper = token.trim().toUpperCase()
  if (nameMap && upper in nameMap) {
    return nameMap[upper]!
  }
  if (!/^\d+$/.test(upper)) {
    throw new Error(`Invalid cron token "${token}"`)
  }
  const val = parseInt(upper, 10)
  if (val < min || val > max) {
    throw new Error(`Out of bounds "${token}" (allowed ${min}–${max})`)
  }
  return val
}

function expandField(
  field: string,
  min: number,
  max: number,
  nameMap?: Record<string, number>,
  mapSevenToZero = false,
): number[] {
  const values = new Set<number>()
  for (const part of field.split(',')) {
    const [rangePart, stepPart] = part.split('/')
    const step = stepPart ? parseInt(stepPart, 10) : 1
    if (!Number.isInteger(step) || step <= 0) throw new Error(`Invalid step "${part}"`)

    let start = min
    let end = max
    if (rangePart !== '*') {
      if (rangePart!.includes('-')) {
        const segs = rangePart!.split('-')
        if (segs.length !== 2) throw new Error(`Invalid range "${part}"`)
        start = parseAtom(segs[0]!, min, max, nameMap)
        end = parseAtom(segs[1]!, min, max, nameMap)
        if (start > end) throw new Error(`Invalid range "${part}"`)
      } else {
        const val = parseAtom(rangePart!, min, max, nameMap)
        start = val
        end = stepPart ? max : val
      }
    }

    for (let v = start; v <= end; v += step) {
      values.add(mapSevenToZero && v === 7 ? 0 : v)
    }
  }
  return Array.from(values).sort((a, b) => a - b)
}

export function analyzeCronExpression(expr: string, count = 8, fromDate = new Date()): CronDescription {
  const trimmed = expr.trim()
  const expandedExpr = CRON_MACROS[trimmed.toLowerCase()] ?? trimmed
  const parts = expandedExpr.split(/\s+/)
  if (parts.length !== 5) {
    return {
      valid: false,
      humanReadable: '',
      nextRuns: [],
      error: 'Standard cron requires 5 fields (minute hour day-of-month month day-of-week) or a macro like @daily.',
    }
  }

  try {
    const [minF, hourF, domF, monF, dowF] = parts as [string, string, string, string, string]
    const mins = new Set(expandField(minF, 0, 59))
    const hours = new Set(expandField(hourF, 0, 23))
    const doms = new Set(expandField(domF, 1, 31))
    const months = new Set(expandField(monF, 1, 12, MONTH_NAMES))
    // Accept 0-7 for day-of-week where both 0 and 7 represent Sunday
    const dows = new Set(expandField(dowF, 0, 7, DOW_NAMES, true))

    const domRestricted = domF !== '*'
    const dowRestricted = dowF !== '*'

    const humanParts = [
      minF === '*' ? 'every minute' : `at minute ${minF}`,
      hourF === '*' ? 'every hour' : `hour ${hourF}`,
      domF === '*' ? 'every day of month' : `on day ${domF}`,
      monF === '*' ? 'every month' : `in month ${monF}`,
      dowF === '*' ? 'every weekday' : `on weekday ${dowF}`,
    ]
    const domDowNote = domRestricted && dowRestricted ? ' (matching day-of-month OR weekday per Vixie cron)' : ''

    const nextRuns: string[] = []
    const cursor = new Date(fromDate.getTime())
    cursor.setUTCSeconds(0, 0)
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1)

    // Bounded scan up to 4 years of minutes (accounts for leap-year Feb 29 schedules)
    const maxMinutes = 60 * 24 * 366 * 4
    for (let i = 0; i < maxMinutes && nextRuns.length < count; i++) {
      if (
        mins.has(cursor.getUTCMinutes()) &&
        hours.has(cursor.getUTCHours()) &&
        months.has(cursor.getUTCMonth() + 1)
      ) {
        const domMatch = doms.has(cursor.getUTCDate())
        const dowMatch = dows.has(cursor.getUTCDay())
        const dayMatches =
          domRestricted && dowRestricted ? domMatch || dowMatch : domMatch && dowMatch

        if (dayMatches) {
          nextRuns.push(cursor.toISOString().replace('T', ' ').slice(0, 16) + ' UTC')
        }
      }
      cursor.setUTCMinutes(cursor.getUTCMinutes() + 1)
    }

    return {
      valid: true,
      humanReadable: `Runs ${humanParts.join(', ')}${domDowNote}`,
      nextRuns,
    }
  } catch (e) {
    return { valid: false, humanReadable: '', nextRuns: [], error: e instanceof Error ? e.message : String(e) }
  }
}

export interface ListTransformOptions {
  trimItems: boolean
  removeEmpty: boolean
  deduplicate: boolean
  sort: 'none' | 'asc' | 'desc' | 'reverse'
  caseMode: 'keep' | 'lower' | 'upper'
  prefix: string
  suffix: string
  separator: string
}

export function transformList(raw: string, opts: ListTransformOptions): { output: string; count: number } {
  let items = raw.split(/\r?\n/)
  if (opts.trimItems) items = items.map((s) => s.trim())
  if (opts.removeEmpty) items = items.filter((s) => s.length > 0)
  if (opts.caseMode === 'lower') items = items.map((s) => s.toLowerCase())
  if (opts.caseMode === 'upper') items = items.map((s) => s.toUpperCase())
  if (opts.deduplicate) items = Array.from(new Set(items))

  if (opts.sort === 'asc') items.sort((a, b) => a.localeCompare(b))
  else if (opts.sort === 'desc') items.sort((a, b) => b.localeCompare(a))
  else if (opts.sort === 'reverse') items.reverse()

  const wrapped = items.map((item) => `${opts.prefix}${item}${opts.suffix}`)
  return { output: wrapped.join(opts.separator), count: items.length }
}
