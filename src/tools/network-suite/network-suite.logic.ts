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
  prefix: number
  networkAddress: string
  broadcastAddress: string
  subnetMask: string
  subnetMaskBinary: string
  subnetMaskHex: string
  wildcardMask: string
  ipBinary: string
  firstHost: string
  lastHost: string
  totalAddresses: number
  usableHosts: number
  ipClass: string
  scopeLabel: string
  isPrivate: boolean
}

function formatMaskToPrefix(maskStr: string): number {
  const maskInt = parseIpv4ToInt(maskStr)
  let seenZero = false
  let prefix = 0
  for (let bit = 31; bit >= 0; bit--) {
    const isOne = Boolean((maskInt >>> bit) & 1)
    if (isOne) {
      if (seenZero) throw new Error(`Non-contiguous subnet mask "${maskStr}"`)
      prefix++
    } else {
      seenZero = true
    }
  }
  return prefix
}

function toDottedBinary(num: number): string {
  return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255]
    .map((o) => o.toString(2).padStart(8, '0'))
    .join('.')
}

export function calculateIpv4Subnet(cidrInput: string): SubnetInfo {
  const [ipPart, prefixPart] = cidrInput.trim().split('/')
  if (!ipPart || prefixPart === undefined) throw new Error('Expected CIDR (192.168.1.0/24) or IP/Mask (192.168.1.0/255.255.255.0)')

  const prefix = prefixPart.includes('.') ? formatMaskToPrefix(prefixPart) : Number(prefixPart)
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

  let scopeLabel = 'Public Internet'
  let isPrivate = false
  if (firstOctet === 10 || (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) || (firstOctet === 192 && secondOctet === 168)) {
    scopeLabel = 'Private (RFC 1918)'
    isPrivate = true
  } else if (firstOctet === 100 && secondOctet >= 64 && secondOctet <= 127) {
    scopeLabel = 'Shared CGNAT (RFC 6598)'
    isPrivate = true
  } else if (firstOctet === 169 && secondOctet === 254) {
    scopeLabel = 'Link-Local (RFC 3927)'
    isPrivate = true
  } else if (firstOctet === 127) {
    scopeLabel = 'Loopback (RFC 1122)'
    isPrivate = true
  } else if (firstOctet >= 224 && firstOctet <= 239) {
    scopeLabel = 'Multicast'
  }

  return {
    cidr: `${intToIpv4(network)}/${prefix}`,
    prefix,
    networkAddress: intToIpv4(network),
    broadcastAddress: intToIpv4(broadcast),
    subnetMask: intToIpv4(mask),
    subnetMaskBinary: toDottedBinary(mask),
    subnetMaskHex: `0x${(mask >>> 0).toString(16).toUpperCase().padStart(8, '0')}`,
    wildcardMask: intToIpv4(wildcard),
    ipBinary: toDottedBinary(ipInt),
    firstHost,
    lastHost,
    totalAddresses,
    usableHosts,
    ipClass,
    scopeLabel,
    isPrivate,
  }
}

export function splitIpv4Subnet(cidrInput: string, targetPrefix: number, limit = 64): string[] {
  const base = calculateIpv4Subnet(cidrInput)
  if (!Number.isInteger(targetPrefix) || targetPrefix < base.prefix || targetPrefix > 32) {
    throw new Error(`Target prefix must be between /${base.prefix} and /32`)
  }
  const baseNet = parseIpv4ToInt(base.networkAddress)
  const step = 2 ** (32 - targetPrefix)
  const totalSubnets = 2 ** (targetPrefix - base.prefix)
  const count = Math.min(totalSubnets, limit)
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    out.push(`${intToIpv4((baseNet + i * step) >>> 0)}/${targetPrefix}`)
  }
  return out
}

export function convertIpv4Formats(ip: string): {
  dotted: string
  decimal: string
  hex: string
  binary: string
  binaryCompact: string
  ipv6Mapped: string
  ipv66to4: string
  ptrReverse: string
} {
  const num = parseIpv4ToInt(ip)
  const octets = [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255]
  const hexOctets = octets.map((o) => o.toString(16).padStart(2, '0').toUpperCase())
  const binary = octets.map((o) => o.toString(2).padStart(8, '0')).join('.')
  return {
    dotted: intToIpv4(num),
    decimal: String(num),
    hex: `0x${hexOctets.join('')}`,
    binary,
    binaryCompact: binary.replace(/\./g, ''),
    ipv6Mapped: `::ffff:${hexOctets[0]}${hexOctets[1]}:${hexOctets[2]}${hexOctets[3]}`.toLowerCase(),
    ipv66to4: `2002:${hexOctets[0]}${hexOctets[1]}:${hexOctets[2]}${hexOctets[3]}::/48`.toLowerCase(),
    ptrReverse: `${octets[3]}.${octets[2]}.${octets[1]}.${octets[0]}.in-addr.arpa`,
  }
}

export function expandIpv4Range(
  startIp: string,
  endIp: string,
  limit = 1024,
): {
  ips: string[]
  truncated: boolean
  oldSize: number
  newCidr: string
  newStart: string
  newEnd: string
  newSize: number
} {
  const start = parseIpv4ToInt(startIp)
  const end = parseIpv4ToInt(endIp)
  if (end < start) throw new Error('End IP must be >= Start IP')
  const count = end - start + 1
  const truncated = count > limit
  const maxIter = Math.min(count, limit)
  const ips: string[] = []
  for (let i = 0; i < maxIter; i++) {
    ips.push(intToIpv4((start + i) >>> 0))
  }

  // Compute minimal covering CIDR block (same logic as it-tools IPv4 range expander)
  let xor = (start ^ end) >>> 0
  let hostBits = 0
  while (xor > 0) {
    hostBits++
    xor >>>= 1
  }
  const prefix = 32 - hostBits
  const mask = prefix === 0 ? 0 : (0xffffffff << hostBits) >>> 0
  const newStartInt = (start & mask) >>> 0
  const newSize = 2 ** hostBits
  const newEndInt = (newStartInt + newSize - 1) >>> 0

  return {
    ips,
    truncated,
    oldSize: count,
    newCidr: `${intToIpv4(newStartInt)}/${prefix}`,
    newStart: intToIpv4(newStartInt),
    newEnd: intToIpv4(newEndInt),
    newSize,
  }
}

export function generateIpv6Ula(seedMac?: string): {
  prefixCidr: string
  firstSubnet: string
  lastSubnet: string
  sampleAddress: string
  sourceLabel: string
} {
  let bytes: Uint8Array
  let sourceLabel = 'CSPRNG Random 40-bit Global ID (RFC 4193)'

  const macHex = (seedMac ?? '').replace(/[^0-9a-fA-F]/g, '').toLowerCase()
  if (macHex.length === 12) {
    // Deterministic FNV-1a mix of EUI-64 + RFC4193 style prefix derivation for repeatable offline lab use
    const salt = `rfc4193:${macHex}`
    let h1 = 0x811c9dc5
    let h2 = 0x9e3779b9
    for (let i = 0; i < salt.length; i++) {
      const code = salt.charCodeAt(i)
      h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0
      h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0
    }
    bytes = new Uint8Array([
      (h1 >>> 24) & 0xff,
      (h1 >>> 16) & 0xff,
      (h1 >>> 8) & 0xff,
      (h2 >>> 16) & 0xff,
      (h2 >>> 8) & 0xff,
    ])
    sourceLabel = `MAC-derived ULA (${macHex.match(/.{2}/g)!.join(':')})`
  } else {
    bytes = new Uint8Array(5)
    crypto.getRandomValues(bytes)
  }

  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
  const prefix = `fd${hex.slice(0, 2)}:${hex.slice(2, 6)}:${hex.slice(6, 10)}`
  return {
    prefixCidr: `${prefix}::/48`,
    firstSubnet: `${prefix}:0000::/64`,
    lastSubnet: `${prefix}:ffff::/64`,
    sampleAddress: `${prefix}:0001::1`,
    sourceLabel,
  }
}

export type MacSeparator = ':' | '-' | '.' | ''

export function generateMacAddress(
  separator: MacSeparator = ':',
  uppercase = true,
  customPrefix = '',
): string {
  const bytes = new Uint8Array(6)
  for (let i = 0; i < 6; i++) bytes[i] = getRandomInt(256)

  const prefixHex = customPrefix.replace(/[^0-9a-fA-F]/g, '').slice(0, 6)
  if (prefixHex.length >= 2) {
    bytes[0] = parseInt(prefixHex.slice(0, 2), 16)
    if (prefixHex.length >= 4) bytes[1] = parseInt(prefixHex.slice(2, 4), 16)
    if (prefixHex.length === 6) bytes[2] = parseInt(prefixHex.slice(4, 6), 16)
  } else {
    // Set locally administered bit (0x02), clear multicast bit (0x01)
    bytes[0] = (bytes[0]! & 0xfe) | 0x02
  }

  const hexParts = Array.from(bytes).map((b) => {
    const h = b.toString(16).padStart(2, '0')
    return uppercase ? h.toUpperCase() : h
  })
  if (separator === '.') {
    return `${hexParts[0]}${hexParts[1]}.${hexParts[2]}${hexParts[3]}.${hexParts[4]}${hexParts[5]}`
  }
  if (separator === '') {
    return hexParts.join('')
  }
  return hexParts.join(separator)
}

export function macToIpv6LinkLocal(mac: string): string {
  const hex = mac.replace(/[^0-9a-fA-F]/g, '').toLowerCase()
  if (hex.length !== 12) return ''
  const firstByte = parseInt(hex.slice(0, 2), 16) ^ 0x02
  const b0 = firstByte.toString(16).padStart(2, '0')
  return `fe80::${b0}${hex.slice(2, 4)}:${hex.slice(4, 6)}ff:fe${hex.slice(6, 8)}:${hex.slice(8, 12)}`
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
  // Cloud, Virtualization & Containers
  '02:42:AC': 'Docker Container Default Bridge',
  'BC:24:11': 'Proxmox Server Solutions GmbH',
  '52:54:01': 'KVM / Libvirt Virtualization',
  '00:16:3E': 'Xen Virtualization (AWS/Xensource)',
  '00:0D:3A': 'Microsoft Azure',
  '00:50:F2': 'Microsoft Corporation',
  '00:05:69': 'VMware, Inc.',
  '00:1C:14': 'VMware, Inc.',
  // Enterprise Networking & Firewalls
  '00:10:DB': 'Juniper Networks',
  '00:17:CB': 'Juniper Networks',
  '00:1B:17': 'Palo Alto Networks',
  'B4:0C:25': 'Palo Alto Networks',
  '00:0B:86': 'Aruba, a Hewlett Packard Enterprise Co.',
  '20:4C:03': 'Aruba, a Hewlett Packard Enterprise Co.',
  'D4:CA:6D': 'Routerboard.com (MikroTik)',
  '4C:5E:0C': 'Routerboard.com (MikroTik)',
  'CC:2D:E0': 'Routerboard.com (MikroTik)',
  '00:25:B3': 'Hewlett Packard Enterprise',
  'C0:56:27': 'Belkin / Linksys',
  '10:DA:43': 'NETGEAR',
  'E0:91:F5': 'NETGEAR',
  'A0:40:A0': 'NETGEAR',
  '18:E8:29': 'Ubiquiti Inc.',
  '68:D7:9A': 'Ubiquiti Inc.',
  'E0:63:DA': 'Ubiquiti Inc.',
  // Consumer, Mobile & IoT Hardware
  '28:6A:BA': 'Apple, Inc.',
  'F4:5C:89': 'Apple, Inc.',
  '14:7D:DA': 'Apple, Inc.',
  '7C:D1:C3': 'Apple, Inc.',
  'A8:66:7F': 'Apple, Inc.',
  'D0:81:7A': 'Apple, Inc.',
  '94:9F:3E': 'Sonos, Inc.',
  'B8:E9:37': 'Sonos, Inc.',
  '34:3E:A4': 'Ring LLC',
  'F0:D2:F1': 'Amazon Technologies Inc.',
  '44:65:0D': 'Amazon Technologies Inc.',
  '84:D6:D0': 'Amazon Technologies Inc.',
  '64:16:66': 'Nest Labs Inc. (Google)',
  '18:B4:30': 'Nest Labs Inc. (Google)',
  'F4:F5:D8': 'Google, Inc.',
  '54:60:09': 'Google, Inc.',
  'C8:69:CD': 'Apple, Inc.',
  '00:1A:79': 'Samsung Electronics Co.,Ltd',
  'F4:42:8F': 'Samsung Electronics Co.,Ltd',
  'D0:22:BE': 'Samsung Electronics Co.,Ltd',
  '04:5D:4B': 'Sony Corporation',
  'AC:9B:0A': 'Sony Interactive Entertainment',
  '7C:BB:8A': 'Nintendo Co.,Ltd',
  '00:26:59': 'Nintendo Co.,Ltd',
  '8C:F5:A3': 'Samsung Electronics Co.,Ltd',
  'DC:EF:CA': 'Murata Manufacturing (IoT / ESP)',
  'A0:20:A6': 'Espressif Inc.',
  '84:CC:A8': 'Espressif Inc.',
  'C4:4F:33': 'Espressif Inc.',
  'D8:BF:C0': 'Espressif Inc.',
  '00:1E:06': 'WIBRAIN / Hardkernel (ODROID)',
  'B0:4E:26': 'TP-Link Corporation Limited',
  'C0:25:E9': 'TP-Link Corporation Limited',
  'EC:08:6B': 'TP-Link Corporation Limited',
  '00:1D:60': 'ASUSTek COMPUTER INC.',
  '2C:56:DC': 'ASUSTek COMPUTER INC.',
  'B0:6E:BF': 'ASUSTek COMPUTER INC.',
  '00:22:48': 'Microsoft Corporation (Xbox/Surface)',
  '60:45:BD': 'Microsoft Corporation',
  '00:15:17': 'Intel Corporate',
  '00:21:6A': 'Intel Corporate',
  'A4:4C:C8': 'Dell Inc.',
  'F8:B1:56': 'Dell Inc.',
  '48:4D:7E': 'Dell Inc.',
  '00:1F:29': 'Hewlett Packard',
  '30:8D:99': 'Hewlett Packard',
  '50:EB:F6': 'ASUSTek COMPUTER INC.',
  '00:13:72': 'Dell Inc.',
  '00:50:8D': 'ABIT / AMD System',
  '24:5E:BE': 'QNAP Systems, Inc.',
  '00:08:9B': 'ICP Electronics / QNAP',
  '90:09:D0': 'Synology Incorporated',
  '00:1F:D0': 'GIGA-BYTE TECHNOLOGY CO.,LTD.',
  '40:8D:5C': 'GIGA-BYTE TECHNOLOGY CO.,LTD.',
}

export interface MacLookupResult {
  valid: boolean
  normalized: string
  oui: string
  vendor: string
  ipv6LinkLocal: string
  isLocallyAdministered: boolean
  isMulticast: boolean
}

function resolveMacVendor(
  mac: string,
  extraDb?: Record<string, string>,
): MacLookupResult {
  const hex = mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
  if (hex.length !== 12) {
    return {
      valid: false,
      normalized: '',
      oui: '',
      vendor: 'Invalid MAC address (expected 12 hex characters)',
      ipv6LinkLocal: '',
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
    extraDb?.[oui] ??
    OFFLINE_OUI_DB[oui] ??
    (isLocallyAdministered ? 'Locally Administered / Randomized MAC (No public OUI)' : 'Not in built-in offline OUI table')

  return {
    valid: true,
    normalized,
    oui,
    vendor,
    ipv6LinkLocal: macToIpv6LinkLocal(normalized),
    isLocallyAdministered,
    isMulticast,
  }
}

export function lookupMacVendorOffline(mac: string): MacLookupResult {
  return resolveMacVendor(mac)
}

let cachedOuiDbPromise: Promise<Record<string, string>> | null = null

export async function lookupMacVendorLazy(mac: string): Promise<MacLookupResult> {
  if (!cachedOuiDbPromise) {
    cachedOuiDbPromise = import('./oui-database').then((m) => m.EXTENDED_OUI_DB)
  }
  const extendedDb = await cachedOuiDbPromise
  return resolveMacVendor(mac, extendedDb)
}
