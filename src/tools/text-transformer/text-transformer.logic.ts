const NATO_MAP: Record<string, string> = {
  A: 'Alfa',
  B: 'Bravo',
  C: 'Charlie',
  D: 'Delta',
  E: 'Echo',
  F: 'Foxtrot',
  G: 'Golf',
  H: 'Hotel',
  I: 'India',
  J: 'Juliett',
  K: 'Kilo',
  L: 'Lima',
  M: 'Mike',
  N: 'November',
  O: 'Oscar',
  P: 'Papa',
  Q: 'Quebec',
  R: 'Romeo',
  S: 'Sierra',
  T: 'Tango',
  U: 'Uniform',
  V: 'Victor',
  W: 'Whiskey',
  X: 'X-ray',
  Y: 'Yankee',
  Z: 'Zulu',
  '0': 'Zero',
  '1': 'One',
  '2': 'Two',
  '3': 'Three',
  '4': 'Four',
  '5': 'Five',
  '6': 'Six',
  '7': 'Seven',
  '8': 'Eight',
  '9': 'Nine',
}

function splitWords(input: string): string[] {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
}

export function convertCases(input: string): Record<string, string> {
  const words = splitWords(input)
  const lower = words.map((w) => w.toLowerCase())
  const cap = (w: string) => (w ? w[0]!.toUpperCase() + w.slice(1) : '')

  return {
    lowercase: input.toLowerCase(),
    uppercase: input.toUpperCase(),
    camelCase: lower.map((w, i) => (i === 0 ? w : cap(w))).join(''),
    PascalCase: lower.map(cap).join(''),
    snake_case: lower.join('_'),
    CONSTANT_CASE: lower.map((w) => w.toUpperCase()).join('_'),
    'kebab-case': lower.join('-'),
    'dot.case': lower.join('.'),
    'path/case': lower.join('/'),
    'Title Case': lower.map(cap).join(' '),
    'Sentence case': lower.length > 0 ? cap(lower[0]!) + (lower.length > 1 ? ' ' + lower.slice(1).join(' ') : '') : '',
    sPoNgEcAsE: Array.from(input)
      .map((c, idx) => (idx % 2 === 0 ? c.toLowerCase() : c.toUpperCase()))
      .join(''),
  }
}

export function slugifyText(input: string, separator = '-'): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(new RegExp(`^\\${separator}+|\\${separator}+$`, 'g'), '')
}

export function textToNato(input: string): string {
  return Array.from(input)
    .map((ch) => {
      const upper = ch.toUpperCase()
      if (upper in NATO_MAP) return NATO_MAP[upper]
      if (ch === ' ') return '(space)'
      return ch
    })
    .join(' ')
}

export function textToBinary(input: string): string {
  const bytes = new TextEncoder().encode(input)
  return Array.from(bytes)
    .map((b) => b.toString(2).padStart(8, '0'))
    .join(' ')
}

export function binaryToText(input: string): string {
  const cleaned = input.trim()
  if (!cleaned) return ''
  const chunks = cleaned.split(/\s+/)
  const bytes = new Uint8Array(
    chunks.map((c) => {
      if (!/^[01]{1,8}$/.test(c)) throw new Error(`Invalid binary byte "${c}"`)
      return parseInt(c, 2)
    }),
  )
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

export function textToUnicodeEntities(input: string): {
  codePoints: string
  jsEscapes: string
  cssEscapes: string
  htmlHex: string
} {
  const chars = Array.from(input)
  return {
    codePoints: chars.map((c) => `U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`).join(' '),
    jsEscapes: chars
      .map((c) => {
        const cp = c.codePointAt(0) ?? 0
        return cp > 0xffff ? `\\u{${cp.toString(16).toUpperCase()}}` : `\\u${cp.toString(16).toUpperCase().padStart(4, '0')}`
      })
      .join(''),
    cssEscapes: chars.map((c) => `\\${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()} `).join('').trim(),
    htmlHex: chars.map((c) => `&#x${(c.codePointAt(0) ?? 0).toString(16).toUpperCase()};`).join(''),
  }
}

export function toNumeronym(input: string): string {
  return input
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 3) return word
      return `${word[0]}${word.length - 2}${word[word.length - 1]}`
    })
    .join(' ')
}

// Built-in compact 5-row bitmap font for offline ASCII banners (no external fetches)
const BANNER_FONT: Record<string, string[]> = {
  A: [' ███ ', '█   █', '█████', '█   █', '█   █'],
  B: ['████ ', '█   █', '████ ', '█   █', '████ '],
  C: [' ████', '█    ', '█    ', '█    ', ' ████'],
  D: ['████ ', '█   █', '█   █', '█   █', '████ '],
  E: ['█████', '█    ', '████ ', '█    ', '█████'],
  F: ['█████', '█    ', '████ ', '█    ', '█    '],
  G: [' ████', '█    ', '█  ██', '█   █', ' ████'],
  H: ['█   █', '█   █', '█████', '█   █', '█   █'],
  I: ['█████', '  █  ', '  █  ', '  █  ', '█████'],
  J: ['█████', '   █ ', '   █ ', '█  █ ', ' ██  '],
  K: ['█   █', '█  █ ', '███  ', '█  █ ', '█   █'],
  L: ['█    ', '█    ', '█    ', '█    ', '█████'],
  M: ['█   █', '██ ██', '█ █ █', '█   █', '█   █'],
  N: ['█   █', '██  █', '█ █ █', '█  ██', '█   █'],
  O: [' ███ ', '█   █', '█   █', '█   █', ' ███ '],
  P: ['████ ', '█   █', '████ ', '█    ', '█    '],
  Q: [' ███ ', '█   █', '█   █', '█  ██', ' ████'],
  R: ['████ ', '█   █', '████ ', '█  █ ', '█   █'],
  S: [' ████', '█    ', ' ███ ', '    █', '████ '],
  T: ['█████', '  █  ', '  █  ', '  █  ', '  █  '],
  U: ['█   █', '█   █', '█   █', '█   █', ' ███ '],
  V: ['█   █', '█   █', '█   █', ' █ █ ', '  █  '],
  W: ['█   █', '█   █', '█ █ █', '██ ██', '█   █'],
  X: ['█   █', ' █ █ ', '  █  ', ' █ █ ', '█   █'],
  Y: ['█   █', ' █ █ ', '  █  ', '  █  ', '  █  '],
  Z: ['█████', '   █ ', '  █  ', ' █   ', '█████'],
  '0': [' ███ ', '█  ██', '█ █ █', '██  █', ' ███ '],
  '1': ['  █  ', ' ██  ', '  █  ', '  █  ', '█████'],
  '2': ['████ ', '    █', ' ███ ', '█    ', '█████'],
  '3': ['████ ', '    █', ' ███ ', '    █', '████ '],
  '4': ['█   █', '█   █', '█████', '    █', '    █'],
  '5': ['█████', '█    ', '████ ', '    █', '████ '],
  '6': [' ████', '█    ', '████ ', '█   █', ' ███ '],
  '7': ['█████', '   █ ', '  █  ', ' █   ', ' █   '],
  '8': [' ███ ', '█   █', ' ███ ', '█   █', ' ███ '],
  '9': [' ███ ', '█   █', ' ████', '    █', '████ '],
  '-': ['     ', '     ', '█████', '     ', '     '],
  '_': ['     ', '     ', '     ', '     ', '█████'],
  '+': ['     ', '  █  ', '█████', '  █  ', '     '],
  '=': ['     ', '█████', '     ', '█████', '     '],
  '!': ['  █  ', '  █  ', '  █  ', '     ', '  █  '],
  '?': [' ███ ', '█   █', '  ██ ', '     ', '  █  '],
  '.': ['     ', '     ', '     ', '     ', '  █  '],
  ':': ['     ', '  █  ', '     ', '  █  ', '     '],
  '/': ['    █', '   █ ', '  █  ', ' █   ', '█    '],
  '(': ['  ██ ', ' █   ', ' █   ', ' █   ', '  ██ '],
  ')': [' ██  ', '   █ ', '   █ ', '   █ ', ' ██  '],
  '@': [' ███ ', '█  ██', '█ ███', '█    ', ' ███ '],
  '#': [' █ █ ', '█████', ' █ █ ', '█████', ' █ █ '],
  '*': ['█   █', ' ███ ', '█████', ' ███ ', '█   █'],
  ' ': ['   ', '   ', '   ', '   ', '   '],
}

export type AsciiBannerStyle = 'block' | 'slant' | 'box'

export function renderAsciiBanner(
  input: string,
  fillChar = '█',
  style: AsciiBannerStyle = 'block',
  scale = 1,
): string {
  const safeScale = Math.max(1, Math.min(3, Math.floor(scale)))
  const text = input.toUpperCase().slice(0, 32)
  if (!text.trim()) return ''
  const rawRows = ['', '', '', '', '']
  for (const ch of text) {
    const glyph = BANNER_FONT[ch] ?? [' ███ ', '█   █', '  ██ ', '     ', '  █  ']
    for (let r = 0; r < 5; r++) {
      rawRows[r] += glyph[r]!.replace(/█/g, fillChar) + '  '
    }
  }
  const baseRows = rawRows.map((r) => r.trimEnd())
  const scaledRows: string[] = []
  for (const row of baseRows) {
    const stretched =
      safeScale === 1
        ? row
        : Array.from(row)
            .map((ch) => ch.repeat(safeScale))
            .join('')
    for (let v = 0; v < safeScale; v++) {
      scaledRows.push(stretched)
    }
  }

  if (style === 'slant') {
    const total = scaledRows.length
    return scaledRows.map((row, idx) => ' '.repeat(total - 1 - idx) + row).join('\n')
  }
  if (style === 'box') {
    const width = Math.max(...scaledRows.map((r) => r.length), 0)
    const pad = ' '.repeat(Math.max(1, safeScale))
    const border = `+${'-'.repeat(width + pad.length * 2)}+`
    return [
      border,
      ...scaledRows.map((row) => `|${pad}${row.padEnd(width, ' ')}${pad}|`),
      border,
    ].join('\n')
  }
  return scaledRows.join('\n')
}
