import { getRandomInt } from '../../lib/secureRandom'

export type FakerFieldType =
  | 'uuid'
  | 'fullName'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'username'
  | 'phone'
  | 'company'
  | 'jobTitle'
  | 'city'
  | 'country'
  | 'streetAddress'
  | 'ipv4'
  | 'ipv6'
  | 'macAddress'
  | 'domain'
  | 'url'
  | 'hexColor'
  | 'hslColor'
  | 'randomInt'
  | 'randomFloat'
  | 'boolean'
  | 'isoDate'
  | 'semver'
  | 'httpMethod'
  | 'statusCode'
  | 'testCard'

export interface FakerFieldSpec {
  id: string
  name: string
  type: FakerFieldType
}

const FIRST_NAMES = [
  'Amina', 'Zain', 'Fatima', 'Bilal', 'Sara', 'Omar', 'Hira', 'Usman',
  'Elena', 'Liam', 'Maya', 'Noah', 'Chloe', 'Lucas', 'Priya', 'Arjun',
  'Hannah', 'Mateo', 'Yuki', 'Sofia', 'Tariq', 'Nadia', 'David', 'Kenji',
]

const LAST_NAMES = [
  'Khan', 'Ahmed', 'Ali', 'Malik', 'Siddiqui', 'Raza', 'Patel', 'Sharma',
  'Chen', 'Garcia', 'Miller', 'Taylor', 'Anderson', 'Sato', 'Kim', 'Silva',
  'Rahman', 'Hassan', 'Farooq', 'Wright', 'Novak', 'Weber', 'Moreau', 'Rossi',
]

const CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'London', 'Toronto', 'Berlin', 'Singapore',
  'Dubai', 'Tokyo', 'Austin', 'Seattle', 'Amsterdam', 'Zurich', 'Sydney',
]

const COUNTRIES = [
  'Pakistan', 'United Kingdom', 'Canada', 'Germany', 'Singapore', 'United Arab Emirates',
  'Japan', 'United States', 'Netherlands', 'Switzerland', 'Australia', 'France',
]

const STREETS = [
  'Shahrah-e-Faisal', 'Mall Road', 'Constitution Ave', 'Maple St', 'Oak Blvd',
  'Harbour Way', 'Tech Park Dr', 'Market St', 'Cedar Ln', 'Garden Rd',
]

const COMPANIES = [
  'CloudShield Labs', 'CipherFlow Systems', 'Apex Telemetry', 'NovaGrid Tech',
  'Veritas Edge', 'PulseStack IO', 'Kestrel Security', 'Cobalt DataWorks',
  'OrbitScale', 'Beacon Auth', 'Vertex Compute', 'Atlas Payments',
]

const JOB_TITLES = [
  'Site Reliability Engineer', 'Security Architect', 'Backend Developer',
  'DevSecOps Lead', 'Platform Engineer', 'Staff QA Analyst', 'Product Engineer',
  'Database Administrator', 'Cloud Operations Specialist', 'Principal Engineer',
]

const DOMAINS = ['example.com', 'test.dev', 'sandbox.org', 'acme.example', 'corp.internal']
const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
const STATUS_CODES = [200, 201, 204, 400, 401, 403, 404, 429, 500, 503]

function pick<T>(arr: readonly T[]): T {
  return arr[getRandomInt(arr.length)]!
}

export function randomIntRange(min: number, max: number): number {
  const lo = Math.min(Math.trunc(min), Math.trunc(max))
  const hi = Math.max(Math.trunc(min), Math.trunc(max))
  return lo + getRandomInt(hi - lo + 1)
}

export function randomFloatRange(min: number, max: number, decimals = 2): number {
  const lo = Math.min(min, max)
  const hi = Math.max(min, max)
  const frac = getRandomInt(1_000_000) / 1_000_000
  const val = lo + (hi - lo) * frac
  return Number(val.toFixed(Math.max(0, Math.min(6, decimals))))
}

export function generateRandomHexColor(): string {
  const bytes = new Uint8Array(3)
  crypto.getRandomValues(bytes)
  return (
    '#' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  )
}

export function generateRandomHslColor(): string {
  const h = getRandomInt(360)
  const s = randomIntRange(45, 90)
  const l = randomIntRange(30, 70)
  return `hsl(${h}, ${s}%, ${l}%)`
}

/**
 * Generates a Luhn-valid synthetic test Visa-prefix card number (4111...) for QA fixtures only.
 */
export function generateTestCardNumber(): string {
  const digits = [4, 1, 1, 1]
  for (let i = 0; i < 11; i++) {
    digits.push(getRandomInt(10))
  }
  let sum = 0
  for (let i = digits.length - 1, alt = true; i >= 0; i--, alt = !alt) {
    let d = digits[i]!
    if (alt) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
  }
  const check = (10 - (sum % 10)) % 10
  digits.push(check)
  return digits.join('').replace(/(\d{4})(?=\d)/g, '$1-')
}

export function generateFakeValue(type: FakerFieldType): string | number | boolean {
  const fn = pick(FIRST_NAMES)
  const ln = pick(LAST_NAMES)
  switch (type) {
    case 'uuid':
      return crypto.randomUUID()
    case 'firstName':
      return fn
    case 'lastName':
      return ln
    case 'fullName':
      return `${fn} ${ln}`
    case 'username':
      return `${fn.toLowerCase()}.${ln.toLowerCase()}${randomIntRange(10, 999)}`
    case 'email':
      return `${fn.toLowerCase()}.${ln.toLowerCase()}${randomIntRange(1, 99)}@${pick(DOMAINS)}`
    case 'phone':
      return `+1-555-${String(randomIntRange(200, 999))}-${String(randomIntRange(1000, 9999))}`
    case 'company':
      return pick(COMPANIES)
    case 'jobTitle':
      return pick(JOB_TITLES)
    case 'city':
      return pick(CITIES)
    case 'country':
      return pick(COUNTRIES)
    case 'streetAddress':
      return `${randomIntRange(10, 980)} ${pick(STREETS)}`
    case 'ipv4':
      return `10.${randomIntRange(0, 255)}.${randomIntRange(0, 255)}.${randomIntRange(1, 254)}`
    case 'ipv6': {
      const segs = Array.from({ length: 6 }, () => getRandomInt(65536).toString(16).padStart(4, '0'))
      return `2001:db8:${segs.join(':')}`
    }
    case 'macAddress': {
      const bytes = Array.from({ length: 6 }, (_, i) => {
        let b = getRandomInt(256)
        if (i === 0) b = (b & 0xfe) | 0x02 // locally administered unicast
        return b.toString(16).padStart(2, '0').toUpperCase()
      })
      return bytes.join(':')
    }
    case 'domain':
      return `${ln.toLowerCase()}-${randomIntRange(1, 99)}.${pick(DOMAINS)}`
    case 'url':
      return `https://api.${ln.toLowerCase()}.${pick(DOMAINS)}/v${randomIntRange(1, 3)}/items/${randomIntRange(10, 999)}`
    case 'hexColor':
      return generateRandomHexColor()
    case 'hslColor':
      return generateRandomHslColor()
    case 'randomInt':
      return randomIntRange(1, 10000)
    case 'randomFloat':
      return randomFloatRange(0, 1000, 2)
    case 'boolean':
      return getRandomInt(2) === 1
    case 'isoDate': {
      const offsetMs = getRandomInt(365 * 24 * 3600) * 1000
      return new Date(Date.now() - offsetMs).toISOString()
    }
    case 'semver':
      return `${randomIntRange(0, 5)}.${randomIntRange(0, 20)}.${randomIntRange(0, 50)}`
    case 'httpMethod':
      return pick(HTTP_METHODS)
    case 'statusCode':
      return pick(STATUS_CODES)
    case 'testCard':
      return generateTestCardNumber()
  }
}

export function generateFakeDataset(
  fields: FakerFieldSpec[],
  count: number,
): Record<string, string | number | boolean>[] {
  const safeCount = Math.max(1, Math.min(500, Math.trunc(count) || 1))
  const rows: Record<string, string | number | boolean>[] = []
  for (let i = 0; i < safeCount; i++) {
    const row: Record<string, string | number | boolean> = {}
    for (const f of fields) {
      const key = f.name.trim() || f.type
      row[key] = generateFakeValue(f.type)
    }
    rows.push(row)
  }
  return rows
}

export function formatDatasetOutput(
  rows: Record<string, string | number | boolean>[],
  format: 'json' | 'ndjson' | 'csv' | 'sql',
  sqlTableName = 'mock_users',
): string {
  if (rows.length === 0) return ''
  switch (format) {
    case 'json':
      return JSON.stringify(rows, null, 2)
    case 'ndjson':
      return rows.map((r) => JSON.stringify(r)).join('\n')
    case 'csv': {
      const headers = Object.keys(rows[0]!)
      const esc = (v: string | number | boolean) => {
        const s = String(v)
        return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
      }
      return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h] ?? '')).join(','))].join('\n')
    }
    case 'sql': {
      const table = sqlTableName.replace(/[^a-zA-Z0-9_]/g, '') || 'mock_data'
      const cols = Object.keys(rows[0]!).map((c) => c.replace(/[^a-zA-Z0-9_]/g, '') || 'col')
      const sqlLit = (v: string | number | boolean) => {
        if (typeof v === 'number' || typeof v === 'boolean') return String(v)
        return `'${String(v).replace(/'/g, "''")}'`
      }
      return rows
        .map(
          (r) =>
            `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${Object.values(r).map(sqlLit).join(', ')});`,
        )
        .join('\n')
    }
  }
}

/**
 * Insomnia-style `{{token}}` template evaluator supporting faker fields,
 * `{{randomInt(min,max)}}`, `{{randomFloat(min,max,decimals)}}`, and `{{pick(a,b,c)}}`.
 */
export function renderFakerTemplate(template: string, count = 1): string {
  const safeCount = Math.max(1, Math.min(100, Math.trunc(count) || 1))
  const evaluateOnce = () =>
    template.replace(/\{\{\s*([a-zA-Z0-9_]+)(?:\(([^)]*)\))?\s*\}\}/g, (_m, token: string, argsRaw?: string) => {
      const lower = token.toLowerCase()
      const args = argsRaw ? argsRaw.split(',').map((a) => a.trim()) : []
      if (lower === 'randomint') {
        const min = Number(args[0] ?? 1)
        const max = Number(args[1] ?? 100)
        return String(randomIntRange(Number.isFinite(min) ? min : 1, Number.isFinite(max) ? max : 100))
      }
      if (lower === 'randomfloat') {
        const min = Number(args[0] ?? 0)
        const max = Number(args[1] ?? 100)
        const dec = Number(args[2] ?? 2)
        return String(randomFloatRange(Number.isFinite(min) ? min : 0, Number.isFinite(max) ? max : 100, Number.isFinite(dec) ? dec : 2))
      }
      if (lower === 'pick' && args.length > 0) {
        return pick(args)
      }
      const fieldMap: Record<string, FakerFieldType> = {
        uuid: 'uuid',
        fullname: 'fullName',
        firstname: 'firstName',
        lastname: 'lastName',
        email: 'email',
        username: 'username',
        phone: 'phone',
        company: 'company',
        jobtitle: 'jobTitle',
        city: 'city',
        country: 'country',
        streetaddress: 'streetAddress',
        ipv4: 'ipv4',
        ipv6: 'ipv6',
        macaddress: 'macAddress',
        domain: 'domain',
        url: 'url',
        hexcolor: 'hexColor',
        hslcolor: 'hslColor',
        boolean: 'boolean',
        isodate: 'isoDate',
        semver: 'semver',
        httpmethod: 'httpMethod',
        statuscode: 'statusCode',
        testcard: 'testCard',
      }
      if (lower in fieldMap) {
        return String(generateFakeValue(fieldMap[lower]!))
      }
      return `{{${token}}}`
    })

  if (safeCount === 1) return evaluateOnce()
  return Array.from({ length: safeCount }, () => evaluateOnce()).join('\n')
}
