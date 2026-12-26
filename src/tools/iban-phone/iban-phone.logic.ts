import ibanSpecsData from '../../data/iban-specs.json'
import phoneCountriesData from '../../data/phone-countries.json'

export interface IbanBankEntry {
  code: string
  name: string
}

export interface IbanCountrySpec {
  code: string
  country: string
  length: number
  bankCodeLen: number
  banks: IbanBankEntry[]
}

export interface PhoneCountrySpec {
  iso2: string
  name: string
  callingCode: string
  tld: string
  website: string
  trunkPrefix: string
  areaCodes?: string[]
  operators: Record<string, string>
}

export const IBAN_SPECS: IbanCountrySpec[] = ibanSpecsData as IbanCountrySpec[]
export const PHONE_COUNTRIES: PhoneCountrySpec[] = phoneCountriesData as PhoneCountrySpec[]

const IBAN_SPEC_MAP = new Map<string, IbanCountrySpec>(
  IBAN_SPECS.map((s) => [s.code.toUpperCase(), s]),
)

function computeMod97(rearranged: string): number {
  let numericStr = ''
  for (const ch of rearranged) {
    const code = ch.charCodeAt(0)
    numericStr += code >= 65 && code <= 90 ? String(code - 55) : ch
  }

  let remainder = 0
  for (let i = 0; i < numericStr.length; i++) {
    remainder = (remainder * 10 + Number(numericStr[i]!)) % 97
  }
  return remainder
}

export interface IbanParseResult {
  valid: boolean
  formatted: string
  masked: string
  countryCode: string
  countryName: string
  checkDigits: string
  bban: string
  bankCode: string
  bankName?: string
  accountNumber: string
  expectedLength?: number
  error?: string
}

export function validateAndParseIban(raw: string): IbanParseResult {
  const clean = raw.replace(/\s+/g, '').toUpperCase()
  const formatted = clean.replace(/(.{4})/g, '$1 ').trim()
  const countryCode = clean.slice(0, 2)
  const spec = IBAN_SPEC_MAP.get(countryCode)
  const countryName = spec?.country ?? 'Unknown Country'
  const checkDigits = clean.slice(2, 4)
  const bban = clean.slice(4)
  const bankCodeLen = spec?.bankCodeLen ?? 4
  const bankCode = bban.slice(0, bankCodeLen)
  const accountNumber = bban.slice(bankCodeLen)
  const bankName = spec?.banks.find((b) => b.code.toUpperCase() === bankCode)?.name
  const masked =
    clean.length > 8
      ? `${clean.slice(0, 4)} ${'*'.repeat(Math.max(4, clean.length - 8))} ${clean.slice(-4)}`
      : clean

  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(clean)) {
    return {
      valid: false,
      formatted,
      masked,
      countryCode,
      countryName,
      checkDigits,
      bban,
      bankCode,
      bankName,
      accountNumber,
      expectedLength: spec?.length,
      error: 'Invalid IBAN character or prefix structure',
    }
  }

  if (spec && clean.length !== spec.length) {
    return {
      valid: false,
      formatted,
      masked,
      countryCode,
      countryName,
      checkDigits,
      bban,
      bankCode,
      bankName,
      accountNumber,
      expectedLength: spec.length,
      error: `Expected length ${spec.length} for ${countryName} (${countryCode}), got ${clean.length}`,
    }
  }

  const remainder = computeMod97(clean.slice(4) + clean.slice(0, 4))
  const valid = remainder === 1
  return {
    valid,
    formatted,
    masked,
    countryCode,
    countryName,
    checkDigits,
    bban,
    bankCode,
    bankName,
    accountNumber,
    expectedLength: spec?.length,
    error: valid ? undefined : 'MOD-97 checksum validation failed',
  }
}

export interface GenerateIbanResult {
  ok: boolean
  iban?: string
  formatted?: string
  checkDigits?: string
  countryName?: string
  bankName?: string
  error?: string
}

export function generateIban(params: {
  countryCode: string
  bankCode: string
  accountNumber: string
}): GenerateIbanResult {
  const code = params.countryCode.trim().toUpperCase()
  const spec = IBAN_SPEC_MAP.get(code)
  if (!spec) {
    return { ok: false, error: `Unsupported IBAN country code "${code}"` }
  }

  const cleanBank = params.bankCode.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const cleanAccount = params.accountNumber.replace(/[^A-Z0-9]/gi, '').toUpperCase()
  const targetBbanLen = spec.length - 4

  if (!cleanBank) {
    return { ok: false, error: 'Enter or select a bank code.' }
  }
  if (!cleanAccount) {
    return { ok: false, error: 'Enter an account number.' }
  }

  const paddedBank = cleanBank.slice(0, spec.bankCodeLen).padStart(spec.bankCodeLen, '0')
  const remainingLen = targetBbanLen - paddedBank.length
  if (remainingLen <= 0) {
    return { ok: false, error: 'Bank code length exceeds available BBAN length for this country.' }
  }
  if (cleanAccount.length > remainingLen) {
    return {
      ok: false,
      error: `Account number (${cleanAccount.length} chars) exceeds max ${remainingLen} characters for ${spec.country} (${code}).`,
    }
  }

  const paddedAccount = cleanAccount.padStart(remainingLen, '0')
  const bban = `${paddedBank}${paddedAccount}`
  const rem = computeMod97(`${bban}${code}00`)
  const checkDigits = String(98 - rem).padStart(2, '0')
  const iban = `${code}${checkDigits}${bban}`
  const formatted = iban.replace(/(.{4})/g, '$1 ').trim()
  const bankName = spec.banks.find((b) => b.code.toUpperCase() === paddedBank)?.name

  return {
    ok: true,
    iban,
    formatted,
    checkDigits,
    countryName: spec.country,
    bankName,
  }
}

export interface PhoneParseResult {
  valid: boolean
  empty: boolean
  e164: string
  international: string
  nationalDigits: string
  callingCode: string
  countryIso2: string
  countryName: string
  countryGuess: string
  tld: string
  website: string
  operatorGuess: string
  masked: string
  suggestedInternationalIso2?: string
  suggestedInternationalName?: string
  suggestedInternationalCode?: string
}

const SORTED_BY_CALLING_CODE = [...PHONE_COUNTRIES].sort(
  (a, b) => b.callingCode.length - a.callingCode.length,
)

function findCountryByDefault(defaultCountryOrCode: string): PhoneCountrySpec {
  const cleaned = defaultCountryOrCode.trim().toUpperCase()
  const byIso = PHONE_COUNTRIES.find((c) => c.iso2 === cleaned)
  if (byIso) return byIso

  const numeric = cleaned.replace(/\D/g, '')
  if (numeric === '1') {
    return PHONE_COUNTRIES.find((c) => c.iso2 === 'US') ?? PHONE_COUNTRIES[0]!
  }
  const byCode = PHONE_COUNTRIES.find((c) => c.callingCode === numeric)
  return byCode ?? PHONE_COUNTRIES.find((c) => c.iso2 === 'US') ?? PHONE_COUNTRIES[0]!
}

function detectCountryFromInternationalDigits(digits: string): PhoneCountrySpec | undefined {
  const matches = SORTED_BY_CALLING_CODE.filter((c) => digits.startsWith(c.callingCode))
  if (matches.length === 0) return undefined

  // Prefer more specific longer calling codes (already sorted descending)
  const topCode = matches[0]!.callingCode
  const sameCodeCandidates = matches.filter((c) => c.callingCode === topCode)
  if (sameCodeCandidates.length === 1) return sameCodeCandidates[0]!

  // Disambiguate shared +1 (NANP US vs Canada) by 3-digit area code
  if (topCode === '1') {
    const area = digits.slice(1, 4)
    const ca = sameCodeCandidates.find((c) => c.iso2 === 'CA' && c.areaCodes?.includes(area))
    if (ca) return ca
    return sameCodeCandidates.find((c) => c.iso2 === 'US') ?? sameCodeCandidates[0]!
  }

  return sameCodeCandidates[0]!
}

function detectOperator(country: PhoneCountrySpec, nationalDigits: string): string {
  const entries = Object.entries(country.operators || {}).sort((a, b) => b[0].length - a[0].length)
  for (const [prefix, op] of entries) {
    if (nationalDigits.startsWith(prefix)) return op
  }
  return Object.keys(country.operators || {}).length > 0
    ? 'Unlisted prefix (extensible via phone-countries.json)'
    : 'Operator data not configured for this country (add to phone-countries.json)'
}

export function parsePhoneNumber(raw: string, defaultCountryOrCode = 'US'): PhoneParseResult {
  const defaultCountry = findCountryByDefault(defaultCountryOrCode)
  const trimmed = raw.trim()
  const digits = trimmed.replace(/\D/g, '')

  if (!digits) {
    return {
      valid: false,
      empty: true,
      e164: '',
      international: '',
      nationalDigits: '',
      callingCode: defaultCountry.callingCode,
      countryIso2: defaultCountry.iso2,
      countryName: defaultCountry.name,
      countryGuess: `${defaultCountry.name} (+${defaultCountry.callingCode})`,
      tld: defaultCountry.tld,
      website: defaultCountry.website,
      operatorGuess: '—',
      masked: '',
    }
  }

  const isExplicitIntl = trimmed.startsWith('+') || trimmed.startsWith('00')
  let resolvedCountry: PhoneCountrySpec = defaultCountry
  let nationalDigits = digits
  let suggested: PhoneCountrySpec | undefined

  if (isExplicitIntl) {
    const intlDigits = trimmed.startsWith('00') ? digits.slice(2) : digits
    const detected = detectCountryFromInternationalDigits(intlDigits)
    if (detected) {
      resolvedCountry = detected
      nationalDigits = intlDigits.slice(detected.callingCode.length)
    } else {
      nationalDigits = intlDigits
    }
    if (resolvedCountry.trunkPrefix && nationalDigits.startsWith(resolvedCountry.trunkPrefix)) {
      // Strip accidental trunk 0 after +country (e.g. +92 0300...)
      if (nationalDigits.length > 7) {
        nationalDigits = nationalDigits.slice(resolvedCountry.trunkPrefix.length)
      }
    }
  } else {
    // National input mode against selected LOV country
    if (
      defaultCountry.trunkPrefix &&
      digits.startsWith(defaultCountry.trunkPrefix) &&
      digits.length > defaultCountry.trunkPrefix.length + 5
    ) {
      nationalDigits = digits.slice(defaultCountry.trunkPrefix.length)
    } else if (
      digits.length >= 10 &&
      digits.startsWith(defaultCountry.callingCode) &&
      digits.length - defaultCountry.callingCode.length >= 7
    ) {
      // User pasted full number with selected country code without '+' (e.g. 923001234567 while PK is selected)
      nationalDigits = digits.slice(defaultCountry.callingCode.length)
    } else {
      nationalDigits = digits
      // Offer a non-intrusive hint if the pasted digits look like another country's full international number
      if (digits.length >= 10) {
        const candidate = detectCountryFromInternationalDigits(digits)
        if (
          candidate &&
          candidate.iso2 !== defaultCountry.iso2 &&
          digits.length - candidate.callingCode.length >= 7 &&
          digits.length - candidate.callingCode.length <= 11
        ) {
          suggested = candidate
        }
      }
    }
  }

  const callingCode = resolvedCountry.callingCode
  const fullDigits = `${callingCode}${nationalDigits}`
  const e164 = `+${fullDigits}`
  const valid = nationalDigits.length >= 5 && fullDigits.length >= 7 && fullDigits.length <= 15
  const international = nationalDigits
    ? `+${callingCode} ${nationalDigits.replace(/(\d{3})(?=\d)/g, '$1 ').trim()}`
    : `+${callingCode}`
  const masked =
    nationalDigits.length > 4
      ? `+${callingCode} ${'*'.repeat(nationalDigits.length - 4)}${nationalDigits.slice(-4)}`
      : e164
  const operatorGuess = nationalDigits.length >= 2 ? detectOperator(resolvedCountry, nationalDigits) : 'Enter more digits…'

  return {
    valid,
    empty: false,
    e164,
    international,
    nationalDigits,
    callingCode,
    countryIso2: resolvedCountry.iso2,
    countryName: resolvedCountry.name,
    countryGuess: `${resolvedCountry.name} (+${callingCode})`,
    tld: resolvedCountry.tld,
    website: resolvedCountry.website,
    operatorGuess,
    masked,
    suggestedInternationalIso2: suggested?.iso2,
    suggestedInternationalName: suggested?.name,
    suggestedInternationalCode: suggested?.callingCode,
  }
}
