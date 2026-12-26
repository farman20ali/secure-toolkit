export type DnsResolverId = 'cloudflare' | 'google' | 'quad9' | 'all-doh' | 'system'

export const DNS_RECORD_TYPES = ['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS', 'CAA', 'SOA', 'PTR', 'SRV'] as const
export type DnsRecordType = (typeof DNS_RECORD_TYPES)[number]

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
  3: 'NXDOMAIN (Does not exist)',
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
  resolver: 'cloudflare' | 'google' | 'quad9',
  hostname: string,
  recordType: DnsRecordType,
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
    quad9: {
      label: 'Quad9 Security DoH (9.9.9.9)',
      url: `https://dns.quad9.net:5053/dns-query?name=${encodeURIComponent(cleanHost)}&type=${recordType}`,
    },
  }[resolver]

  const started = performance.now()
  try {
    const resp = await fetch(providerMeta.url, {
      headers: { Accept: 'application/dns-json' },
    })
    const latencyMs = Math.round(performance.now() - started)
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} from ${providerMeta.label}`)
    }
    const json = await resp.json()
    return normalizeDohJsonResponse(providerMeta.label, providerMeta.url, json, latencyMs)
  } catch (err) {
    return {
      providerLabel: providerMeta.label,
      endpoint: providerMeta.url,
      statusText: 'FETCH_ERROR',
      latencyMs: Math.round(performance.now() - started),
      records: [],
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
