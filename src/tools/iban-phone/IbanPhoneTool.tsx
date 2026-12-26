import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { parsePhoneNumber, validateAndParseIban } from './iban-phone.logic'

const IBAN_PHONE_TABS = ['iban', 'phone'] as const

export default function IbanPhoneTool() {
  const [tab, setTab] = useTabParam(IBAN_PHONE_TABS, 'iban')
  const [ibanInput, setIbanInput] = useState('DE89 3704 0044 0532 0130 00')
  const [maskPii, setMaskPii] = useState(false)

  const [phoneInput, setPhoneInput] = useState('+1 415 555 2671')
  const [defaultCode, setDefaultCode] = useState('1')

  const ibanRes = useMemo(() => validateAndParseIban(ibanInput), [ibanInput])
  const phoneRes = useMemo(() => parsePhoneNumber(phoneInput, defaultCode), [phoneInput, defaultCode])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🏦</span>
          <span>IBAN Validator &amp; Phone Number Parser</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Validate IBAN numbers via ISO 7064 MOD-97 checksums and parse international phone numbers with optional PII masking.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex gap-3">
          {[
            { id: 'iban', label: 'IBAN Validator & BBAN Parser' },
            { id: 'phone', label: 'Phone Parser & Formatter' },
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

        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input type="checkbox" checked={maskPii} onChange={(e) => setMaskPii(e.target.checked)} />
          Mask sensitive digits (screenshot-safe)
        </label>
      </div>

      {tab === 'iban' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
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
            {ibanRes.valid ? '✅ Valid IBAN (MOD-97 checksum & country format passed)' : `❌ ${ibanRes.error}`}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: 'Formatted IBAN', value: maskPii ? ibanRes.masked : ibanRes.formatted },
              { label: 'Country Code', value: ibanRes.countryCode || '—' },
              { label: 'Check Digits', value: ibanRes.checkDigits || '—' },
              { label: 'BBAN', value: maskPii ? '••••' + ibanRes.bban.slice(-4) : ibanRes.bban || '—' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
              >
                <div>
                  <div className="text-[11px] text-slate-500">{row.label}</div>
                  <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">{row.value}</div>
                </div>
                <CopyButton text={row.value} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="+1 415 555 2671"
              className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
            />
            <input
              type="text"
              value={defaultCode}
              onChange={(e) => setDefaultCode(e.target.value.replace(/\D/g, '') || '1')}
              placeholder="Default code (1)"
              className="rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 font-mono text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: 'E.164 Format', value: maskPii ? phoneRes.masked : phoneRes.e164 },
              { label: 'International', value: maskPii ? phoneRes.masked : phoneRes.international },
              { label: 'Country / Prefix Guess', value: phoneRes.countryGuess },
              { label: 'Valid Length (7–15 digits)', value: phoneRes.valid ? '✅ Valid' : '⚠️ Invalid Length' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-4 py-3"
              >
                <div>
                  <div className="text-[11px] text-slate-500">{row.label}</div>
                  <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">{row.value}</div>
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
