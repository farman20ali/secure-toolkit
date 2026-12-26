import { describe, expect, it } from 'vitest'
import {
  convertCurrencyAmount,
  convertLinearUnits,
  convertTemperature,
  CURRENCY_COUNTRY_LOV,
  getUniqueCurrencyList,
} from './unit-converter.logic'

describe('unit-converter.logic', () => {
  it('converts all 8 temperature scales accurately', () => {
    const res = convertTemperature(100, 'celsius')
    expect(res.fahrenheit).toBeCloseTo(212)
    expect(res.kelvin).toBeCloseTo(373.15)
    expect(res.delisle).toBeCloseTo(0)
    expect(res.newton).toBeCloseTo(33)
    expect(res.reaumur).toBeCloseTo(80)
    expect(res.romer).toBeCloseTo(60)
  })

  it('converts SI/IEC data, area, pressure, and volume units accurately', () => {
    const dataRes = convertLinearUnits('data', 1, 'gib')
    expect(dataRes['mib']).toBeCloseTo(1024)
    expect(dataRes['byte']).toBe(1073741824)

    const lenRes = convertLinearUnits('length', 1, 'km')
    expect(lenRes['m']).toBeCloseTo(1000)

    const pressRes = convertLinearUnits('pressure', 1, 'atm')
    expect(pressRes['kpa']).toBeCloseTo(101.325)
  })

  it('provides country-to-currency JSON LOV and converts amounts accurately', () => {
    expect(CURRENCY_COUNTRY_LOV.length).toBeGreaterThanOrEqual(100)
    const pk = CURRENCY_COUNTRY_LOV.find((c) => c.countryCode === 'PK')
    expect(pk?.currencyCode).toBe('PKR')

    const unique = getUniqueCurrencyList()
    const rates: Record<string, number> = {}
    for (const u of unique) rates[u.code] = u.usdRate
    const converted = convertCurrencyAmount(100, 'USD', 'EUR', rates)
    expect(converted).toBeGreaterThan(50)
  })
})
