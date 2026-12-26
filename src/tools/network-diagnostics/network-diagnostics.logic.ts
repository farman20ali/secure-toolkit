export type DnsResolverId = 'cloudflare' | 'google' | 'adguard' | 'quad9' | 'all-doh' | 'system'

export const DNS_RECORD_TYPES = ['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS', 'CAA', 'SOA', 'PTR', 'SRV'] as const
export type DnsRecordType = (typeof DNS_RECORD_TYPES)[number]

export interface DnsRecordTypeGuide {
  type: DnsRecordType
  shortTitle: string
  whenToChoose: string
  example: string
}

export const DNS_RECORD_TYPE_GUIDES: DnsRecordTypeGuide[] = [
  {
    type: 'A',
    shortTitle: 'IPv4 Address',
    whenToChoose: 'Find the IPv4 server address(es) behind a domain or subdomain (most common lookup).',
    example: 'example.com → 93.184.215.14',
  },
  {
    type: 'AAAA',
    shortTitle: 'IPv6 Address',
    whenToChoose: 'Check if a domain has IPv6 addresses configured alongside IPv4.',
    example: 'example.com → 2606:2800:...',
  },
  {
    type: 'MX',
    shortTitle: 'Mail Exchanger',
    whenToChoose: 'See which mail servers handle incoming email for a domain (Google Workspace, M365, Proton).',
    example: '10 alt1.aspmx.l.google.com.',
  },
  {
    type: 'TXT',
    shortTitle: 'Text / SPF / DMARC',
    whenToChoose: 'Audit SPF/DKIM/DMARC email anti-spoofing policies and domain ownership verification tokens.',
    example: '"v=spf1 include:_spf.google.com ~all"',
  },
  {
    type: 'CNAME',
    shortTitle: 'Canonical Alias',
    whenToChoose: 'Check where a subdomain alias points (CDNs, GitHub Pages, Vercel, SaaS custom domains).',
    example: 'www.site.com → edge.cdn.net.',
  },
  {
    type: 'NS',
    shortTitle: 'Nameservers',
    whenToChoose: 'Identify which DNS provider hosts the domain zone (Cloudflare, Route53, Namecheap).',
    example: 'ns1.cloudflare.com.',
  },
  {
    type: 'CAA',
    shortTitle: 'Cert Authority Auth',
    whenToChoose: 'Verify which SSL/TLS certificate authorities (Let’s Encrypt, DigiCert) are permitted to issue certs.',
    example: '0 issue "letsencrypt.org"',
  },
  {
    type: 'SOA',
    shortTitle: 'Start of Authority',
    whenToChoose: 'Inspect primary authoritative nameserver, zone serial number, and refresh/retry timers.',
    example: 'ns1.dns.net. hostmaster.dns.net.',
  },
  {
    type: 'PTR',
    shortTitle: 'Reverse DNS',
    whenToChoose: 'Reverse lookup for `.in-addr.arpa` / `.ip6.arpa` addresses (verifies mail server rDNS).',
    example: '1.1.1.1.in-addr.arpa → one.one.one.one',
  },
  {
    type: 'SRV',
    shortTitle: 'Service Locator',
    whenToChoose: 'Discover host/port targets for SIP, XMPP, Kerberos, or Minecraft (`_service._proto.domain`).',
    example: '_sip._tls.example.com',
  },
]

export interface DnsAnswerRecord {
  name: string
  typeName: string
  ttl: number
  data: string
}

export interface DnsLookupBatch {
  providerLabel: string
  endpoint: string
  statusText: string
  latencyMs: number
  records: DnsAnswerRecord[]
  error?: string
}

const DNS_TYPE_NUMBERS: Record<number, string> = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  6: 'SOA',
  12: 'PTR',
  15: 'MX',
  16: 'TXT',
  28: 'AAAA',
  33: 'SRV',
  257: 'CAA',
}

const DNS_RCODES: Record<number, string> = {
  0: 'NOERROR',
  1: 'FORMERR',
  2: 'SERVFAIL',
  3: 'NXDOMAIN (Domain does not exist)',
  5: 'REFUSED',
}

export function normalizeDohJsonResponse(
  providerLabel: string,
  endpoint: string,
  json: { Status?: number; Answer?: { name?: string; type?: number; TTL?: number; data?: string }[] },
  latencyMs: number,
): DnsLookupBatch {
  const statusCode = typeof json.Status === 'number' ? json.Status : 0
  const statusText = DNS_RCODES[statusCode] ?? `RCODE_${statusCode}`
  const records: DnsAnswerRecord[] = (json.Answer ?? []).map((a) => ({
    name: a.name ?? '',
    typeName: (a.type !== undefined ? DNS_TYPE_NUMBERS[a.type] : undefined) ?? `TYPE${a.type ?? '?'}`,
    ttl: a.TTL ?? 0,
    data: a.data ?? '',
  }))
  return { providerLabel, endpoint, statusText, latencyMs, records }
}

export async function queryPublicDohResolver(
  resolver: 'cloudflare' | 'google' | 'adguard' | 'quad9',
  hostname: string,
  recordType: DnsRecordType,
  timeoutMs = 5500,
): Promise<DnsLookupBatch> {
  const cleanHost = hostname.trim().replace(/^https?:\/\//i, '').split('/')[0] ?? ''
  if (!cleanHost) throw new Error('Hostname is required')

  const providerMeta = {
    cloudflare: {
      label: 'Cloudflare DoH (1.1.1.1)',
      url: `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleanHost)}&type=${recordType}`,
    },
    google: {
      label: 'Google Public DNS (8.8.8.8)',
      url: `https://dns.google/resolve?name=${encodeURIComponent(cleanHost)}&type=${recordType}`,
    },
    adguard: {
      label: 'AdGuard Public DoH',
      url: `https://dns.adguard-dns.com/resolve?name=${encodeURIComponent(cleanHost)}&type=${recordType}`,
    },
    quad9: {
      label: 'Quad9 DoH (:5053)',
      url: `https://dns.quad9.net:5053/dns-query?name=${encodeURIComponent(cleanHost)}&type=${recordType}`,
    },
  }[resolver]

  const started = performance.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const resp = await fetch(providerMeta.url, {
      headers: { Accept: 'application/dns-json' },
      signal: controller.signal,
    })
    const latencyMs = Math.round(performance.now() - started)
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} from ${providerMeta.label}`)
    }
    const json = await resp.json()
    return normalizeDohJsonResponse(providerMeta.label, providerMeta.url, json, latencyMs)
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === 'AbortError'
    const hint =
      resolver === 'quad9'
        ? 'Quad9 JSON DoH uses port 5053, which many ISPs/firewalls block or do not allow over browser CORS. Switch to Cloudflare (1.1.1.1), Google (8.8.8.8), or AdGuard on port 443.'
        : aborted
          ? `Timed out after ${timeoutMs}ms reaching ${providerMeta.label}.`
          : err instanceof Error
            ? err.message
            : String(err)
    return {
      providerLabel: providerMeta.label,
      endpoint: providerMeta.url,
      statusText: aborted ? 'TIMEOUT' : 'FETCH_ERROR',
      latencyMs: Math.round(performance.now() - started),
      records: [],
      error: hint,
    }
  } finally {
    clearTimeout(timer)
  }
}
