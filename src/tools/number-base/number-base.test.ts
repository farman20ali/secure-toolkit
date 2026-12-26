import { describe, expect, it } from 'vitest'
import { convertIntegerBase, fromRomanNumeral, toRomanNumeral } from './number-base.logic'

describe('number-base.logic', () => {
  it('converts arbitrary precision integers across bases 2..64', () => {
    expect(convertIntegerBase('255', 10, 16)).toBe('FF')
    expect(convertIntegerBase('11111111', 2, 10)).toBe('255')
    expect(convertIntegerBase('FF', 16, 2)).toBe('11111111')
    expect(convertIntegerBase('999999999999999999999999', 10, 16)).toBe('D3C21BCECCEDA0FFFFFF')
  })

  it('converts Roman numerals bidirectionally with validation', () => {
    expect(toRomanNumeral(2026)).toBe('MMXXVI')
    expect(fromRomanNumeral('MCMXCIV')).toBe(1994)
    expect(() => fromRomanNumeral('IIII')).toThrow()
    expect(() => toRomanNumeral(4000)).toThrow()
  })
})
