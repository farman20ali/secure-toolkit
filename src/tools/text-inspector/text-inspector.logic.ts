import { getRandomInt } from '../../lib/secureRandom'

export interface TextStats {
  characters: number
  charactersNoSpaces: number
  words: number
  lines: number
  sentences: number
  bytesUtf8: number
  readingTimeMinutes: number
  shannonEntropyBitsPerChar: number
}

export function computeTextStats(text: string): TextStats {
  const characters = Array.from(text).length
  const charactersNoSpaces = Array.from(text.replace(/\s/g, '')).length
  const trimmed = text.trim()
  const words = trimmed ? trimmed.split(/\s+/).length : 0
  const lines = text ? text.split(/\r?\n/).length : 0
  const sentences = trimmed ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length : 0
  const bytesUtf8 = new TextEncoder().encode(text).length
  const readingTimeMinutes = words / 200

  let shannonEntropyBitsPerChar = 0
  if (characters > 0) {
    const freq = new Map<string, number>()
    for (const ch of text) freq.set(ch, (freq.get(ch) ?? 0) + 1)
    for (const count of freq.values()) {
      const p = count / characters
      shannonEntropyBitsPerChar -= p * Math.log2(p)
    }
  }

  return {
    characters,
    charactersNoSpaces,
    words,
    lines,
    sentences,
    bytesUtf8,
    readingTimeMinutes,
    shannonEntropyBitsPerChar,
  }
}

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
  'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
  'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
  'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
  'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
  'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
  'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum',
]

export function generateLoremIpsum(paragraphs: number, wordsPerParagraph: number, startClassic = true): string {
  const safeP = Math.max(1, Math.min(20, paragraphs))
  const safeW = Math.max(5, Math.min(200, wordsPerParagraph))
  const out: string[] = []

  for (let p = 0; p < safeP; p++) {
    const words: string[] = []
    for (let w = 0; w < safeW; w++) {
      if (p === 0 && startClassic && w < 5) {
        words.push(['Lorem', 'ipsum', 'dolor', 'sit', 'amet'][w]!)
      } else {
        const word = LOREM_WORDS[getRandomInt(LOREM_WORDS.length)]!
        words.push(w === 0 ? word[0]!.toUpperCase() + word.slice(1) : word)
      }
    }
    out.push(words.join(' ').replace(/,$/, '') + '.')
  }
  return out.join('\n\n')
}

export function obfuscateString(input: string, keepStart = 2, keepEnd = 2, maskChar = '*'): string {
  const chars = Array.from(input)
  if (chars.length <= keepStart + keepEnd) return maskChar.repeat(chars.length)
  return (
    chars.slice(0, keepStart).join('') +
    maskChar.repeat(chars.length - keepStart - keepEnd) +
    chars.slice(chars.length - keepEnd).join('')
  )
}

export function redactSensitivePii(input: string): { redacted: string; findingsCount: number } {
  let count = 0
  let out = input

  // JWTs
  out = out.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, (m) => {
    count++
    return obfuscateString(m, 6, 4)
  })
  // Email addresses
  out = out.replace(/\b([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g, (_m, user: string, domain: string) => {
    count++
    return `${obfuscateString(user, 1, 1)}@${domain}`
  })
  // IPv4 addresses
  out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (m) => {
    count++
    const parts = m.split('.')
    return `${parts[0]}.*.*.${parts[3]}`
  })
  // Credit card / long digit runs (13-19 digits)
  out = out.replace(/\b(?:\d[ -]?){13,19}\b/g, (m) => {
    const digits = m.replace(/\D/g, '')
    if (digits.length < 13 || digits.length > 19) return m
    count++
    return `****-****-****-${digits.slice(-4)}`
  })

  return { redacted: out, findingsCount: count }
}
