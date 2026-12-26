import { describe, expect, it } from 'vitest'
import emojisData from '../../data/emojis.json'
import mathSymbolsData from '../../data/math-keyboard-symbols.json'
import { computeTextStats, generateLoremIpsum, obfuscateString, redactSensitivePii } from './text-inspector.logic'
import { calculateTransferEta, percentageChange, percentageOf, whatPercentIs } from '../calculators/calculators.logic'
import { computeBenchmarkStats } from '../chronometer/chronometer.logic'

describe('text-inspector, calculators, and chronometer logic', () => {
  it('computes text stats and redacts PII safely', () => {
    const stats = computeTextStats('Hello world.\nSecond line!')
    expect(stats.words).toBe(4)
    expect(stats.lines).toBe(2)
    expect(stats.shannonEntropyBitsPerChar).toBeGreaterThan(0)

    const pii = redactSensitivePii('Contact alice@example.com from 192.168.1.44')
    expect(pii.findingsCount).toBe(2)
    expect(pii.redacted).not.toContain('alice@example.com')
    expect(pii.redacted).toContain('192.*.*.44')
    expect(obfuscateString('secret1234', 2, 2)).toBe('se******34')
    expect(generateLoremIpsum(2, 12)).toContain('Lorem ipsum')

    // Large text path & emoji JSON LOV integrity
    const large = 'alpha beta gamma '.repeat(500) // 8500 chars
    const largeStats = computeTextStats(large)
    expect(largeStats.words).toBe(1500)
    const maskedLarge = obfuscateString(large, 4, 4)
    expect(maskedLarge.length).toBe(large.length)
    expect(maskedLarge.startsWith('alph')).toBe(true)
    expect(maskedLarge.endsWith('mma ')).toBe(true)

    expect(emojisData.length).toBeGreaterThanOrEqual(80)
    for (const item of emojisData) {
      expect(item.char.length).toBeGreaterThan(0)
      expect(item.ascii.length).toBeGreaterThan(0)
      expect(item.codePoint.startsWith('U+')).toBe(true)
      expect(item.htmlEntity.startsWith('&')).toBe(true)
    }

    expect(mathSymbolsData.length).toBeGreaterThanOrEqual(80)
    expect(mathSymbolsData.some((s) => s.char === '∑')).toBe(true)
  })

  it('computes percentages, ETA, and benchmark stats', () => {
    expect(percentageOf(25, 200)).toBe(50)
    expect(whatPercentIs(50, 200)).toBe(25)
    expect(percentageChange(100, 125)).toBe(25)
    const eta = calculateTransferEta(1, 'GB', 100, 'Mbps', 0)
    expect(eta.totalSeconds).toBeCloseTo(80)
    const bench = computeBenchmarkStats([10, 20, 30, 40, 50])
    expect(bench?.mean).toBe(30)
    expect(bench?.median).toBe(30)
    expect(bench?.p90).toBe(50)
    expect(bench?.p99).toBe(50)
    expect(bench?.cvPercent).toBeGreaterThan(0)
  })
})
