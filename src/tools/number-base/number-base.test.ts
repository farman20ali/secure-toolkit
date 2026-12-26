import { describe, expect, it } from 'vitest'
import {
  convertIntegerBase,
  fromRomanNumeral,
  toRomanNumeral,
  toRomanParenthesized,
} from './number-base.logic'

describe('number-base.logic', () => {
  it('converts arbitrary precision integers across bases 2..64', () => {
    expect(convertIntegerBase('255', 10, 16)).toBe('FF')
    expect(convertIntegerBase('11111111', 2, 10)).toBe('255')
    expect(convertIntegerBase('FF', 16, 2)).toBe('11111111')
    expect(convertIntegerBase('999999999999999999999999', 10, 16)).toBe('D3C21BCECCEDA0FFFFFF')
  })

  it('converts standard and Vinculum extended Roman numerals up to 3,999,999', () => {
    expect(toRomanNumeral(2026)).toBe('MMXXVI')
    expect(fromRomanNumeral('MCMXCIV')).toBe(1994)

    // Extended Vinculum >= 4000
    const r4000 = toRomanNumeral(4000)
    expect(r4000).toContain('\u0304')
    expect(fromRomanNumeral(r4000)).toBe(4000)
    expect(toRomanParenthesized(15499)).toBe('(XV)CDXCIX')
    expect(fromRomanNumeral('(XV)CDXCIX')).toBe(15499)

    expect(fromRomanNumeral(toRomanNumeral(3_999_999))).toBe(3_999_999)
    expect(() => fromRomanNumeral('IIII')).toThrow()
    expect(() => toRomanNumeral(0)).toThrow()
    expect(() => toRomanNumeral(4_000_000)).toThrow()
  })
})
