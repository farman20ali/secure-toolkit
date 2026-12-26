import { describe, expect, it } from 'vitest'
import { decodeHtmlEntities, encodeHtmlEntities, markdownToHtml, sanitizeHtmlSafe } from './html-markdown.logic'
import { parsePhoneNumber, validateAndParseIban } from '../iban-phone/iban-phone.logic'
import { auditChmodSecurity, chmodMatrixToOctal, chmodMatrixToSymbolic, chmodOctalToMatrix } from '../chmod-ports/chmod-ports.logic'
import { analyzeCronExpression, transformList } from '../cron-list/cron-list.logic'

describe('Phase 3 web, iban, chmod, and cron logic', () => {
  it('encodes, decodes, and sanitizes HTML & Markdown safely', () => {
    expect(encodeHtmlEntities('<script>"a"</script>')).toBe('&lt;script&gt;&quot;a&quot;&lt;/script&gt;')
    expect(decodeHtmlEntities('&lt;div&gt;Hi&lt;/div&gt;')).toBe('<div>Hi</div>')
    const san = sanitizeHtmlSafe('<p onclick="alert(1)">Hello</p><script>evil()</script><a href="javascript:alert(1)">x</a>')
    expect(san.sanitized).not.toContain('script')
    expect(san.sanitized).not.toContain('onclick')
    expect(san.sanitized).not.toContain('javascript:')
    expect(san.removedWarnings.length).toBeGreaterThanOrEqual(3)

    const md = markdownToHtml('# Title\n\n- **Bold** item')
    expect(md.html).toContain('<h1>Title</h1>')
    expect(md.html).toContain('<strong>Bold</strong>')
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

  it('parses cron expressions and transforms lists', () => {
    const cron = analyzeCronExpression('0 */6 * * *', 3, new Date('2026-01-01T00:00:00Z'))
    expect(cron.valid).toBe(true)
    expect(cron.nextRuns).toHaveLength(3)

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
