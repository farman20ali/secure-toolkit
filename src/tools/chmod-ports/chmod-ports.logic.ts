import { getRandomInt } from '../../lib/secureRandom'

export interface ChmodMatrix {
  owner: { read: boolean; write: boolean; execute: boolean }
  group: { read: boolean; write: boolean; execute: boolean }
  others: { read: boolean; write: boolean; execute: boolean }
  special: { setuid: boolean; setgid: boolean; sticky: boolean }
}

export function chmodMatrixToOctal(m: ChmodMatrix): string {
  const calc = (p: { read: boolean; write: boolean; execute: boolean }) =>
    (p.read ? 4 : 0) + (p.write ? 2 : 0) + (p.execute ? 1 : 0)
  const sp = (m.special.setuid ? 4 : 0) + (m.special.setgid ? 2 : 0) + (m.special.sticky ? 1 : 0)
  const core = `${calc(m.owner)}${calc(m.group)}${calc(m.others)}`
  return sp > 0 ? `${sp}${core}` : core
}

export function chmodOctalToMatrix(octal: string): ChmodMatrix {
  const clean = octal.trim()
  if (!/^[0-7]{3,4}$/.test(clean)) throw new Error('Octal permission must be 3 or 4 digits (0–7)')
  const padded = clean.length === 3 ? `0${clean}` : clean
  const [sp, o, g, ot] = padded.split('').map((d) => parseInt(d, 8)) as [number, number, number, number]

  const parseTriad = (n: number) => ({
    read: Boolean(n & 4),
    write: Boolean(n & 2),
    execute: Boolean(n & 1),
  })

  return {
    owner: parseTriad(o),
    group: parseTriad(g),
    others: parseTriad(ot),
    special: {
      setuid: Boolean(sp & 4),
      setgid: Boolean(sp & 2),
      sticky: Boolean(sp & 1),
    },
  }
}

export function chmodMatrixToSymbolic(m: ChmodMatrix): string {
  const triad = (p: { read: boolean; write: boolean; execute: boolean }, specialBit: boolean, specialChar: string) => {
    const r = p.read ? 'r' : '-'
    const w = p.write ? 'w' : '-'
    const x = specialBit ? (p.execute ? specialChar.toLowerCase() : specialChar.toUpperCase()) : p.execute ? 'x' : '-'
    return `${r}${w}${x}`
  }
  return (
    triad(m.owner, m.special.setuid, 's') +
    triad(m.group, m.special.setgid, 's') +
    triad(m.others, m.special.sticky, 't')
  )
}

export function auditChmodSecurity(m: ChmodMatrix): { level: 'danger' | 'warning' | 'ok'; message: string }[] {
  const warnings: { level: 'danger' | 'warning' | 'ok'; message: string }[] = []
  if (m.others.write && m.others.execute && m.others.read) {
    warnings.push({ level: 'danger', message: 'World-readable, writable, and executable (777) exposes files to any local user.' })
  } else if (m.others.write) {
    warnings.push({ level: 'danger', message: 'Others have write access (o+w). Any local account can tamper with this file.' })
  }
  if (m.special.setuid) {
    warnings.push({ level: 'warning', message: 'SUID bit enabled — binary runs with owner (often root) privileges.' })
  }
  if (m.special.setgid) {
    warnings.push({ level: 'warning', message: 'SGID bit enabled — executes with group privileges.' })
  }
  if (warnings.length === 0) {
    warnings.push({ level: 'ok', message: 'No world-writable or elevated privilege flags detected.' })
  }
  return warnings
}

export const WELL_KNOWN_PORTS: Record<number, string> = {
  20: 'FTP Data', 21: 'FTP Control', 22: 'SSH / SFTP', 23: 'Telnet (Insecure)', 25: 'SMTP',
  53: 'DNS', 80: 'HTTP', 110: 'POP3', 143: 'IMAP', 443: 'HTTPS', 465: 'SMTPS (TLS)',
  587: 'SMTP Submission (STARTTLS)', 636: 'LDAPS', 993: 'IMAPS', 1433: 'MSSQL', 3306: 'MySQL',
  3389: 'RDP', 5432: 'PostgreSQL', 6379: 'Redis', 8080: 'HTTP Alt', 8443: 'HTTPS Alt', 27017: 'MongoDB',
}

export function generateRandomEphemeralPort(min = 1024, max = 65535): number {
  return min + getRandomInt(max - min + 1)
}
