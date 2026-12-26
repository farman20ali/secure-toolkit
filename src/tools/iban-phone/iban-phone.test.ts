import { describe, expect, it } from 'vitest'
import {
  generateIban,
  IBAN_SPECS,
  parsePhoneNumber,
  PHONE_COUNTRIES,
  validateAndParseIban,
} from './iban-phone.logic'

describe('IBAN Studio & Global Phone Parser', () => {
  it('validates IBANs with country name, bank lookup, and generates valid IBANs', () => {
    expect(IBAN_SPECS.length).toBeGreaterThanOrEqual(80)

    const om = generateIban({ countryCode: 'OM', bankCode: '027', accountNumber: '1234567890123456' })
    expect(om.ok).toBe(true)
    expect(om.countryName).toBe('Oman')
    expect(om.bankName).toBe('Bank Muscat')
    expect(om.iban).toHaveLength(23)

    const de = validateAndParseIban('DE89 3704 0044 0532 0130 00')
    expect(de.valid).toBe(true)
    expect(de.countryCode).toBe('DE')
    expect(de.countryName).toBe('Germany')
    expect(de.bankCode).toBe('37040044')
    expect(de.bankName).toBe('Commerzbank')

    const genPk = generateIban({
      countryCode: 'PK',
      bankCode: 'HABB',
      accountNumber: '0001234567890101',
    })
    expect(genPk.ok).toBe(true)
    expect(genPk.countryName).toBe('Pakistan')
    expect(genPk.bankName).toContain('Habib Bank')
    expect(genPk.iban).toHaveLength(24)

    const verified = validateAndParseIban(genPk.iban!)
    expect(verified.valid).toBe(true)
    expect(verified.countryName).toBe('Pakistan')
    expect(verified.bankName).toContain('Habib Bank')
  })

  it('parses empty phone input cleanly without forcing +1 and detects countries & operators', () => {
    expect(PHONE_COUNTRIES.length).toBeGreaterThanOrEqual(190)

    const empty = parsePhoneNumber('', 'PK')
    expect(empty.empty).toBe(true)
    expect(empty.valid).toBe(false)
    expect(empty.e164).toBe('')

    const jazz = parsePhoneNumber('+92 300 1234567', 'US')
    expect(jazz.valid).toBe(true)
    expect(jazz.countryIso2).toBe('PK')
    expect(jazz.countryName).toBe('Pakistan')
    expect(jazz.tld).toBe('.pk')
    expect(jazz.website).toBe('pta.gov.pk')
    expect(jazz.operatorGuess).toContain('Jazz')
    expect(jazz.e164).toBe('+923001234567')

    const zongNational = parsePhoneNumber('0315-7654321', 'PK')
    expect(zongNational.valid).toBe(true)
    expect(zongNational.e164).toBe('+923157654321')
    expect(zongNational.operatorGuess).toContain('Zong')

    const onic = parsePhoneNumber('+92 364 1234567', 'PK')
    expect(onic.valid).toBe(true)
    expect(onic.operatorGuess).toContain('Onic')

    const scom = parsePhoneNumber('+92 355 1234567', 'PK')
    expect(scom.operatorGuess).toContain('SCOM')

    const canada = parsePhoneNumber('+1 416 555 0199', 'US')
    expect(canada.countryIso2).toBe('CA')
    expect(canada.countryName).toBe('Canada')

    const uk = parsePhoneNumber('0044 7700 900123', 'PK')
    expect(uk.countryIso2).toBe('GB')
    expect(uk.e164).toBe('+447700900123')
  })
})
