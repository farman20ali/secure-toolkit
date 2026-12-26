import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  generateIban,
  IBAN_SPECS,
  parsePhoneNumber,
  PHONE_COUNTRIES,
  validateAndParseIban,
} from './iban-phone.logic'

const IBAN_PHONE_TABS = ['iban', 'phone'] as const

export default function IbanPhoneTool() {
  const [tab, setTab] = useTabParam(IBAN_PHONE_TABS, 'iban')
  const [maskPii, setMaskPii] = useState(false)

  // IBAN Validator + Generator state
  const [ibanInput, setIbanInput] = useState('DE89 3704 0044 0532 0130 00')
  const [genCountrySearch, setGenCountrySearch] = useState('')
  const [genCountryCode, setGenCountryCode] = useState('PK')
  const [genBankCode, setGenBankCode] = useState('HABB')
  const [genUseCustomBank, setGenUseCustomBank] = useState(false)
  const [genAccountNumber, setGenAccountNumber] = useState('0001234567890101')

  // Phone Parser state (no forced '+1' mutation when clearing input!)
  const [phoneInput, setPhoneInput] = useState('+92 300 1234567')
  const [countrySearch, setCountrySearch] = useState('')
  const [selectedIso2, setSelectedIso2] = useState('PK')

  const filteredIbanCountries = useMemo(() => {
    const q = genCountrySearch.trim().toLowerCase()
    if (!q) return IBAN_SPECS
    return IBAN_SPECS.filter(
      (c) => c.country.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    )
  }, [genCountrySearch])

  const selectedIbanSpec = useMemo(
    () => IBAN_SPECS.find((c) => c.code === genCountryCode) ?? IBAN_SPECS[0]!,
    [genCountryCode],
  )

  const handleSelectIbanCountry = (code: string) => {
    setGenCountryCode(code)
    const spec = IBAN_SPECS.find((c) => c.code === code)
    if (spec && spec.banks.length > 0 && !genUseCustomBank) {
      setGenBankCode(spec.banks[0]!.code)
    } else if (!spec || spec.banks.length === 0) {
      setGenUseCustomBank(true)
    }
  }

  const ibanRes = useMemo(() => validateAndParseIban(ibanInput), [ibanInput])
  const generatedIbanRes = useMemo(
    () =>
      generateIban({
        countryCode: genCountryCode,
        bankCode: genBankCode,
        accountNumber: genAccountNumber,
      }),
    [genCountryCode, genBankCode, genAccountNumber],
  )

  const filteredPhoneCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase().replace(/^\+/, '')
    if (!q) return PHONE_COUNTRIES
    return PHONE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso2.toLowerCase().includes(q) ||
        c.callingCode.includes(q) ||
        c.tld.toLowerCase().includes(q) ||
        c.website.toLowerCase().includes(q),
    )
  }, [countrySearch])

  const phoneRes = useMemo(() => parsePhoneNumber(phoneInput, selectedIso2), [phoneInput, selectedIso2])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🏦</span>
          <span>IBAN Studio &amp; Global Phone Parser</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Validate &amp; generate checksummed IBANs with country/bank LOVs, or parse E.164 phone numbers across all ITU country codes with operator detection.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex gap-3">
          {[
            { id: 'iban', label: 'IBAN Validator & Generator' },
            { id: 'phone', label: 'Phone Parser & Country LOV' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'iban' | 'phone')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={maskPii} onChange={(e) => setMaskPii(e.target.checked)} />
            Mask sensitive digits (screenshot-safe)
          </label>
          <button
            type="button"
            onClick={() => {
              if (tab === 'iban') {
                setIbanInput('DE89 3704 0044 0532 0130 00')
                setGenCountrySearch('')
                setGenCountryCode('PK')
                setGenBankCode('HABB')
                setGenUseCustomBank(false)
                setGenAccountNumber('0001234567890101')
              } else {
                setPhoneInput('+92 300 1234567')
                setCountrySearch('')
                setSelectedIso2('PK')
              }
            }}
            className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
          >
            ↺ Reset {tab === 'iban' ? 'IBAN' : 'Phone'}
          </button>
        </div>
      </div>

      {tab === 'iban' ? (
        <div className="space-y-6">
          {/* Validator & Parser */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Validate &amp; Parse IBAN
              </span>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setIbanInput('DE89 3704 0044 0532 0130 00')}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 hover:border-emerald-500"
                >
                  DE Sample
                </button>
                <button
                  type="button"
                  onClick={() => setIbanInput('GB29 NWBK 6016 1331 9268 19')}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 hover:border-emerald-500"
                >
                  GB Sample
                </button>
              </div>
            </div>

            <input
              type="text"
              value={ibanInput}
              onChange={(e) => setIbanInput(e.target.value)}
              placeholder="DE89 3704 0044 0532 0130 00"
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm uppercase"
            />

            <div
              className={`rounded-xl border p-3.5 text-xs font-semibold ${
                ibanRes.valid
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
              }`}
            >
              {ibanRes.valid
                ? `✅ Valid ${ibanRes.countryName} IBAN (ISO 7064 MOD-97 checksum & length passed)`
                : `❌ ${ibanRes.error}`}
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: 'Formatted IBAN', value: maskPii ? ibanRes.masked : ibanRes.formatted },
                {
                  label: 'Country',
                  value: ibanRes.countryCode ? `${ibanRes.countryCode} — ${ibanRes.countryName}` : '—',
                },
                { label: 'MOD-97 Check Digits', value: ibanRes.checkDigits || '—' },
                {
                  label: 'Bank Code / Institution',
                  value: ibanRes.bankName ? `${ibanRes.bankCode} (${ibanRes.bankName})` : ibanRes.bankCode || '—',
                },
                { label: 'Account / Remainder', value: maskPii ? '••••' + ibanRes.accountNumber.slice(-4) : ibanRes.accountNumber || '—' },
                { label: 'BBAN', value: maskPii ? '••••' + ibanRes.bban.slice(-4) : ibanRes.bban || '—' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3 min-w-0"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500">{row.label}</div>
                    <div className="font-mono text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 truncate">
                      {row.value}
                    </div>
                  </div>
                  <CopyButton text={row.value} />
                </div>
              ))}
            </div>
          </div>

          {/* Generator Builder */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Generate Checksummed IBAN (Country + Bank LOV + Account Number)
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-500">Search Country (Code or Name)</label>
                <input
                  type="text"
                  value={genCountrySearch}
                  onChange={(e) => setGenCountrySearch(e.target.value)}
                  placeholder="Filter countries (e.g. PK, Pakistan, Germany)..."
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 text-xs"
                />
                <select
                  value={genCountryCode}
                  onChange={(e) => handleSelectIbanCountry(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
                >
                  {filteredIbanCountries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} — {c.country} ({c.length} chars)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Bank ({selectedIbanSpec.bankCodeLen}-char code)
                  </label>
                  <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={genUseCustomBank}
                      onChange={(e) => setGenUseCustomBank(e.target.checked)}
                    />
                    Custom code
                  </label>
                </div>

                {!genUseCustomBank && selectedIbanSpec.banks.length > 0 ? (
                  <select
                    value={genBankCode}
                    onChange={(e) => setGenBankCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs font-semibold"
                  >
                    {selectedIbanSpec.banks.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} — {b.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={genBankCode}
                    onChange={(e) => setGenBankCode(e.target.value.toUpperCase())}
                    maxLength={selectedIbanSpec.bankCodeLen}
                    placeholder={`Enter ${selectedIbanSpec.bankCodeLen}-char bank code`}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs uppercase"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-slate-500">
                  Account Number (max {selectedIbanSpec.length - 4 - selectedIbanSpec.bankCodeLen} chars, zero-padded)
                </label>
                <input
                  type="text"
                  value={genAccountNumber}
                  onChange={(e) => setGenAccountNumber(e.target.value.toUpperCase())}
                  placeholder="Account number / digits"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
            </div>

            {generatedIbanRes.ok ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Generated {generatedIbanRes.countryName} IBAN
                    {generatedIbanRes.bankName ? ` • ${generatedIbanRes.bankName}` : ''} (Check Digits: {generatedIbanRes.checkDigits})
                  </div>
                  <div className="font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-50 break-all">
                    {generatedIbanRes.formatted}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <CopyButton text={generatedIbanRes.iban ?? ''} label="Copy Compact" />
                  <CopyButton text={generatedIbanRes.formatted ?? ''} label="Copy Spaced" />
                  <button
                    type="button"
                    onClick={() => setIbanInput(generatedIbanRes.formatted ?? '')}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Verify Above
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs font-semibold text-amber-700 dark:text-amber-300">
                ⚠️ {generatedIbanRes.error}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          {/* Country Search LOV + Phone Input */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                Country LOV Search (Country Name, Code, ISO, or Website/TLD)
              </label>
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Search e.g. Pakistan, 92, .pk, pta.gov.pk, UK, +1..."
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 text-xs"
              />
              <select
                value={selectedIso2}
                onChange={(e) => setSelectedIso2(e.target.value)}
                aria-label="Default Country Code LOV"
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 text-xs font-semibold"
              >
                {filteredPhoneCountries.map((c) => (
                  <option key={c.iso2} value={c.iso2}>
                    {c.name} ({c.iso2}) — +{c.callingCode} [{c.tld} • {c.website}]
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-400">
                Phone Number (International `+...` auto-detects, or national format for selected country)
              </label>
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="e.g. +92 300 1234567, 0315-7654321, or +44 7700 900123"
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
              />
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {[
                  { label: 'PK Jazz', iso: 'PK', val: '+92 300 1234567' },
                  { label: 'PK Zong (National)', iso: 'PK', val: '0315 7654321' },
                  { label: 'PK Telenor', iso: 'PK', val: '0345 9876543' },
                  { label: 'PK Ufone', iso: 'PK', val: '+92 333 5551234' },
                  { label: 'US (+1)', iso: 'US', val: '+1 415 555 2671' },
                  { label: 'UK (+44)', iso: 'GB', val: '+44 7700 900123' },
                  { label: 'UAE (+971)', iso: 'AE', val: '+971 50 123 4567' },
                ].map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setSelectedIso2(sample.iso)
                      setPhoneInput(sample.val)
                    }}
                    className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 hover:border-emerald-500"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {phoneRes.suggestedInternationalIso2 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
              <span>
                Input starts with calling code <strong>+{phoneRes.suggestedInternationalCode}</strong> ({phoneRes.suggestedInternationalName}). Currently parsing as national number under {phoneRes.countryName}.
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedIso2(phoneRes.suggestedInternationalIso2!)
                  if (!phoneInput.trim().startsWith('+')) {
                    setPhoneInput(`+${phoneInput.replace(/\D/g, '')}`)
                  }
                }}
                className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white"
              >
                Parse as +{phoneRes.suggestedInternationalCode}
              </button>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'E.164 Format', value: phoneRes.empty ? '—' : maskPii ? phoneRes.masked : phoneRes.e164 },
              { label: 'International Format', value: phoneRes.empty ? '—' : maskPii ? phoneRes.masked : phoneRes.international },
              { label: 'Detected Country & Code', value: `${phoneRes.countryGuess} [${phoneRes.countryIso2}]` },
              { label: 'Operator / Carrier', value: phoneRes.operatorGuess },
              { label: 'Country TLD & Telecom Registry', value: `${phoneRes.tld} • ${phoneRes.website}` },
              {
                label: 'Validation Status',
                value: phoneRes.empty ? 'Enter a phone number' : phoneRes.valid ? '✅ Valid Length (7–15 digits)' : '⚠️ Invalid Length',
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3 min-w-0"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500">{row.label}</div>
                  <div className="font-mono text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 truncate">
                    {row.value}
                  </div>
                </div>
                <CopyButton text={row.value} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
