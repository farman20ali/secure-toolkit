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

export interface ChmodConditionDetail {
  role: 'Owner (User)' | 'Group' | 'Others (Public)' | 'Special Bits'
  bits: string
  accessText: string
  explanation: string
}

export interface ChmodConditionsExplanation {
  octal: string
  symbolic: string
  summary: string
  conditions: ChmodConditionDetail[]
}

/**
 * Parses a 9-character (`rwxr-xr-x`) or 10-character (`-rwxr-xr-x`, `drwxr-xr-x`,
 * including `s`/`S`/`t`/`T` special bits) symbolic chmod string into a `ChmodMatrix`.
 */
export function chmodSymbolicToMatrix(symbolic: string): ChmodMatrix {
  const cleaned = symbolic.trim()
  const perms = cleaned.length === 10 && /^[dlcbps-]/i.test(cleaned) ? cleaned.slice(1) : cleaned
  if (perms.length !== 9) {
    throw new Error('Symbolic mode must be 9 chars (e.g. rwxr-xr-x) or 10 chars with leading file type (e.g. -rwxr-xr-x).')
  }

  const uR = perms[0]!.toLowerCase()
  const uW = perms[1]!.toLowerCase()
  const uX = perms[2]!
  const gR = perms[3]!.toLowerCase()
  const gW = perms[4]!.toLowerCase()
  const gX = perms[5]!
  const oR = perms[6]!.toLowerCase()
  const oW = perms[7]!.toLowerCase()
  const oX = perms[8]!

  if (!/[r-]/.test(uR) || !/[w-]/.test(uW) || !/[xsS-]/.test(uX)) {
    throw new Error('Invalid owner triplet in symbolic chmod string.')
  }
  if (!/[r-]/.test(gR) || !/[w-]/.test(gW) || !/[xsS-]/.test(gX)) {
    throw new Error('Invalid group triplet in symbolic chmod string.')
  }
  if (!/[r-]/.test(oR) || !/[w-]/.test(oW) || !/[xtT-]/.test(oX)) {
    throw new Error('Invalid others triplet in symbolic chmod string.')
  }

  return {
    special: {
      setuid: uX === 's' || uX === 'S',
      setgid: gX === 's' || gX === 'S',
      sticky: oX === 't' || oX === 'T',
    },
    owner: {
      read: uR === 'r',
      write: uW === 'w',
      execute: uX === 'x' || uX === 's',
    },
    group: {
      read: gR === 'r',
      write: gW === 'w',
      execute: gX === 'x' || gX === 's',
    },
    others: {
      read: oR === 'r',
      write: oW === 'w',
      execute: oX === 'x' || oX === 't',
    },
  }
}

function describeTripletAccess(t: { read: boolean; write: boolean; execute: boolean }): string {
  const parts: string[] = []
  if (t.read) parts.push('Read')
  if (t.write) parts.push('Write')
  if (t.execute) parts.push('Execute / Traverse')
  return parts.length > 0 ? parts.join(', ') : 'No access (---)'
}

function tripletBits(t: { read: boolean; write: boolean; execute: boolean }, specialChar?: 's' | 'S' | 't' | 'T'): string {
  return `${t.read ? 'r' : '-'}${t.write ? 'w' : '-'}${specialChar ?? (t.execute ? 'x' : '-')}`
}

/**
 * Translates a chmod matrix (from octal code or symbolic mode) into plain-English
 * access conditions and behavioral explanations per role.
 */
export function explainChmodConditions(m: ChmodMatrix): ChmodConditionsExplanation {
  const octal = chmodMatrixToOctal(m)
  const symbolic = chmodMatrixToSymbolic(m)

  const uSpecial = m.special.setuid ? (m.owner.execute ? 's' : 'S') : undefined
  const gSpecial = m.special.setgid ? (m.group.execute ? 's' : 'S') : undefined
  const oSpecial = m.special.sticky ? (m.others.execute ? 't' : 'T') : undefined

  const ownerExplanation = [
    m.owner.read ? 'can read file contents or list directory entries' : 'cannot read contents',
    m.owner.write ? 'can modify, rename, or delete contents' : 'cannot modify file',
    m.owner.execute ? 'can run as a program or cd into the directory' : 'cannot execute or traverse',
  ].join('; ')

  const groupExplanation = [
    m.group.read ? 'group members can read or list' : 'group members cannot read',
    m.group.write ? 'group members can edit or write' : 'group members cannot edit',
    m.group.execute ? 'group members can execute or enter directory' : 'group members cannot execute',
  ].join('; ')

  const othersExplanation = [
    m.others.read ? 'any local user/service can read' : 'public users cannot read',
    m.others.write ? 'ANY local user can overwrite or tamper with this file' : 'public users cannot modify',
    m.others.execute ? 'any local user can run or traverse' : 'public users cannot execute',
  ].join('; ')

  const specialFlags: string[] = []
  if (m.special.setuid) specialFlags.push('SUID (4000): executes with file owner privileges')
  if (m.special.setgid) specialFlags.push('SGID (2000): executes with group identity or inherits directory group')
  if (m.special.sticky) specialFlags.push('Sticky Bit (1000): only file/dir owner or root may delete items inside directory')

  const specialBits = `${m.special.setuid ? 4 : 0}/${m.special.setgid ? 2 : 0}/${m.special.sticky ? 1 : 0}`

  const summary =
    `Mode ${octal} (${symbolic}): Owner has ${describeTripletAccess(m.owner).toLowerCase()}; ` +
    `Group has ${describeTripletAccess(m.group).toLowerCase()}; ` +
    `Others have ${describeTripletAccess(m.others).toLowerCase()}.` +
    (specialFlags.length > 0 ? ` Special flags active: ${specialFlags.join(' • ')}.` : '')

  return {
    octal,
    symbolic,
    summary,
    conditions: [
      {
        role: 'Owner (User)',
        bits: tripletBits(m.owner, uSpecial),
        accessText: describeTripletAccess(m.owner),
        explanation: `File owner ${ownerExplanation}.`,
      },
      {
        role: 'Group',
        bits: tripletBits(m.group, gSpecial),
        accessText: describeTripletAccess(m.group),
        explanation: `Users in the owning group ${groupExplanation}.`,
      },
      {
        role: 'Others (Public)',
        bits: tripletBits(m.others, oSpecial),
        accessText: describeTripletAccess(m.others),
        explanation: `All other local accounts: ${othersExplanation}.`,
      },
      {
        role: 'Special Bits',
        bits: specialBits,
        accessText: specialFlags.length > 0 ? `${specialFlags.length} active` : 'None (0)',
        explanation:
          specialFlags.length > 0
            ? specialFlags.join('. ') + '.'
            : 'Standard execution/deletion rules apply (no SUID, SGID, or Sticky bit).',
      },
    ],
  }
}

export const WELL_KNOWN_PORTS: Record<number, string> = {
  20: 'FTP Data',
  21: 'FTP Control',
  22: 'SSH / SFTP / SCP',
  23: 'Telnet (Insecure)',
  25: 'SMTP Mail Relay',
  53: 'DNS (UDP/TCP)',
  67: 'DHCP Server',
  68: 'DHCP Client',
  69: 'TFTP (Trivial FTP)',
  80: 'HTTP Web',
  88: 'Kerberos Auth',
  110: 'POP3',
  111: 'RPCbind / Portmapper',
  119: 'NNTP',
  123: 'NTP Time Sync',
  135: 'MS RPC',
  137: 'NetBIOS Name Service',
  138: 'NetBIOS Datagram',
  139: 'NetBIOS Session / SMB',
  143: 'IMAP',
  161: 'SNMP Polling',
  162: 'SNMP Trap',
  179: 'BGP Routing',
  389: 'LDAP',
  443: 'HTTPS / TLS / HTTP3',
  445: 'SMB / CIFS',
  465: 'SMTPS (Implicit TLS)',
  500: 'IKE / IPsec VPN',
  514: 'Syslog (UDP)',
  587: 'SMTP Submission (STARTTLS)',
  636: 'LDAPS (TLS)',
  873: 'rsync',
  993: 'IMAPS (TLS)',
  995: 'POP3S (TLS)',
  1080: 'SOCKS4/SOCKS5 Proxy',
  1194: 'OpenVPN',
  1433: 'Microsoft SQL Server',
  1521: 'Oracle Database',
  1883: 'MQTT IoT Broker',
  2049: 'NFS Network File System',
  2181: 'Apache ZooKeeper',
  2375: 'Docker Daemon (Plaintext - Risk)',
  2376: 'Docker Daemon (TLS)',
  2379: 'etcd Client',
  2380: 'etcd Peer',
  3000: 'Dev App / Grafana Default',
  3306: 'MySQL / MariaDB',
  3389: 'RDP Remote Desktop',
  4222: 'NATS Messaging',
  4369: 'Erlang Port Mapper (RabbitMQ)',
  5000: 'Flask / Docker Registry',
  5173: 'Vite Dev Server',
  5432: 'PostgreSQL',
  5672: 'AMQP (RabbitMQ)',
  5900: 'VNC Remote Screen',
  6379: 'Redis',
  6443: 'Kubernetes API Server',
  7474: 'Neo4j HTTP',
  8000: 'Dev HTTP Alt / Django',
  8080: 'HTTP Proxy / Tomcat / Alt Web',
  8081: 'HTTP Admin / Nexus',
  8443: 'HTTPS Alt / Admin Console',
  8883: 'MQTT over TLS',
  9000: 'SonarQube / MinIO / PHP-FPM',
  9090: 'Prometheus Metrics',
  9092: 'Apache Kafka',
  9200: 'Elasticsearch / OpenSearch HTTP',
  9300: 'Elasticsearch Node Transport',
  9418: 'Git Protocol',
  11211: 'Memcached',
  15672: 'RabbitMQ Management UI',
  27017: 'MongoDB',
  51820: 'WireGuard VPN (UDP)',
}

export function generateRandomEphemeralPort(min = 1024, max = 65535): number {
  return min + getRandomInt(max - min + 1)
}
