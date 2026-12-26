import { describe, expect, it } from 'vitest'
import { parseFlexibleDate } from '../datetime-converter/datetime-converter.logic'
import { hslToRgb, parseColorString, rgbToCmyk, rgbToHex, rgbToHsl, wcagContrastRatio } from '../color-converter/color-converter.logic'
import { analyzeRedosRisk, evaluateRegexMatches } from '../regex-tester/regex-tester.logic'
import { convertDockerRunToCompose } from '../docker-compose/docker-compose.logic'
import { generateSvgPlaceholder, sanitizeSvgSafe } from '../svg-studio/svg-studio.logic'
import { inspectPdfBytes } from '../pdf-inspector/pdf-inspector.logic'
import { computeStructuralJsonDiff, parseStructuredData, serializeStructuredData } from '../data-converter/data-converter.logic'

describe('Phase 4 structured, color, regex, docker, svg, pdf logic', () => {
  it('parses dates across unix, ISO, and Excel serials', () => {
    const res = parseFlexibleDate('1700000000', 'auto', 1700000000 * 1000)
    expect(res.valid).toBe(true)
    expect(res.isoUtc).toBe('2023-11-14T22:13:20.000Z')
    const excel = parseFlexibleDate('45244', 'excel')
    expect(excel.valid).toBe(true)
  })

  it('converts colors and evaluates WCAG contrast ratios', () => {
    const rgb = parseColorString('#10B981')!
    expect(rgbToHex(rgb)).toBe('#10B981')
    const hsl = rgbToHsl(rgb)
    expect(hslToRgb(hsl).g).toBeGreaterThan(170)
    expect(rgbToCmyk({ r: 0, g: 0, b: 0 }).k).toBe(100)
    const contrast = wcagContrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })
    expect(contrast.ratio).toBeCloseTo(21)
    expect(contrast.aaaNormal).toBe(true)
  })

  it('evaluates regex matches and flags nested/double-wrapped ReDoS patterns', () => {
    const redos = analyzeRedosRisk('(a+)+b')
    expect(redos.risk).toBe('high')
    const nested = analyzeRedosRisk('((a+))+$')
    expect(nested.risk).toBe('high')
    const clean = analyzeRedosRisk('^[a-z]+$')
    expect(clean.risk).toBe('none-detected')
    const matches = evaluateRegexMatches('(\\w+)=(\\d+)', 'g', 'a=1 b=22')
    expect(matches.valid).toBe(true)
    expect(matches.matches).toHaveLength(2)
    expect(matches.matches[1]?.groups).toEqual(['b', '22'])
  })

  it('converts docker run to compose and flags privileged/socket risks', () => {
    const res = convertDockerRunToCompose('docker run -d --name web --privileged -p 8080:80 -v /var/run/docker.sock:/var/run/docker.sock nginx:latest')
    expect(res.yaml).toContain('privileged: true')
    expect(res.yaml).toContain('8080:80')
    expect(res.findings.some((f) => f.level === 'danger')).toBe(true)
  })

  it('generates and sanitizes SVGs against script, animate, and encoded URI bypasses', () => {
    const svg = generateSvgPlaceholder({ width: 200, height: 100, bgColor: '#111', textColor: '#fff', text: 'Hi' })
    expect(svg).toContain('width="200"')
    const clean = sanitizeSvgSafe(
      '<svg onload="alert(1)"><script>evil()</script><animate onbegin="alert(1)"/><img/src=x/onerror=alert(1)><a xlink:href="java&#x73;cript:alert(1)"><rect width="10" height="10"/></a></svg>',
    )
    expect(clean.sanitized).not.toContain('script')
    expect(clean.sanitized).not.toContain('onload')
    expect(clean.sanitized).not.toContain('onerror')
    expect(clean.sanitized).not.toContain('onbegin')
    expect(clean.sanitized).not.toContain('javascript:')
    expect(clean.warnings.length).toBeGreaterThanOrEqual(3)
  })

  it('inspects PDF signatures and flags embedded JS/OpenAction', () => {
    const samplePdf = '%PDF-1.7\n1 0 obj << /Type /Page >> endobj\n2 0 obj << /Type /Sig /SubFilter /adbe.pkcs7.detached /Name (Alice) /ByteRange [0 10 20 30] >> endobj\n3 0 obj << /OpenAction 4 0 R /JS (app.alert(1)) >> endobj'
    const report = inspectPdfBytes(new TextEncoder().encode(samplePdf))
    expect(report.isPdf).toBe(true)
    expect(report.version).toBe('1.7')
    expect(report.signatures).toHaveLength(1)
    expect(report.signatures[0]?.name).toBe('Alice')
    expect(report.securityWarnings.length).toBeGreaterThanOrEqual(2)
  })

  it('converts JSON/YAML/TOML/XML/CSV and diffs JSON structurally', () => {
    const yamlStr = serializeStructuredData({ app: 'sec', port: 443 }, 'yaml')
    const parsedYaml = parseStructuredData(yamlStr, 'yaml')
    const tomlStr = serializeStructuredData(parsedYaml, 'toml')
    expect(parseStructuredData(tomlStr, 'toml')).toEqual({ app: 'sec', port: 443 })

    const csv = serializeStructuredData([{ name: '=cmd()', safe: 'ok' }], 'csv', { neutralizeCsvFormulas: true })
    expect(csv).toContain(`"'=cmd()"`)

    const diff = computeStructuralJsonDiff({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 })
    expect(diff).toHaveLength(2)
  })
})
