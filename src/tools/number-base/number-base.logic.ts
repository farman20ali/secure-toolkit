const BASE_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz+/'

export function convertIntegerBase(input: string, fromBase: number, toBase: number): string {
  if (fromBase < 2 || fromBase > 64 || toBase < 2 || toBase > 64) {
    throw new Error('Base must be between 2 and 64')
  }
  const clean = input.trim()
  if (!clean) return ''

  const negative = clean.startsWith('-')
  const body = negative ? clean.slice(1) : clean.startsWith('+') ? clean.slice(1) : clean
  if (!body) throw new Error('Invalid number')

  const normalizedBody = fromBase <= 36 ? body.toUpperCase() : body
  const bigBase = BigInt(fromBase)
  let decimal = 0n

  for (const ch of normalizedBody) {
    const digit = BASE_DIGITS.indexOf(ch)
    if (digit === -1 || digit >= fromBase) {
      throw new Error(`Character "${ch}" is not valid in base ${fromBase}`)
    }
    decimal = decimal * bigBase + BigInt(digit)
  }

  if (decimal === 0n) return '0'

  const targetBase = BigInt(toBase)
  let out = ''
  let val = decimal
  while (val > 0n) {
    const rem = Number(val % targetBase)
    out = BASE_DIGITS[rem]! + out
    val /= targetBase
  }

  return negative ? `-${out}` : out
}

const ROMAN_PAIRS: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

function encodeStandardChunk(n: number): string {
  let remaining = n
  let result = ''
  for (const [val, sym] of ROMAN_PAIRS) {
    while (remaining >= val) {
      result += sym
      remaining -= val
    }
  }
  return result
}

function addOverline(str: string): string {
  return Array.from(str)
    .map((ch) => `${ch}\u0304`)
    .join('')
}

/**
 * Extended Roman numeral converter supporting 1 to 3,999,999 using standard
 * additive/subtractive numerals (1–3999) plus Vinculum (overline ×1,000) for >= 4000.
 */
export function toRomanNumeral(num: number): string {
  if (!Number.isInteger(num) || num < 1 || num > 3_999_999) {
    throw new Error('Extended Roman numerals support integers from 1 to 3,999,999')
  }
  if (num <= 3999) {
    return encodeStandardChunk(num)
  }
  const thousands = Math.floor(num / 1000)
  const remainder = num % 1000
  const highStr = encodeStandardChunk(thousands)
  const lowStr = remainder > 0 ? encodeStandardChunk(remainder) : ''
  return `${addOverline(highStr)}${lowStr}`
}

export function toRomanParenthesized(num: number): string {
  if (!Number.isInteger(num) || num < 1 || num > 3_999_999) {
    throw new Error('Extended Roman numerals support integers from 1 to 3,999,999')
  }
  if (num <= 3999) return encodeStandardChunk(num)
  const thousands = Math.floor(num / 1000)
  const remainder = num % 1000
  return `(${encodeStandardChunk(thousands)})${remainder > 0 ? encodeStandardChunk(remainder) : ''}`
}

const ROMAN_VALUES: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
}

const STANDARD_REGEX = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/

function decodeStandardChunk(chunk: string): number {
  if (!STANDARD_REGEX.test(chunk)) {
    throw new Error(`Invalid Roman numeral syntax "${chunk}"`)
  }
  let total = 0
  for (let i = 0; i < chunk.length; i++) {
    const curr = ROMAN_VALUES[chunk[i]!]!
    const next = ROMAN_VALUES[chunk[i + 1] ?? ''] ?? 0
    if (curr < next) total -= curr
    else total += curr
  }
  return total
}

/**
 * Parses standard Roman numerals (I..MMMCMXCIX) AND extended Vinculum overline
 * (`V̅`, `I\u0304`) or parenthesized thousands (`(V)`, `(XLII)CXXIII`) up to 3,999,999.
 */
export function fromRomanNumeral(roman: string): number {
  const trimmed = roman.trim()
  if (!trimmed) throw new Error('Roman numeral is empty')

  // Support parenthesized thousands like (IV)CC -> high: IV, low: CC
  const parenMatch = trimmed.match(/^\(([IVXLCDMivxlcdm]+)\)([IVXLCDMivxlcdm]*)$/)
  if (parenMatch) {
    const high = decodeStandardChunk(parenMatch[1]!.toUpperCase())
    const low = parenMatch[2] ? decodeStandardChunk(parenMatch[2].toUpperCase()) : 0
    return high * 1000 + low
  }

  // Parse combining overline (\u0304) and macrons per character
  const chars = Array.from(trimmed.normalize('NFD'))
  let highChunk = ''
  let lowChunk = ''
  let switchedToLow = false

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]!
    if (ch === '\u0304' || ch === '\u0305') continue
    const upper = ch.toUpperCase()
    if (!(upper in ROMAN_VALUES)) {
      throw new Error(`Unexpected Roman character "${ch}"`)
    }
    const hasOverline = chars[i + 1] === '\u0304' || chars[i + 1] === '\u0305'
    if (hasOverline) {
      if (switchedToLow) {
        throw new Error('Overline (×1000) symbols must precede standard low-order numerals')
      }
      highChunk += upper
    } else {
      switchedToLow = true
      lowChunk += upper
    }
  }

  const highVal = highChunk ? decodeStandardChunk(highChunk) * 1000 : 0
  const lowVal = lowChunk ? decodeStandardChunk(lowChunk) : 0
  const total = highVal + lowVal
  if (total < 1 || total > 3_999_999) {
    throw new Error('Value out of supported range (1–3,999,999)')
  }
  return total
}
