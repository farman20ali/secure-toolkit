export interface RegexMatchItem {
  index: number
  match: string
  groups: string[]
  namedGroups?: Record<string, string>
}

export interface RedosRiskReport {
  risk: 'safe' | 'medium' | 'high'
  findings: string[]
}

export function analyzeRedosRisk(pattern: string): RedosRiskReport {
  const findings: string[] = []

  // Nested quantifiers like (a+)+, (.*)+, ([a-z]+)*, (a{1,5})+
  if (/\([^)]*[+*][^)]*\)[+*?]|\([^)]*\{\d+,?\d*\}[^)]*\)[+*]/.test(pattern)) {
    findings.push('Nested quantifier detected (e.g. (a+)+ or (.*)*) — classic catastrophic backtracking (ReDoS) pattern.')
  }
  // Multiple consecutive greedy wildcards like .*.*
  if (/\.\*.*\.\*/.test(pattern)) {
    findings.push('Multiple greedy .* wildcards in sequence can cause quadratic/exponential backtracking on non-matching input.')
  }
  // Overlapping alternation with quantifier e.g. (a|a)+ or (\w|\d)+
  if (/\([^)]*\|[^)]*\)[+*]/.test(pattern)) {
    findings.push('Quantified alternation group (e.g. (x|y)+) — verify branches are mutually exclusive to avoid ReDoS.')
  }

  return {
    risk: findings.length === 0 ? 'safe' : findings.some((f) => f.includes('Nested quantifier')) ? 'high' : 'medium',
    findings,
  }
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
