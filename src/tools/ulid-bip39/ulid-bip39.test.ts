import { describe, expect, it } from 'vitest'
import {
  decodeUlidTimestamp,
  deriveBip39SeedHex,
  generateBip39Phrase,
  generateUlid,
  verifyBip39Phrase,
} from './ulid-bip39.logic'

describe('ulid-bip39.logic', () => {
  it('generates and decodes ULID timestamps', () => {
    const fixedTs = 1700000000000
    const ulid = generateUlid(fixedTs)
    expect(ulid).toHaveLength(26)
    const decoded = decodeUlidTimestamp(ulid)
    expect(decoded.valid).toBe(true)
    expect(decoded.timestampMs).toBe(fixedTs)
  })

  it('generates, validates, and derives seeds for official BIP39 mnemonics', async () => {
    const phrase = generateBip39Phrase(128)
    expect(phrase.split(' ')).toHaveLength(12)
    const check = verifyBip39Phrase(phrase)
    expect(check.valid).toBe(true)
    expect(check.entropyHex).toHaveLength(32)
    const seed = await deriveBip39SeedHex(phrase, 'test')
    expect(seed).toHaveLength(128)
  })
})
