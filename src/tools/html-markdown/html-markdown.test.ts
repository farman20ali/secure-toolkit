import { describe, expect, it } from 'vitest'
import { decodeHtmlEntities, encodeHtmlEntities, htmlToMarkdown, markdownToHtml, sanitizeHtmlSafe } from './html-markdown.logic'
import { parsePhoneNumber, validateAndParseIban } from '../iban-phone/iban-phone.logic'
import { auditChmodSecurity, chmodMatrixToOctal, chmodMatrixToSymbolic, chmodOctalToMatrix } from '../chmod-ports/chmod-ports.logic'
import { analyzeCronExpression, transformList } from '../cron-list/cron-list.logic'

describe('Phase 3 web, iban, chmod, and cron logic', () => {
  it('encodes, decodes, and sanitizes HTML & Markdown against XSS bypasses', () => {
    expect(encodeHtmlEntities('<script>"a"</script>')).toBe('&lt;script&gt;&quot;a&quot;&lt;/script&gt;')
    expect(decodeHtmlEntities('&lt;div&gt;Hi&lt;/div&gt;')).toBe('<div>Hi</div>')

    const san = sanitizeHtmlSafe(
      '<p onclick="alert(1)">Hello</p><script>evil()</script><img/src="x"/onerror=alert(1)><img/onerror=alert(1) src=x><a href=javascript:alert(1)>a</a><a href="java&#x73;cript:alert(1)">b</a>',
    )
    expect(san.sanitized).not.toContain('script')
    expect(san.sanitized).not.toContain('onclick')
    expect(san.sanitized).not.toContain('onerror')
    expect(san.sanitized).not.toContain('javascript:')
    expect(san.removedWarnings.length).toBeGreaterThanOrEqual(3)

    const md = markdownToHtml('# Title\n\n- **Bold** ~~Old~~ [bad](java&#x73;cript:alert(1))\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n<img/src="x"/onerror=alert(1)>')
    expect(md.html).toContain('<h1>Title</h1>')
    expect(md.html).toContain('<strong>Bold</strong>')
    expect(md.html).toContain('<del>Old</del>')
    expect(md.html).toContain('<table>')
    expect(md.html).not.toContain('javascript:')
    expect(md.html).not.toContain('onerror')

    const roundTrip = htmlToMarkdown('<h2>Notes</h2><p>Hello <strong>World</strong></p><ul><li>One</li><li>Two</li></ul><script>evil()</script>')
    expect(roundTrip.markdown).toContain('## Notes')
    expect(roundTrip.markdown).toContain('**World**')
    expect(roundTrip.markdown).toContain('- One')
    expect(roundTrip.markdown).not.toContain('evil()')
    expect(roundTrip.warnings.length).toBeGreaterThanOrEqual(1)

    // URLs containing underscores must remain intact without turning into <em> tags
    const urlUnder = markdownToHtml('[Guide](https://example.com/my_file_name.png) and ==highlight== and \\*escaped\\*')
    expect(urlUnder.html).toContain('href="https://example.com/my_file_name.png"')
    expect(urlUnder.html).toContain('<mark>highlight</mark>')
    expect(urlUnder.html).not.toContain('<em>file</em>')

    // Safe inline SVG stays intact while unsafe script inside SVG is stripped
    const svgCheck = sanitizeHtmlSafe('<svg width="40" height="40"><rect width="40" height="40"/><script>xss()</script></svg>')
    expect(svgCheck.sanitized).toContain('<svg')
    expect(svgCheck.sanitized).toContain('<rect')
    expect(svgCheck.sanitized).not.toContain('script')
    expect(svgCheck.removedWarnings.length).toBeGreaterThanOrEqual(1)
  })

  it('validates IBAN via MOD-97 and parses phone numbers', () => {
    const valid = validateAndParseIban('DE89 3704 0044 0532 0130 00')
    expect(valid.valid).toBe(true)
    expect(valid.countryCode).toBe('DE')

    const bad = validateAndParseIban('DE89 3704 0044 0532 0130 01')
    expect(bad.valid).toBe(false)

    const phone = parsePhoneNumber('+1 415 555 2671')
    expect(phone.valid).toBe(true)
    expect(phone.e164).toBe('+14155552671')
  })

  it('converts chmod octal/symbolic and audits 777 risks', () => {
    const m755 = chmodOctalToMatrix('755')
    expect(chmodMatrixToOctal(m755)).toBe('755')
    expect(chmodMatrixToSymbolic(m755)).toBe('rwxr-xr-x')
    const m777 = chmodOctalToMatrix('777')
    expect(auditChmodSecurity(m777)[0]?.level).toBe('danger')
  })

  it('parses cron expressions including dom+dow OR, 7, names, and @daily', () => {
    const cron = analyzeCronExpression('0 */6 * * *', 3, new Date('2026-01-01T00:00:00Z'))
    expect(cron.valid).toBe(true)
    expect(cron.nextRuns).toHaveLength(3)

    // Standard Vixie cron: 13th OR any Friday -> 2027-01-01 is Friday
    const orCron = analyzeCronExpression('0 0 13 * 5', 3, new Date('2026-12-26T00:00:00Z'))
    expect(orCron.valid).toBe(true)
    expect(orCron.nextRuns[0]).toBe('2027-01-01 00:00 UTC')

    const namedCron = analyzeCronExpression('0 9 * JAN MON-FRI', 2, new Date('2026-12-26T00:00:00Z'))
    expect(namedCron.valid).toBe(true)
    expect(namedCron.nextRuns[0]).toBe('2027-01-01 09:00 UTC')

    const sundaySeven = analyzeCronExpression('0 0 * * 7', 1, new Date('2026-12-26T00:00:00Z'))
    expect(sundaySeven.valid).toBe(true)
    expect(sundaySeven.nextRuns[0]).toBe('2026-12-27 00:00 UTC')

    const dailyMacro = analyzeCronExpression('@daily', 1, new Date('2026-12-26T12:00:00Z'))
    expect(dailyMacro.valid).toBe(true)
    expect(dailyMacro.nextRuns[0]).toBe('2026-12-27 00:00 UTC')

    const list = transformList('b\na\na\n  c  ', {
      trimItems: true,
      removeEmpty: true,
      deduplicate: true,
      sort: 'asc',
      caseMode: 'upper',
      prefix: '"',
      suffix: '"',
      separator: ', ',
    })
    expect(list.output).toBe('"A", "B", "C"')
    expect(list.count).toBe(3)
  })
})
