export interface RegexMatchItem {
  index: number
  match: string
  groups: string[]
  namedGroups?: Record<string, string>
}

export interface RedosRiskReport {
  risk: 'none-detected' | 'medium' | 'high'
  findings: string[]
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

export function evaluateRegexMatches(
  pattern: string,
  flags: string,
  testText: string,
): { valid: boolean; matches: RegexMatchItem[]; error?: string } {
  if (!pattern) return { valid: true, matches: [] }
  try {
    const safeFlags = flags.includes('g') ? flags : `${flags}g`
    const re = new RegExp(pattern, safeFlags)
    const matches: RegexMatchItem[] = []
    let m: RegExpExecArray | null
    let guard = 0
    while ((m = re.exec(testText)) !== null && guard < 500) {
      guard++
      matches.push({
        index: m.index,
        match: m[0],
        groups: m.slice(1).map((g) => g ?? ''),
        namedGroups: m.groups ? { ...m.groups } : undefined,
      })
      if (m[0] === '') re.lastIndex++
    }
    return { valid: true, matches }
  } catch (e) {
    return { valid: false, matches: [], error: e instanceof Error ? e.message : String(e) }
  }
}
