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

// Single-pass streaming text statistics optimized for large logs/documents
export function computeTextStats(text: string): TextStats {
  const len = text.length
  if (len === 0) {
    return {
      characters: 0,
      charactersNoSpaces: 0,
      words: 0,
      lines: 0,
      sentences: 0,
      bytesUtf8: 0,
      readingTimeMinutes: 0,
      shannonEntropyBitsPerChar: 0,
    }
  }

  let characters = 0
  let charactersNoSpaces = 0
  let words = 0
  let lines = 1
  let sentences = 0
  let bytesUtf8 = 0
  let inWord = false
  let inSentenceContent = false
  const freq = new Map<number, number>()

  for (let i = 0; i < len; ) {
    const cp = text.codePointAt(i)!
    const step = cp > 0xffff ? 2 : 1
    i += step

    characters++
    freq.set(cp, (freq.get(cp) ?? 0) + 1)

    if (cp <= 0x7f) bytesUtf8 += 1
    else if (cp <= 0x7ff) bytesUtf8 += 2
    else if (cp <= 0xffff) bytesUtf8 += 3
    else bytesUtf8 += 4

    if (cp === 10) lines++ // \n

    const isSpace =
      cp === 32 || cp === 9 || cp === 10 || cp === 13 || cp === 0x0b || cp === 0x0c || cp === 0xa0
    if (isSpace) {
      inWord = false
    } else {
      charactersNoSpaces++
      if (!inWord) {
        words++
        inWord = true
      }
      if (cp === 46 || cp === 33 || cp === 63) {
        // . ! ?
        if (inSentenceContent) {
          sentences++
          inSentenceContent = false
        }
      } else {
        inSentenceContent = true
      }
    }
  }

  if (inSentenceContent) sentences++

  let shannonEntropyBitsPerChar = 0
  for (const count of freq.values()) {
    const p = count / characters
    shannonEntropyBitsPerChar -= p * Math.log2(p)
  }

  return {
    characters,
    charactersNoSpaces,
    words,
    lines,
    sentences,
    bytesUtf8,
    readingTimeMinutes: words / 200,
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

function sliceCodePointsStart(str: string, count: number): { sliced: string; consumedLen: number } {
  let seen = 0
  let i = 0
  while (i < str.length && seen < count) {
    const cp = str.codePointAt(i)!
    i += cp > 0xffff ? 2 : 1
    seen++
  }
  return { sliced: str.slice(0, i), consumedLen: i }
}

function countCodePointsFast(str: string): number {
  let count = 0
  for (let i = 0; i < str.length; ) {
    const cp = str.codePointAt(i)!
    i += cp > 0xffff ? 2 : 1
    count++
  }
  return count
}

export function obfuscateString(input: string, keepStart = 2, keepEnd = 2, maskChar = '*'): string {
  const safeStart = Math.max(0, keepStart)
  const safeEnd = Math.max(0, keepEnd)
  // Avoid Array.from memory spikes on multi-megabyte strings
  const totalCp = input.length <= 4096 ? countCodePointsFast(input) : input.length
  if (totalCp <= safeStart + safeEnd) return maskChar.repeat(totalCp)

  if (input.length <= 4096) {
    const chars = Array.from(input)
    return (
      chars.slice(0, safeStart).join('') +
      maskChar.repeat(chars.length - safeStart - safeEnd) +
      chars.slice(chars.length - safeEnd).join('')
    )
  }

  const head = sliceCodePointsStart(input, safeStart).sliced
  const tail = safeEnd > 0 ? input.slice(Math.max(head.length, input.length - safeEnd)) : ''
  const maskedCount = Math.max(0, input.length - head.length - tail.length)
  return `${head}${maskChar.repeat(maskedCount)}${tail}`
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
