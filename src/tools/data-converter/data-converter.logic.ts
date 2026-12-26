import { dump as yamlDump, load as yamlLoad } from 'js-yaml'
import * as TOML from 'smol-toml'

export type StructuredFormat = 'json' | 'yaml' | 'toml' | 'xml' | 'csv'

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function toXmlNode(key: string, val: unknown, indent = 0): string {
  const pad = '  '.repeat(indent)
  const safeTag = key.replace(/[^a-zA-Z0-9_-]/g, '_') || 'item'
  if (val === null || val === undefined) return `${pad}<${safeTag} />`
  if (Array.isArray(val)) {
    return val.map((item) => toXmlNode(safeTag, item, indent)).join('\n')
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>)
    if (entries.length === 0) return `${pad}<${safeTag} />`
    const inner = entries.map(([k, v]) => toXmlNode(k, v, indent + 1)).join('\n')
    return `${pad}<${safeTag}>\n${inner}\n${pad}</${safeTag}>`
  }
  return `${pad}<${safeTag}>${escapeXml(String(val))}</${safeTag}>`
}

function xmlElementToValue(el: Element): unknown {
  const children = Array.from(el.children)
  if (children.length === 0) {
    const txt = el.textContent ?? ''
    if (txt === 'true') return true
    if (txt === 'false') return false
    if (txt !== '' && !Number.isNaN(Number(txt))) return Number(txt)
    return txt
  }
  const obj: Record<string, unknown> = {}
  for (const child of children) {
    const val = xmlElementToValue(child)
    if (child.tagName in obj) {
      const existing = obj[child.tagName]
      obj[child.tagName] = Array.isArray(existing) ? [...existing, val] : [existing, val]
    } else {
      obj[child.tagName] = val
    }
  }
  return obj
}

export function parseStructuredData(raw: string, format: StructuredFormat): unknown {
  const trimmed = raw.trim()
  if (!trimmed) return {}

  switch (format) {
    case 'json':
      return JSON.parse(trimmed)
    case 'yaml':
      return yamlLoad(trimmed)
    case 'toml':
      return TOML.parse(trimmed)
    case 'xml': {
      const doc = new DOMParser().parseFromString(trimmed, 'application/xml')
      const err = doc.querySelector('parsererror')
      if (err) throw new Error('Invalid XML syntax')
      const root = doc.documentElement
      return { [root.tagName]: xmlElementToValue(root) }
    }
    case 'csv': {
      const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0)
      if (lines.length === 0) return []
      const headers = lines[0]!.split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
      return lines.slice(1).map((line) => {
        const vals = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''))
        const row: Record<string, string> = {}
        headers.forEach((h, idx) => {
          row[h] = vals[idx] ?? ''
        })
        return row
      })
    }
  }
}

export function serializeStructuredData(
  data: unknown,
  format: StructuredFormat,
  options?: { neutralizeCsvFormulas?: boolean },
): string {
  switch (format) {
    case 'json':
      return JSON.stringify(data, null, 2)
    case 'yaml':
      return yamlDump(data, { indent: 2, noRefs: true })
    case 'toml': {
      if (typeof data !== 'object' || data === null || Array.isArray(data)) {
        return TOML.stringify({ data } as Record<string, unknown>)
      }
      return TOML.stringify(data as Record<string, unknown>)
    }
    case 'xml': {
      if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
        const keys = Object.keys(data as Record<string, unknown>)
        if (keys.length === 1) {
          return `<?xml version="1.0" encoding="UTF-8"?>\n${toXmlNode(keys[0]!, (data as Record<string, unknown>)[keys[0]!])}`
        }
      }
      return `<?xml version="1.0" encoding="UTF-8"?>\n${toXmlNode('root', data)}`
    }
    case 'csv': {
      const arr = Array.isArray(data) ? data : [data]
      if (arr.length === 0) return ''
      const rows: Record<string, unknown>[] = arr.map((item) =>
        typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : { value: item },
      )
      const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
      const neutralize = options?.neutralizeCsvFormulas ?? true
      const formatCell = (val: unknown) => {
        let s = val === null || val === undefined ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val)
        if (neutralize && /^[=+\-@\t\r]/.test(s)) {
          s = `'${s}`
        }
        return `"${s.replace(/"/g, '""')}"`
      }
      const csvLines = [headers.map(formatCell).join(',')]
      for (const row of rows) {
        csvLines.push(headers.map((h) => formatCell(row[h])).join(','))
      }
      return csvLines.join('\n')
    }
  }
}

export interface JsonDiffEntry {
  path: string
  kind: 'added' | 'removed' | 'changed'
  leftValue?: unknown
  rightValue?: unknown
}

export function computeStructuralJsonDiff(left: unknown, right: unknown, path = '$'): JsonDiffEntry[] {
  if (Object.is(left, right)) return []
  if (
    typeof left !== 'object' ||
    typeof right !== 'object' ||
    left === null ||
    right === null ||
    Array.isArray(left) !== Array.isArray(right)
  ) {
    return [{ path, kind: 'changed', leftValue: left, rightValue: right }]
  }

  const diffs: JsonDiffEntry[] = []
  if (Array.isArray(left) && Array.isArray(right)) {
    const maxLen = Math.max(left.length, right.length)
    for (let i = 0; i < maxLen; i++) {
      const p = `${path}[${i}]`
      if (i >= left.length) diffs.push({ path: p, kind: 'added', rightValue: right[i] })
      else if (i >= right.length) diffs.push({ path: p, kind: 'removed', leftValue: left[i] })
      else diffs.push(...computeStructuralJsonDiff(left[i], right[i], p))
    }
    return diffs
  }

  const lObj = left as Record<string, unknown>
  const rObj = right as Record<string, unknown>
  const keys = Array.from(new Set([...Object.keys(lObj), ...Object.keys(rObj)])).sort()
  for (const k of keys) {
    const p = `${path}.${k}`
    if (!(k in lObj)) diffs.push({ path: p, kind: 'added', rightValue: rObj[k] })
    else if (!(k in rObj)) diffs.push({ path: p, kind: 'removed', leftValue: lObj[k] })
    else diffs.push(...computeStructuralJsonDiff(lObj[k], rObj[k], p))
  }
  return diffs
}
