export interface RegexMatchItem {
  index: number
  end: number
  match: string
  groups: string[]
  namedGroups?: Record<string, string>
}

export interface RedosRiskReport {
  risk: 'none-detected' | 'medium' | 'high'
  findings: string[]
}

export interface RegexTokenExplanation {
  token: string
  description: string
}

function readQuantifierAfter(pattern: string, idx: number): { isUnboundedOrMulti: boolean; endIdx: number } | null {
  const ch = pattern[idx]
  if (ch === '+' || ch === '*') {
    const lazyOrPossessive = pattern[idx + 1] === '?' || pattern[idx + 1] === '+'
    return { isUnboundedOrMulti: true, endIdx: idx + (lazyOrPossessive ? 2 : 1) }
  }
  if (ch === '?') {
    return { isUnboundedOrMulti: false, endIdx: idx + 1 }
  }
  if (ch === '{') {
    const rest = pattern.slice(idx)
    const m = rest.match(/^\{(\d+)(?:,(\d*))?\}/)
    if (m) {
      const minVal = Number(m[1])
      const maxStr = m[2]
      const isMulti = maxStr === undefined ? minVal > 1 : maxStr === '' || Number(maxStr) > 1
      return { isUnboundedOrMulti: isMulti, endIdx: idx + m[0].length }
    }
  }
  return null
}

/**
 * Balanced-group static scanner for common ReDoS anti-patterns such as
 * `(a+)+`, `((a+))+$`, `(?:a+)*`, `(a|aa)+`, and consecutive `.*.*`.
 */
export function analyzeRedosRisk(pattern: string): RedosRiskReport {
  const findings: string[] = []
  const groupStack: { hasInnerQuantifier: boolean; hasAlternation: boolean }[] = []
  let inCharClass = false

  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i]!
    if (ch === '\\') {
      i++
      continue
    }
    if (ch === '[' && !inCharClass) {
      inCharClass = true
      continue
    }
    if (ch === ']' && inCharClass) {
      inCharClass = false
      continue
    }
    if (inCharClass) continue

    if (ch === '(') {
      groupStack.push({ hasInnerQuantifier: false, hasAlternation: false })
      continue
    }

    if (ch === '|' && groupStack.length > 0) {
      groupStack[groupStack.length - 1]!.hasAlternation = true
      continue
    }

    if (ch === ')' && groupStack.length > 0) {
      const finished = groupStack.pop()!
      const q = readQuantifierAfter(pattern, i + 1)
      const hasOuterMulti = Boolean(q?.isUnboundedOrMulti)

      if (hasOuterMulti && finished.hasInnerQuantifier) {
        findings.push(
          'Nested quantifier across group detected (e.g. (a+)+ or ((a+))+) — classic catastrophic backtracking (ReDoS) pattern.',
        )
      } else if (hasOuterMulti && finished.hasAlternation) {
        findings.push(
          'Quantified alternation group (e.g. (x|y)+) — verify branches are mutually exclusive to avoid ReDoS.',
        )
      }

      if (groupStack.length > 0) {
        const parent = groupStack[groupStack.length - 1]!
        if (finished.hasInnerQuantifier || hasOuterMulti) {
          parent.hasInnerQuantifier = true
        }
      }
      if (q) i = q.endIdx - 1
      continue
    }

    const q = readQuantifierAfter(pattern, i)
    if (q) {
      if (q.isUnboundedOrMulti && groupStack.length > 0) {
        groupStack[groupStack.length - 1]!.hasInnerQuantifier = true
      }
      i = q.endIdx - 1
    }
  }

  if (/\.\*.*\.\*/.test(pattern)) {
    findings.push('Multiple greedy .* wildcards in sequence can cause quadratic/exponential backtracking on non-matching input.')
  }

  const uniqueFindings = Array.from(new Set(findings))
  const risk: RedosRiskReport['risk'] =
    uniqueFindings.length === 0
      ? 'none-detected'
      : uniqueFindings.some((f) => f.includes('Nested quantifier'))
        ? 'high'
        : 'medium'

  return { risk, findings: uniqueFindings }
}

const ESCAPE_DESCRIPTIONS: Record<string, string> = {
  '\\d': 'Digit character [0-9]',
  '\\D': 'Non-digit character [^0-9]',
  '\\w': 'Word character [A-Za-z0-9_]',
  '\\W': 'Non-word character',
  '\\s': 'Whitespace character (space, tab, newline)',
  '\\S': 'Non-whitespace character',
  '\\b': 'Word boundary position',
  '\\B': 'Non-word boundary position',
  '\\n': 'Newline character',
  '\\r': 'Carriage return',
  '\\t': 'Tab character',
}

/**
 * Generates a token-by-token human-readable explanation of a regex pattern (Regex101-style).
 */
export function explainRegexPattern(pattern: string): RegexTokenExplanation[] {
  const out: RegexTokenExplanation[] = []
  let i = 0
  let groupCounter = 0

  while (i < pattern.length) {
    const ch = pattern[i]!

    if (ch === '\\' && i + 1 < pattern.length) {
      const two = pattern.slice(i, i + 2)
      out.push({
        token: two,
        description: ESCAPE_DESCRIPTIONS[two] ?? `Escaped literal "${pattern[i + 1]}"`,
      })
      i += 2
      continue
    }

    if (ch === '[') {
      let j = i + 1
      while (j < pattern.length) {
        if (pattern[j] === '\\') {
          j += 2
          continue
        }
        if (pattern[j] === ']') {
          j++
          break
        }
        j++
      }
      const cls = pattern.slice(i, j)
      const negated = cls.startsWith('[^')
      out.push({
        token: cls,
        description: `${negated ? 'Negated character class — matches any character NOT in' : 'Character class — matches any single character in'} ${cls}`,
      })
      i = j
      continue
    }

    if (ch === '(') {
      const rest = pattern.slice(i)
      const named = rest.match(/^\(\?<([A-Za-z0-9_]+)>/)
      if (named) {
        groupCounter++
        out.push({
          token: named[0],
          description: `Named capturing group #${groupCounter} "${named[1]}"`,
        })
        i += named[0].length
      } else if (rest.startsWith('(?:')) {
        out.push({ token: '(?:', description: 'Non-capturing group start' })
        i += 3
      } else if (rest.startsWith('(?=')) {
        out.push({ token: '(?=', description: 'Positive lookahead assertion' })
        i += 3
      } else if (rest.startsWith('(?!')) {
        out.push({ token: '(?!', description: 'Negative lookahead assertion' })
        i += 3
      } else if (rest.startsWith('(?<=')) {
        out.push({ token: '(?<=', description: 'Positive lookbehind assertion' })
        i += 4
      } else if (rest.startsWith('(?<!')) {
        out.push({ token: '(?<!', description: 'Negative lookbehind assertion' })
        i += 4
      } else {
        groupCounter++
        out.push({ token: '(', description: `Capturing group #${groupCounter} start` })
        i++
      }
      continue
    }

    if (ch === ')') {
      out.push({ token: ')', description: 'Group end' })
      i++
      continue
    }

    if (ch === '^') {
      out.push({ token: '^', description: 'Start of string or line (with /m flag)' })
      i++
      continue
    }

    if (ch === '$') {
      out.push({ token: '$', description: 'End of string or line (with /m flag)' })
      i++
      continue
    }

    if (ch === '.') {
      out.push({ token: '.', description: 'Wildcard — matches any character (except newline without /s)' })
      i++
      continue
    }

    if (ch === '|') {
      out.push({ token: '|', description: 'Alternation (OR) — matches previous or next branch' })
      i++
      continue
    }

    if (ch === '+' || ch === '*' || ch === '?') {
      const lazy = pattern[i + 1] === '?'
      const tok = lazy ? `${ch}?` : ch
      const label =
        ch === '+'
          ? '1 or more times'
          : ch === '*'
            ? '0 or more times'
            : '0 or 1 time (optional)'
      out.push({
        token: tok,
        description: `Quantifier: matches ${label}${lazy ? ' (lazy / non-greedy)' : ' (greedy)'}`,
      })
      i += tok.length
      continue
    }

    if (ch === '{') {
      const m = pattern.slice(i).match(/^\{(\d+)(?:,(\d*))?\}\??/)
      if (m) {
        const min = m[1]
        const max = m[2]
        const desc =
          max === undefined
            ? `Exactly ${min} times`
            : max === ''
              ? `${min} or more times`
              : `Between ${min} and ${max} times`
        out.push({
          token: m[0],
          description: `Quantifier: ${desc}${m[0].endsWith('?') ? ' (lazy)' : ''}`,
        })
        i += m[0].length
        continue
      }
    }

    // Group consecutive literal characters
    let j = i + 1
    while (j < pattern.length && !'\\[(^$.|+*{)?'.includes(pattern[j]!)) {
      j++
    }
    const lit = pattern.slice(i, j)
    out.push({ token: lit, description: `Matches literal "${lit}"` })
    i = j
  }

  return out
}

export function evaluateRegexMatches(
  pattern: string,
  flags: string,
  testText: string,
  replacement?: string,
): {
  valid: boolean
  matches: RegexMatchItem[]
  substituted?: string
  durationMs: number
  error?: string
} {
  if (!pattern) return { valid: true, matches: [], substituted: testText, durationMs: 0 }
  const started = performance.now()
  try {
    const cleanFlags = Array.from(new Set(flags.replace(/[^gimsuvyd]/g, '').split(''))).join('')
    const execFlags = cleanFlags.includes('g') ? cleanFlags : `${cleanFlags}g`
    const re = new RegExp(pattern, execFlags)
    const matches: RegexMatchItem[] = []
    let m: RegExpExecArray | null
    let guard = 0
    const maxMatches = cleanFlags.includes('g') ? 500 : 1

    while ((m = re.exec(testText)) !== null && guard < maxMatches) {
      guard++
      matches.push({
        index: m.index,
        end: m.index + m[0].length,
        match: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? { ...m.groups } : undefined,
      })
      if (m[0] === '') re.lastIndex++
    }

    let substituted: string | undefined
    if (replacement !== undefined) {
      const replaceRe = new RegExp(pattern, cleanFlags)
      substituted = testText.replace(replaceRe, replacement)
    }

    return {
      valid: true,
      matches,
      substituted,
      durationMs: Number((performance.now() - started).toFixed(2)),
    }
  } catch (e) {
    return {
      valid: false,
      matches: [],
      durationMs: Number((performance.now() - started).toFixed(2)),
      error: e instanceof Error ? e.message : String(e),
    }
  }
}
