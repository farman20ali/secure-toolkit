export interface BenchmarkStats {
  count: number
  sum: number
  min: number
  max: number
  mean: number
  median: number
  p95: number
  stdDev: number
  variance: number
}

export function computeBenchmarkStats(samples: number[]): BenchmarkStats | null {
  const clean = samples.filter((n) => Number.isFinite(n))
  if (clean.length === 0) return null

  const sorted = [...clean].sort((a, b) => a - b)
  const count = sorted.length
  const sum = sorted.reduce((acc, v) => acc + v, 0)
  const mean = sum / count
  const min = sorted[0]!
  const max = sorted[count - 1]!
  const mid = Math.floor(count / 2)
  const median = count % 2 === 0 ? (sorted[mid - 1]! + sorted[mid]!) / 2 : sorted[mid]!
  const p95Idx = Math.min(count - 1, Math.ceil(0.95 * count) - 1)
  const p95 = sorted[p95Idx]!
  const variance = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / count
  const stdDev = Math.sqrt(variance)

  return { count, sum, min, max, mean, median, p95, stdDev, variance }
}

export function formatStopwatchMs(ms: number): string {
  const safe = Math.max(0, ms)
  const hours = Math.floor(safe / 3600000)
  const mins = Math.floor((safe % 3600000) / 60000)
  const secs = Math.floor((safe % 60000) / 1000)
  const millis = Math.floor(safe % 1000)
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(millis).padStart(3, '0')}`
}
