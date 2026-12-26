import { describe, expect, it } from 'vitest'
import {
  calculateIpv4Subnet,
  convertIpv4Formats,
  expandIpv4Range,
  generateIpv6Ula,
  generateMacAddress,
  lookupMacVendorLazy,
  lookupMacVendorOffline,
  splitIpv4Subnet,
} from './network-suite.logic'

describe('network-suite.logic', () => {
  it('calculates IPv4 CIDR subnets, splits subnets, converts formats, and computes covering CIDR', () => {
    const sub = calculateIpv4Subnet('192.168.10.42/24')
    expect(sub.networkAddress).toBe('192.168.10.0')
    expect(sub.broadcastAddress).toBe('192.168.10.255')
    expect(sub.usableHosts).toBe(254)
    expect(sub.isPrivate).toBe(true)

    const subFromMask = calculateIpv4Subnet('192.168.10.42/255.255.255.0')
    expect(subFromMask.cidr).toBe('192.168.10.0/24')
    expect(splitIpv4Subnet('192.168.10.0/24', 26)).toHaveLength(4)

    const fmts = convertIpv4Formats('192.168.1.1')
    expect(fmts.hex).toBe('0xC0A80101')
    expect(fmts.ipv6Mapped).toBe('::ffff:c0a8:0101')
    expect(fmts.ptrReverse).toBe('1.1.168.192.in-addr.arpa')

    const range = expandIpv4Range('10.0.0.1', '10.0.0.4')
    expect(range.ips).toEqual(['10.0.0.1', '10.0.0.2', '10.0.0.3', '10.0.0.4'])
    expect(range.truncated).toBe(false)
    expect(range.newCidr).toBe('10.0.0.0/29')
  })

  it('generates random and MAC-derived IPv6 ULAs and resolves MAC OUIs with EUI-64 link-local', async () => {
    const ula = generateIpv6Ula()
    expect(ula.prefixCidr.startsWith('fd')).toBe(true)
    const det = generateIpv6Ula('00:50:56:AA:BB:CC')
    expect(det.prefixCidr).toBe(generateIpv6Ula('00:50:56:AA:BB:CC').prefixCidr)

    const mac = generateMacAddress('-', true, '00:50:56')
    expect(mac.startsWith('00-50-56-')).toBe(true)
    const parsed = lookupMacVendorOffline('00:50:56:AA:BB:CC')
    expect(parsed.valid).toBe(true)
    expect(parsed.vendor).toContain('VMware')
    expect(parsed.ipv6LinkLocal.startsWith('fe80::')).toBe(true)

    const lazyParsed = await lookupMacVendorLazy('FA:16:3E:11:22:33')
    expect(lazyParsed.valid).toBe(true)
    expect(lazyParsed.vendor).toContain('OpenStack')
  })
})
