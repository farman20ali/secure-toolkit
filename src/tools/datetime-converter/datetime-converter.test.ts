import { describe, expect, it } from 'vitest'
import {
  calculateDateDifference,
  formatLocalDateTimeInput,
  parseFlexibleDate,
} from './datetime-converter.logic'

describe('datetime-converter logic', () => {
  it('formats local date-time as yyyy-MM-dd HH:mm:ss and parses it back identically', () => {
    const sample = new Date(2026, 11, 31, 9, 5, 7)
    const formatted = formatLocalDateTimeInput(sample)
    expect(formatted).toBe('2026-12-31 09:05:07')

    const parsed = parseFlexibleDate(formatted)
    expect(parsed.valid).toBe(true)
    expect(parsed.date?.getFullYear()).toBe(2026)
    expect(parsed.date?.getMonth()).toBe(11)
    expect(parsed.date?.getDate()).toBe(31)
    expect(parsed.date?.getHours()).toBe(9)
    expect(parsed.date?.getMinutes()).toBe(5)
    expect(parsed.date?.getSeconds()).toBe(7)
  })

  it('rejects out-of-range calendar dates like Feb 30', () => {
    const parsed = parseFlexibleDate('2026-02-30 10:00:00')
    expect(parsed.valid).toBe(false)
  })

  it('calculates years, days, hours, minutes, and seconds difference accurately', () => {
    const base = new Date(2024, 0, 1, 0, 0, 0)
    const target = new Date(2026, 0, 6, 3, 15, 45)
    const diff = calculateDateDifference(base, target)

    expect(diff.direction).toBe('after')
    expect(diff.years).toBe(2)
    expect(diff.days).toBe(5)
    expect(diff.hours).toBe(3)
    expect(diff.minutes).toBe(15)
    expect(diff.seconds).toBe(45)
    expect(diff.summary).toBe('2y 5d 3h 15m 45s')
    expect(diff.totalSeconds).toBe(Math.floor((target.getTime() - base.getTime()) / 1000))
    expect(Number(diff.totalMinutes)).toBeGreaterThan(1000000)
  })

  it('handles target before base and identical dates', () => {
    const base = new Date(2026, 5, 10, 12, 0, 30)
    const earlier = new Date(2025, 5, 10, 12, 0, 0)
    const beforeDiff = calculateDateDifference(base, earlier)

    expect(beforeDiff.direction).toBe('before')
    expect(beforeDiff.years).toBe(1)
    expect(beforeDiff.days).toBe(0)
    expect(beforeDiff.hours).toBe(0)
    expect(beforeDiff.minutes).toBe(0)
    expect(beforeDiff.seconds).toBe(30)

    const sameDiff = calculateDateDifference(base, new Date(base.getTime()))
    expect(sameDiff.direction).toBe('same')
    expect(sameDiff.totalSeconds).toBe(0)
    expect(sameDiff.summary).toBe('0y 0d 0h 0m 0s')
  })
})
