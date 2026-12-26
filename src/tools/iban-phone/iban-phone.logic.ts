const IBAN_LENGTHS: Record<string, number> = {
  AL: 28, AD: 24, AT: 20, AZ: 28, BH: 22, BY: 28, BE: 16, BA: 20, BR: 29, BG: 22,
  CR: 22, HR: 21, CY: 28, CZ: 24, DK: 18, DO: 28, EG: 29, SV: 28, EE: 20, FO: 18,
  FI: 18, FR: 27, GE: 22, DE: 22, GI: 23, GR: 27, GL: 18, GT: 28, HU: 28, IS: 26,
  IQ: 23, IE: 22, IL: 23, IT: 27, JO: 30, KZ: 20, XK: 20, KW: 30, LV: 21, LB: 28,
  LI: 21, LT: 20, LU: 20, MK: 19, MT: 31, MR: 27, MU: 30, MC: 27, MD: 24, ME: 22,
  NL: 18, NO: 15, PK: 24, PS: 29, PL: 28, PT: 25, QA: 29, RO: 24, LC: 32, SM: 27,
  SA: 24, RS: 22, SC: 31, SK: 24, SI: 19, ES: 24, SE: 24, CH: 21, TN: 24, TR: 26,
  UA: 29, AE: 23, GB: 22, VA: 22, VG: 24,
}

export interface IbanParseResult {
  valid: boolean
  formatted: string
  masked: string
  countryCode: string
  checkDigits: string
  bban: string
  expectedLength?: number
  error?: string
}

export function validateAndParseIban(raw: string): IbanParseResult {
  const clean = raw.replace(/\s+/g, '').toUpperCase()
  const formatted = clean.replace(/(.{4})/g, '$1 ').trim()
  const countryCode = clean.slice(0, 2)
  const checkDigits = clean.slice(2, 4)
  const bban = clean.slice(4)
  const masked = clean.length > 8 ? `${clean.slice(0, 4)} ${'*'.repeat(Math.max(4, clean.length - 8))} ${clean.slice(-4)}` : clean

  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(clean)) {
    return { valid: false, formatted, masked, countryCode, checkDigits, bban, error: 'Invalid IBAN character or prefix structure' }
  }

  const expectedLength = IBAN_LENGTHS[countryCode]
  if (expectedLength && clean.length !== expectedLength) {
    return {
      valid: false,
      formatted,
      masked,
      countryCode,
      checkDigits,
      bban,
      expectedLength,
      error: `Expected length ${expectedLength} for country ${countryCode}, got ${clean.length}`,
    }
  }

  // ISO 7064 MOD-97-10 check
  const rearranged = clean.slice(4) + clean.slice(0, 4)
  let numericStr = ''
  for (const ch of rearranged) {
    const code = ch.charCodeAt(0)
    numericStr += code >= 65 && code <= 90 ? String(code - 55) : ch
  }

  let remainder = 0
  for (let i = 0; i < numericStr.length; i++) {
    remainder = (remainder * 10 + Number(numericStr[i]!)) % 97
  }

  const valid = remainder === 1
  return {
    valid,
    formatted,
    masked,
    countryCode,
    checkDigits,
    bban,
    expectedLength,
    error: valid ? undefined : 'MOD-97 checksum validation failed',
  }
}

const CALLING_CODES: { code: string; country: string }[] = [
  { code: '1', country: 'US / Canada (+1)' },
  { code: '44', country: 'United Kingdom (+44)' },
  { code: '49', country: 'Germany (+49)' },
  { code: '33', country: 'France (+33)' },
  { code: '39', country: 'Italy (+39)' },
  { code: '34', country: 'Spain (+34)' },
  { code: '31', country: 'Netherlands (+31)' },
  { code: '41', country: 'Switzerland (+41)' },
  { code: '61', country: 'Australia (+61)' },
  { code: '81', country: 'Japan (+81)' },
  { code: '86', country: 'China (+86)' },
  { code: '91', country: 'India (+91)' },
  { code: '92', country: 'Pakistan (+92)' },
  { code: '971', country: 'UAE (+971)' },
  { code: '966', country: 'Saudi Arabia (+966)' },
  { code: '65', country: 'Singapore (+65)' },
  { code: '55', country: 'Brazil (+55)' },
]

export interface PhoneParseResult {
  valid: boolean
  e164: string
  international: string
  nationalDigits: string
  countryGuess: string
  callingCode: string
  masked: string
}

export function parsePhoneNumber(raw: string, defaultCountryCode = '1'): PhoneParseResult {
  const trimmed = raw.trim()
  const hasPlus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '')
  const normalizedDigits = hasPlus ? digits : digits.startsWith('00') ? digits.slice(2) : `${defaultCountryCode}${digits}`

  // Longest matching calling code
  const sortedCodes = [...CALLING_CODES].sort((a, b) => b.code.length - a.code.length)
  const matched = sortedCodes.find((c) => normalizedDigits.startsWith(c.code))
  const callingCode = matched?.code ?? defaultCountryCode
  const nationalDigits = normalizedDigits.slice(callingCode.length)
  const e164 = `+${normalizedDigits}`
  const valid = normalizedDigits.length >= 7 && normalizedDigits.length <= 15

  const international = `+${callingCode} ${nationalDigits.replace(/(\d{3})(?=\d)/g, '$1 ').trim()}`
  const masked = nationalDigits.length > 4 ? `+${callingCode} ${'*'.repeat(nationalDigits.length - 4)}${nationalDigits.slice(-4)}` : e164

  return {
    valid,
    e164,
    international,
    nationalDigits,
    countryGuess: matched?.country ?? `Code +${callingCode}`,
    callingCode,
    masked,
  }
}
