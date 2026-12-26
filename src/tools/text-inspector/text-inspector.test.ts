import { describe, expect, it } from 'vitest'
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
  })
})
