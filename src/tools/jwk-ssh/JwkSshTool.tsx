import { useEffect, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  convertJwkToPem,
  convertPemToJwk,
  inspectOpenSshPublicKey,
  type ParsedOpenSshKey,
} from './jwk-ssh.logic'

const JWK_SSH_TABS = ['jwk-pem', 'ssh'] as const

const SAMPLE_EC_JWK = `{
  "kty": "EC",
  "crv": "P-256",
  "x": "MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4",
  "y": "4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM",
  "ext": true
}`

const SAMPLE_SSH_ED25519 =
  'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl devops@secure-toolkit'

export default function JwkSshTool() {
  const [tab, setTab] = useTabParam(JWK_SSH_TABS, 'jwk-pem')

  // Tab 1: JWK <-> PEM
  const [direction, setDirection] = useState<'jwk-to-pem' | 'pem-to-jwk'>('jwk-to-pem')
  const [jwkInput, setJwkInput] = useState(SAMPLE_EC_JWK)
  const [pemInput, setPemInput] = useState('')
  const [pemAlgHint, setPemAlgHint] = useState<'EC-P256' | 'EC-P384' | 'RSA-256' | 'Ed25519'>('EC-P256')
  const [convOut, setConvOut] = useState('')
  const [thumbprint, setThumbprint] = useState('')
  const [convError, setConvError] = useState<string | null>(null)

  // Tab 2: OpenSSH key parser
  const [sshKeyInput, setSshKeyInput] = useState(SAMPLE_SSH_ED25519)
  const [sshParsed, setSshParsed] = useState<ParsedOpenSshKey | null>(null)
  const [sshError, setSshError] = useState<string | null>(null)

  useEffect(() => {
    if (tab !== 'jwk-pem') return
    let cancelled = false
    if (direction === 'jwk-to-pem') {
      convertJwkToPem(jwkInput)
        .then((res) => {
          if (!cancelled) {
            setConvOut(res.pem)
            setThumbprint(res.thumbprint)
            setConvError(null)
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setConvOut('')
            setThumbprint('')
            setConvError(err instanceof Error ? err.message : String(err))
          }
        })
    } else {
      convertPemToJwk(pemInput, pemAlgHint)
        .then((res) => {
          if (!cancelled) {
            setConvOut(JSON.stringify(res.jwk, null, 2))
            setThumbprint(res.thumbprint)
            setConvError(null)
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setConvOut('')
            setThumbprint('')
            setConvError(err instanceof Error ? err.message : String(err))
          }
        })
    }
    return () => {
      cancelled = true
    }
  }, [tab, direction, jwkInput, pemInput, pemAlgHint])

  useEffect(() => {
    if (tab !== 'ssh') return
    let cancelled = false
    inspectOpenSshPublicKey(sshKeyInput)
      .then((res) => {
        if (!cancelled) {
          setSshParsed(res)
          setSshError(null)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSshParsed(null)
          setSshError(err instanceof Error ? err.message : String(err))
        }
      })
    return () => {
      cancelled = true
    }
  }, [tab, sshKeyInput])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🔑</span>
          <span>JWK ↔ PEM &amp; OpenSSH Fingerprint Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert RSA, ECDSA, and Ed25519 keys between JWK JSON and SPKI/PKCS#8 PEM using Web Crypto, compute RFC 7638 thumbprints, and inspect OpenSSH public key fingerprints locally.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex gap-2">
          {[
            { id: 'jwk-pem', label: 'JWK ↔ PEM & RFC 7638 jkt' },
            { id: 'ssh', label: 'OpenSSH Key & SHA-256 Fingerprint' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof JWK_SSH_TABS)[number])}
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
        <button
          type="button"
          onClick={() => {
            if (tab === 'jwk-pem') {
              setDirection('jwk-to-pem')
              setJwkInput(SAMPLE_EC_JWK)
              setPemInput('')
            } else {
              setSshKeyInput(SAMPLE_SSH_ED25519)
            }
          }}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'jwk-pem' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDirection('jwk-to-pem')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  direction === 'jwk-to-pem'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                JWK → PEM
              </button>
              <button
                type="button"
                onClick={() => {
                  if (convOut && direction === 'jwk-to-pem') setPemInput(convOut)
                  setDirection('pem-to-jwk')
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  direction === 'pem-to-jwk'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                PEM → JWK
              </button>
            </div>

            {direction === 'pem-to-jwk' && (
              <select
                value={pemAlgHint}
                onChange={(e) => setPemAlgHint(e.target.value as typeof pemAlgHint)}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5 text-xs font-semibold"
              >
                <option value="EC-P256">ECDSA P-256</option>
                <option value="EC-P384">ECDSA P-384</option>
                <option value="RSA-256">RSA (PKCS#1 / RS256)</option>
                <option value="Ed25519">Ed25519</option>
              </select>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase text-slate-500">
                {direction === 'jwk-to-pem' ? 'JWK JSON Input' : 'PEM Input (SPKI / PKCS#8)'}
              </span>
              <textarea
                rows={11}
                value={direction === 'jwk-to-pem' ? jwkInput : pemInput}
                onChange={(e) => (direction === 'jwk-to-pem' ? setJwkInput(e.target.value) : setPemInput(e.target.value))}
                placeholder={direction === 'jwk-to-pem' ? '{ "kty": "EC", ... }' : '-----BEGIN PUBLIC KEY-----'}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  {direction === 'jwk-to-pem' ? 'PEM Output' : 'JWK JSON Output'}
                </span>
                {convOut && <CopyButton text={convOut} label="Copy Result" />}
              </div>
              {convError ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-600">
                  {convError}
                </div>
              ) : (
                <pre className="h-60 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                  {convOut}
                </pre>
              )}
              {thumbprint && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3.5 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-500">RFC 7638 jkt Thumbprint: </span>
                    <code className="font-mono font-bold text-emerald-600 dark:text-emerald-400 break-all">{thumbprint}</code>
                  </div>
                  <CopyButton text={thumbprint} />
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5">
          <label className="block text-xs font-bold uppercase text-slate-500">
            OpenSSH Public Key (<code>~/.ssh/id_ed25519.pub</code>, <code>id_rsa.pub</code>, <code>ecdsa</code>)
          </label>
          <textarea
            rows={4}
            value={sshKeyInput}
            onChange={(e) => setSshKeyInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3.5 font-mono text-xs"
          />

          {sshError ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600">
              {sshError}
            </div>
          ) : sshParsed ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Key Algorithm', value: sshParsed.algorithm },
                { label: 'Key Strength', value: sshParsed.keyBits ? `${sshParsed.keyBits}-bit` : 'Custom' },
                { label: 'Comment / Identity', value: sshParsed.comment },
                { label: 'SHA-256 Fingerprint', value: sshParsed.sha256Fingerprint },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3.5 space-y-1 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase text-slate-500">{card.label}</span>
                    {card.label === 'SHA-256 Fingerprint' && <CopyButton text={card.value} />}
                  </div>
                  <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 break-all">
                    {card.value}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
