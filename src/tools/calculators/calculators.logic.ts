export interface TransferEtaResult {
  totalSeconds: number
  formatted: string
  bytesPerSecond: number
  megabitsPerSecond: number
  estimatedArrivalIso: string
}

export const SIZE_UNITS: { id: string; label: string; bytes: number }[] = [
  { id: 'B', label: 'Bytes (B)', bytes: 1 },
  { id: 'KB', label: 'Kilobytes (KB)', bytes: 1e3 },
  { id: 'MB', label: 'Megabytes (MB)', bytes: 1e6 },
  { id: 'GB', label: 'Gigabytes (GB)', bytes: 1e9 },
  { id: 'TB', label: 'Terabytes (TB)', bytes: 1e12 },
  { id: 'KiB', label: 'Kibibytes (KiB)', bytes: 1024 },
  { id: 'MiB', label: 'Mebibytes (MiB)', bytes: 1024 ** 2 },
  { id: 'GiB', label: 'Gibibytes (GiB)', bytes: 1024 ** 3 },
]

export const SPEED_UNITS: { id: string; label: string; bytesPerSec: number }[] = [
  { id: 'Kbps', label: 'Kbps (Kilobits/s)', bytesPerSec: 1e3 / 8 },
  { id: 'Mbps', label: 'Mbps (Megabits/s)', bytesPerSec: 1e6 / 8 },
  { id: 'Gbps', label: 'Gbps (Gigabits/s)', bytesPerSec: 1e9 / 8 },
  { id: 'KB/s', label: 'KB/s (Kilobytes/s)', bytesPerSec: 1e3 },
  { id: 'MB/s', label: 'MB/s (Megabytes/s)', bytesPerSec: 1e6 },
  { id: 'GB/s', label: 'GB/s (Gigabytes/s)', bytesPerSec: 1e9 },
]

export function formatDurationSeconds(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '—'
  if (totalSeconds < 1) return `${Math.round(totalSeconds * 1000)} ms`
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const mins = Math.floor((totalSeconds % 3600) / 60)
  const secs = Math.round(totalSeconds % 60)
  const parts: string[] = []
  if (days > 0) parts.push(`${days}d`)
  if (hours > 0) parts.push(`${hours}h`)
  if (mins > 0) parts.push(`${mins}m`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`)
  return parts.join(' ')
}

export function calculateTransferEta(
  sizeValue: number,
  sizeUnitId: string,
  speedValue: number,
  speedUnitId: string,
  nowMs = Date.now(),
): TransferEtaResult {
  const sUnit = SIZE_UNITS.find((u) => u.id === sizeUnitId)
  const rUnit = SPEED_UNITS.find((u) => u.id === speedUnitId)
  if (!sUnit || !rUnit) throw new Error('Unknown size or speed unit')
  if (sizeValue < 0 || speedValue <= 0) throw new Error('Size must be >= 0 and speed > 0')

  const totalBytes = sizeValue * sUnit.bytes
  const bytesPerSecond = speedValue * rUnit.bytesPerSec
  const totalSeconds = totalBytes / bytesPerSecond

  return {
    totalSeconds,
    formatted: formatDurationSeconds(totalSeconds),
    bytesPerSecond,
    megabitsPerSecond: (bytesPerSecond * 8) / 1e6,
    estimatedArrivalIso: new Date(nowMs + totalSeconds * 1000).toISOString(),
  }
}

export function percentageOf(percent: number, total: number): number {
  return (percent / 100) * total
}

export function whatPercentIs(part: number, total: number): number {
  if (total === 0) throw new Error('Total cannot be zero')
  return (part / total) * 100
}

export function percentageChange(from: number, to: number): number {
  if (from === 0) throw new Error('Initial value cannot be zero')
  return ((to - from) / Math.abs(from)) * 100
}
