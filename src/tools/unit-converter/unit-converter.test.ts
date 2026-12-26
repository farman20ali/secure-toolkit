import { describe, expect, it } from 'vitest'
import { convertLinearUnits, convertTemperature } from './unit-converter.logic'

describe('unit-converter.logic', () => {
  it('converts temperatures accurately', () => {
    const res = convertTemperature(100, 'celsius')
    expect(res.fahrenheit).toBeCloseTo(212)
    expect(res.kelvin).toBeCloseTo(373.15)
  })

  it('converts SI and IEC data units accurately', () => {
    const res = convertLinearUnits('data', 1, 'gib')
    expect(res['mib']).toBeCloseTo(1024)
    expect(res['byte']).toBe(1073741824)
  })
})
