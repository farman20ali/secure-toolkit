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

export function toRomanNumeral(num: number): string {
  if (!Number.isInteger(num) || num < 1 || num > 3999) {
    throw new Error('Roman numerals support integers from 1 to 3999')
  }
  let remaining = num
  let result = ''
  for (const [val, sym] of ROMAN_PAIRS) {
    while (remaining >= val) {
      result += sym
      remaining -= val
    }
  }
  return result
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

export function fromRomanNumeral(roman: string): number {
  const s = roman.trim().toUpperCase()
  if (!s) throw new Error('Roman numeral is empty')
  if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s)) {
    throw new Error('Invalid Roman numeral syntax')
  }
  let total = 0
  for (let i = 0; i < s.length; i++) {
    const curr = ROMAN_VALUES[s[i]!]!
    const next = ROMAN_VALUES[s[i + 1] ?? ''] ?? 0
    if (curr < next) total -= curr
    else total += curr
  }
  return total
}
