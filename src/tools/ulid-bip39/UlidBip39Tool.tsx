import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  decodeUlidTimestamp,
  deriveBip39SeedHex,
  generateBip39Phrase,
  generateUlid,
  verifyBip39Phrase,
} from './ulid-bip39.logic'

const ULID_BIP39_TABS = ['ulid', 'bip39'] as const

export default function UlidBip39Tool() {
  const [tab, setTab] = useTabParam(ULID_BIP39_TABS, 'ulid')

  // ULID
  const [ulidCount, setUlidCount] = useState(5)
  const [ulids, setUlids] = useState<string[]>(() => Array.from({ length: 5 }, () => generateUlid()))
  const [inspectUlid, setInspectUlid] = useState(() => ulids[0] ?? generateUlid())

  // BIP39
  const [strength, setStrength] = useState<128 | 160 | 192 | 224 | 256>(128)
  const [mnemonic, setMnemonic] = useState(() => generateBip39Phrase(128))
  const [passphrase, setPassphrase] = useState('')
  const [seedHex, setSeedHex] = useState('')

  const ulidInfo = useMemo(() => decodeUlidTimestamp(inspectUlid), [inspectUlid])
  const bip39Check = useMemo(() => verifyBip39Phrase(mnemonic), [mnemonic])

  const handleDeriveSeed = async () => {
    if (!bip39Check.valid) return
    const hex = await deriveBip39SeedHex(mnemonic, passphrase)
    setSeedHex(hex)
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🌱</span>
          <span>ULID &amp; BIP39 Mnemonic Generator</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Generate lexicographically sortable ULIDs with timestamp extraction, and BIP-0039 cryptographic mnemonic seed phrases locally.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
        <div className="flex gap-4">
          {[
            { id: 'ulid', label: 'ULID Generator & Decoder' },
            { id: 'bip39', label: 'BIP39 Mnemonic & Seed Studio' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as 'ulid' | 'bip39')}
              className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition ${
                tab === t.id
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            if (tab === 'ulid') {
              const fresh = Array.from({ length: 5 }, () => generateUlid())
              setUlidCount(5)
              setUlids(fresh)
              setInspectUlid(fresh[0]!)
            } else {
              setStrength(128)
              setMnemonic(generateBip39Phrase(128))
              setPassphrase('')
              setSeedHex('')
            }
          }}
          className="mb-2 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset {tab === 'ulid' ? 'ULIDs' : 'Mnemonic'}
        </button>
      </div>

      {tab === 'ulid' ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <label className="font-semibold">Quantity:</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={ulidCount}
                  onChange={(e) => setUlidCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                  className="w-20 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1 font-mono"
                />
              </div>
              <div className="flex gap-2">
                <CopyButton text={ulids.join('\n')} label="Copy All" />
                <button
                  type="button"
                  onClick={() => setUlids(Array.from({ length: ulidCount }, () => generateUlid()))}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
                >
                  Regenerate
                </button>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-sm space-y-1.5">
              {ulids.map((u, idx) => (
                <div key={`${u}-${idx}`} className="flex items-center justify-between">
                  <span className="text-emerald-600 dark:text-emerald-400">{u}</span>
                  <CopyButton text={u} label="Copy" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <label className="block text-xs font-bold uppercase text-slate-500">Decode ULID Timestamp</label>
            <input
              type="text"
              value={inspectUlid}
              onChange={(e) => setInspectUlid(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2 font-mono text-sm uppercase"
            />
            <div className="text-xs font-mono">
              {ulidInfo.valid ? (
                <span className="text-emerald-600 dark:text-emerald-400">
                  ✅ Timestamp: {ulidInfo.iso} ({ulidInfo.timestampMs} ms)
                </span>
              ) : (
                <span className="text-red-500">❌ Invalid 26-char Crockford Base32 ULID</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
            🔐 <strong>Security Warning:</strong> Never use web-generated mnemonics on shared machines for high-value wallets unless offline/air-gapped. Everything here runs strictly in local memory via Web Crypto.
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <label className="font-semibold">Entropy / Words:</label>
                <select
                  value={strength}
                  onChange={(e) => {
                    const s = Number(e.target.value) as 128 | 160 | 192 | 224 | 256
                    setStrength(s)
                    setMnemonic(generateBip39Phrase(s))
                    setSeedHex('')
                  }}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5"
                >
                  <option value={128}>128-bit (12 words)</option>
                  <option value={160}>160-bit (15 words)</option>
                  <option value={192}>192-bit (18 words)</option>
                  <option value={224}>224-bit (21 words)</option>
                  <option value={256}>256-bit (24 words)</option>
                </select>
              </div>
              <div className="flex gap-2">
                <CopyButton text={mnemonic} label="Copy Phrase" />
                <button
                  type="button"
                  onClick={() => {
                    setMnemonic(generateBip39Phrase(strength))
                    setSeedHex('')
                  }}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
                >
                  Generate New Phrase
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={mnemonic}
              onChange={(e) => {
                setMnemonic(e.target.value)
                setSeedHex('')
              }}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3.5 font-mono text-sm"
            />

            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                bip39Check.valid
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
              }`}
            >
              {bip39Check.valid
                ? `✅ Valid BIP39 Checksum (${bip39Check.wordCount} words) — Entropy: ${bip39Check.entropyHex}`
                : `❌ Invalid BIP39 phrase or checksum (${bip39Check.wordCount} words)`}
            </div>

            <div className="flex flex-wrap gap-2 items-center pt-2">
              <input
                type="text"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Optional BIP39 passphrase..."
                className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={handleDeriveSeed}
                disabled={!bip39Check.valid}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                Derive 512-bit Seed
              </button>
            </div>

            {seedHex && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">BIP39 512-bit Seed (Hex)</span>
                  <CopyButton text={seedHex} />
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">
                  {seedHex}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
