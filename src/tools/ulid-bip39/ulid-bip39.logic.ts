import {
  generateMnemonic,
  mnemonicToEntropy,
  mnemonicToSeedWebcrypto,
  validateMnemonic,
} from '@scure/bip39'
import { wordlist as englishWordlist } from '@scure/bip39/wordlists/english.js'
import { getRandomInt } from '../../lib/secureRandom'

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

function encodeTime(nowMs: number, len = 10): string {
  let mod = nowMs
  let str = ''
  for (let i = len; i > 0; i--) {
    const rem = mod % 32
    str = CROCKFORD[rem]! + str
    mod = (mod - rem) / 32
  }
  return str
}

function encodeRandom(len = 16): string {
  let str = ''
  for (let i = 0; i < len; i++) {
    str += CROCKFORD[getRandomInt(32)]!
  }
  return str
}

export function generateUlid(timestampMs = Date.now()): string {
  return encodeTime(timestampMs, 10) + encodeRandom(16)
}

export function decodeUlidTimestamp(ulid: string): { valid: boolean; timestampMs?: number; iso?: string } {
  const clean = ulid.trim().toUpperCase()
  if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(clean)) return { valid: false }
  const timePart = clean.slice(0, 10)
  let ms = 0
  for (const ch of timePart) {
    const idx = CROCKFORD.indexOf(ch)
    if (idx === -1) return { valid: false }
    ms = ms * 32 + idx
  }
  return { valid: true, timestampMs: ms, iso: new Date(ms).toISOString() }
}

export function generateBip39Phrase(strength: 128 | 160 | 192 | 224 | 256 = 128): string {
  return generateMnemonic(englishWordlist, strength)
}

export function verifyBip39Phrase(phrase: string): {
  valid: boolean
  wordCount: number
  entropyHex?: string
} {
  const normalized = phrase.trim().toLowerCase().replace(/\s+/g, ' ')
  const wordCount = normalized ? normalized.split(' ').length : 0
  const valid = validateMnemonic(normalized, englishWordlist)
  if (!valid) return { valid: false, wordCount }
  const entropy = mnemonicToEntropy(normalized, englishWordlist)
  const entropyHex = Array.from(entropy)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return { valid: true, wordCount, entropyHex }
}

export async function deriveBip39SeedHex(phrase: string, passphrase = ''): Promise<string> {
  const normalized = phrase.trim().toLowerCase().replace(/\s+/g, ' ')
  const seed = await mnemonicToSeedWebcrypto(normalized, passphrase)
  return Array.from(seed)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
