import { getRandomInt } from '../../lib/secureRandom'

export function parseIpv4ToInt(ip: string): number {
  const parts = ip.trim().split('.')
  if (parts.length !== 4) throw new Error('IPv4 must have 4 octets')
  let val = 0
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) throw new Error(`Invalid octet "${p}"`)
    const n = Number(p)
    if (n < 0 || n > 255) throw new Error(`Octet out of range: ${n}`)
    val = (val * 256) + n
  }
  return val >>> 0
}

export function intToIpv4(num: number): string {
  const u = num >>> 0
  return [(u >>> 24) & 255, (u >>> 16) & 255, (u >>> 8) & 255, u & 255].join('.')
}

export interface SubnetInfo {
  cidr: string
  networkAddress: string
  broadcastAddress: string
  subnetMask: string
  wildcardMask: string
  firstHost: string
  lastHost: string
  totalAddresses: number
  usableHosts: number
  ipClass: string
  isPrivate: boolean
}

export function calculateIpv4Subnet(cidrInput: string): SubnetInfo {
  const [ipPart, prefixPart] = cidrInput.trim().split('/')
  if (!ipPart || prefixPart === undefined) throw new Error('Expected CIDR notation like 192.168.1.0/24')
  const prefix = Number(prefixPart)
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error('CIDR prefix must be 0..32')

  const ipInt = parseIpv4ToInt(ipPart)
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0
  const wildcard = (~mask) >>> 0
  const network = (ipInt & mask) >>> 0
  const broadcast = (network | wildcard) >>> 0
  const totalAddresses = 2 ** (32 - prefix)
  const usableHosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.max(0, totalAddresses - 2)
  const firstHost = prefix >= 31 ? intToIpv4(network) : intToIpv4(network + 1)
  const lastHost = prefix >= 31 ? intToIpv4(broadcast) : intToIpv4(broadcast - 1)

  const firstOctet = (ipInt >>> 24) & 255
  const secondOctet = (ipInt >>> 16) & 255
  const ipClass =
    firstOctet < 128 ? 'A' : firstOctet < 192 ? 'B' : firstOctet < 224 ? 'C' : firstOctet < 240 ? 'D (Multicast)' : 'E'
  const isPrivate =
    firstOctet === 10 ||
    (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) ||
    (firstOctet === 192 && secondOctet === 168) ||
    firstOctet === 127

  return {
    cidr: `${intToIpv4(network)}/${prefix}`,
    networkAddress: intToIpv4(network),
    broadcastAddress: intToIpv4(broadcast),
    subnetMask: intToIpv4(mask),
    wildcardMask: intToIpv4(wildcard),
    firstHost,
    lastHost,
    totalAddresses,
    usableHosts,
    ipClass,
    isPrivate,
  }
}

export function convertIpv4Formats(ip: string): {
  dotted: string
  decimal: string
  hex: string
  binary: string
  ipv6Mapped: string
} {
  const num = parseIpv4ToInt(ip)
  const octets = [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255]
  const hexOctets = octets.map((o) => o.toString(16).padStart(2, '0').toUpperCase())
  return {
    dotted: intToIpv4(num),
    decimal: String(num),
    hex: `0x${hexOctets.join('')}`,
    binary: octets.map((o) => o.toString(2).padStart(8, '0')).join('.'),
    ipv6Mapped: `::ffff:${hexOctets[0]}${hexOctets[1]}:${hexOctets[2]}${hexOctets[3]}`.toLowerCase(),
  }
}

export function expandIpv4Range(startIp: string, endIp: string, limit = 1024): { ips: string[]; truncated: boolean } {
  const start = parseIpv4ToInt(startIp)
  const end = parseIpv4ToInt(endIp)
  if (end < start) throw new Error('End IP must be >= Start IP')
  const count = end - start + 1
  const truncated = count > limit
  const maxIter = Math.min(count, limit)
  const ips: string[] = []
  for (let i = 0; i < maxIter; i++) {
    ips.push(intToIpv4(start + i))
  }
  return { ips, truncated }
}

export function generateIpv6Ula(): { prefixCidr: string; firstSubnet: string; sampleAddress: string } {
  const bytes = new Uint8Array(5)
  crypto.getRandomValues(bytes)
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
  const prefix = `fd${hex.slice(0, 2)}:${hex.slice(2, 6)}:${hex.slice(6, 10)}`
  return {
    prefixCidr: `${prefix}::/48`,
    firstSubnet: `${prefix}:0001::/64`,
    sampleAddress: `${prefix}:0001::1`,
  }
}

export function generateMacAddress(separator: ':' | '-' | '.' = ':', uppercase = true): string {
  const bytes = new Uint8Array(6)
  for (let i = 0; i < 6; i++) bytes[i] = getRandomInt(256)
  // Set locally administered bit (0x02), clear multicast bit (0x01)
  bytes[0] = (bytes[0]! & 0xfe) | 0x02
  const hexParts = Array.from(bytes).map((b) => {
    const h = b.toString(16).padStart(2, '0')
    return uppercase ? h.toUpperCase() : h
  })
  if (separator === '.') {
    return `${hexParts[0]}${hexParts[1]}.${hexParts[2]}${hexParts[3]}.${hexParts[4]}${hexParts[5]}`
  }
  return hexParts.join(separator)
}

const OFFLINE_OUI_DB: Record<string, string> = {
  '00:0C:29': 'VMware, Inc.',
  '00:50:56': 'VMware, Inc.',
  '08:00:27': 'Oracle VirtualBox',
  '52:54:00': 'QEMU / KVM Virtual NIC',
  '00:15:5D': 'Microsoft Hyper-V',
  'B8:27:EB': 'Raspberry Pi Foundation',
  'DC:A6:32': 'Raspberry Pi Trading Ltd',
  'E4:5F:01': 'Raspberry Pi Trading Ltd',
  '3C:22:FB': 'Apple, Inc.',
  'A4:83:E7': 'Apple, Inc.',
  'F0:18:98': 'Apple, Inc.',
  'D8:BB:C1': 'Micro-Star INTL (MSI)',
  '00:1A:11': 'Google, Inc.',
  '3C:5A:B4': 'Google, Inc.',
  '00:1B:21': 'Intel Corporate',
  '00:1E:67': 'Intel Corporate',
  'F4:6D:04': 'ASUSTek COMPUTER INC.',
  '18:C0:4D': 'GIGA-BYTE TECHNOLOGY CO.,LTD.',
  '00:E0:4C': 'REALTEK SEMICONDUCTOR CORP.',
  '74:DA:38': 'Edimax Technology Co. Ltd.',
  'C8:3A:35': 'Tenda Technology Co.,Ltd.',
  '00:09:0F': 'Fortinet, Inc.',
  '00:1C:73': 'Arista Networks',
  '00:1E:13': 'Cisco Systems, Inc.',
  '00:26:CB': 'Cisco Systems, Inc.',
  '00:14:22': 'Dell Inc.',
  '28:F1:0E': 'Dell Inc.',
  '3C:D9:2B': 'Hewlett Packard',
  '94:57:A5': 'Hewlett Packard Enterprise',
  '28:D2:44': 'Lenovo',
  '98:FA:9B': 'LCFC / Lenovo',
  '24:0A:C4': 'Espressif Inc. (ESP32)',
  '30:AE:A4': 'Espressif Inc. (ESP32)',
  'FC:EC:DA': 'Ubiquiti Inc.',
  '74:83:C2': 'Ubiquiti Inc.',
  'B4:FB:E4': 'Ubiquiti Inc.',
  '50:C7:BF': 'TP-Link Corporation Limited',
  'D8:0D:17': 'TP-Link Corporation Limited',
  '28:C6:8E': 'NETGEAR',
  '00:11:32': 'Synology Incorporated',
  '00:17:88': 'Philips Hue / Signify',
  'F0:9F:C2': 'Ubiquiti Networks Inc.',
  '04:D9:F5': 'ASUSTek COMPUTER INC.',
  '00:25:90': 'Super Micro Computer, Inc.',
  '00:1B:63': 'Apple, Inc.',
  'AC:DE:48': 'Private / Apple',
  'D4:3D:7E': 'Micro-Star INTL CO., LTD.',
  '00:04:4B': 'NVIDIA',
  '70:B3:D5': 'IEEE Registration Authority (IoT)',
}

export function lookupMacVendorOffline(mac: string): {
  valid: boolean
  normalized: string
  oui: string
  vendor: string
  isLocallyAdministered: boolean
  isMulticast: boolean
} {
  const hex = mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
  if (hex.length !== 12) {
    return {
      valid: false,
      normalized: '',
      oui: '',
      vendor: 'Invalid MAC address (expected 12 hex characters)',
      isLocallyAdministered: false,
      isMulticast: false,
    }
  }
  const pairs = hex.match(/.{2}/g)!
  const normalized = pairs.join(':')
  const oui = pairs.slice(0, 3).join(':')
  const firstByte = parseInt(pairs[0]!, 16)
  const isMulticast = Boolean(firstByte & 0x01)
  const isLocallyAdministered = Boolean(firstByte & 0x02)
  const vendor =
    OFFLINE_OUI_DB[oui] ??
    (isLocallyAdministered ? 'Locally Administered / Randomized MAC (No public OUI)' : 'Not in built-in offline OUI table')

  return { valid: true, normalized, oui, vendor, isLocallyAdministered, isMulticast }
}
