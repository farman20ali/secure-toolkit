export interface CronDescription {
  valid: boolean
  humanReadable: string
  nextRuns: string[]
  error?: string
}

function expandField(field: string, min: number, max: number): number[] {
  const values = new Set<number>()
  for (const part of field.split(',')) {
    const [rangePart, stepPart] = part.split('/')
    const step = stepPart ? parseInt(stepPart, 10) : 1
    if (!Number.isInteger(step) || step <= 0) throw new Error(`Invalid step "${part}"`)

    let start = min
    let end = max
    if (rangePart !== '*') {
      if (rangePart!.includes('-')) {
        const [a, b] = rangePart!.split('-').map((n) => parseInt(n, 10))
        if (a === undefined || b === undefined || Number.isNaN(a) || Number.isNaN(b) || a < min || b > max || a > b) {
          throw new Error(`Invalid range "${part}"`)
        }
        start = a
        end = b
      } else {
        const val = parseInt(rangePart!, 10)
        if (Number.isNaN(val) || val < min || val > max) throw new Error(`Out of bounds "${part}"`)
        start = val
        end = stepPart ? max : val
      }
    }

    for (let v = start; v <= end; v += step) values.add(v)
  }
  return Array.from(values).sort((a, b) => a - b)
}

export function analyzeCronExpression(expr: string, count = 8, fromDate = new Date()): CronDescription {
  const parts = expr.trim().split(/\s+/)
  if (parts.length !== 5) {
    return { valid: false, humanReadable: '', nextRuns: [], error: 'Standard cron requires exactly 5 fields: minute hour day-of-month month day-of-week' }
  }

  try {
    const [minF, hourF, domF, monF, dowF] = parts as [string, string, string, string, string]
    const mins = new Set(expandField(minF, 0, 59))
    const hours = new Set(expandField(hourF, 0, 23))
    const doms = new Set(expandField(domF, 1, 31))
    const months = new Set(expandField(monF, 1, 12))
    const dows = new Set(expandField(dowF, 0, 6))

    const humanParts = [
      minF === '*' ? 'every minute' : `at minute ${minF}`,
      hourF === '*' ? 'every hour' : `hour ${hourF}`,
      domF === '*' ? 'every day of month' : `on day ${domF}`,
      monF === '*' ? 'every month' : `in month ${monF}`,
      dowF === '*' ? 'every weekday' : `on weekday ${dowF}`,
    ]

    const nextRuns: string[] = []
    const cursor = new Date(fromDate.getTime())
    cursor.setUTCSeconds(0, 0)
    cursor.setUTCMinutes(cursor.getUTCMinutes() + 1)

    // Bounded scan up to 366 days of minutes (527,040 iterations max)
    const maxMinutes = 60 * 24 * 366
    for (let i = 0; i < maxMinutes && nextRuns.length < count; i++) {
      if (
        mins.has(cursor.getUTCMinutes()) &&
        hours.has(cursor.getUTCHours()) &&
        doms.has(cursor.getUTCDate()) &&
        months.has(cursor.getUTCMonth() + 1) &&
        dows.has(cursor.getUTCDay())
      ) {
        nextRuns.push(cursor.toISOString().replace('T', ' ').slice(0, 16) + ' UTC')
      }
      cursor.setUTCMinutes(cursor.getUTCMinutes() + 1)
    }

    return {
      valid: true,
      humanReadable: `Runs ${humanParts.join(', ')}`,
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
