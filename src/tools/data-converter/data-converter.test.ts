import { describe, expect, it } from 'vitest'
import { addDateOffset, formatDateWithPattern, parseFlexibleDate } from '../datetime-converter/datetime-converter.logic'
import {
  extractDominantColorsFromPixels,
  generateColorCombinations,
  generateColorShades,
  hslToRgb,
  parseColorString,
  rgbToCmyk,
  rgbToHex,
  rgbToHsl,
  wcagContrastRatio,
} from '../color-converter/color-converter.logic'
import { analyzeRedosRisk, evaluateRegexMatches, explainRegexPattern } from '../regex-tester/regex-tester.logic'
import { convertComposeToSwarm, convertDockerRunToCompose } from '../docker-compose/docker-compose.logic'
import gitCommandsData from '../../data/git-commands.json'
import dockerCommandsData from '../../data/docker-commands.json'
import regexCheatsheetData from '../../data/regex-cheatsheet.json'
import httpStatusesData from '../../data/http-status-codes.json'
import mimeTypesData from '../../data/mime-types.json'
import { generateSvgPlaceholder, sanitizeSvgSafe } from '../svg-studio/svg-studio.logic'
import { inspectPdfBytes } from '../pdf-inspector/pdf-inspector.logic'
import { computeStructuralJsonDiff, parseStructuredData, serializeStructuredData } from '../data-converter/data-converter.logic'

describe('Phase 4 structured, color, regex, docker, svg, pdf logic', () => {
  it('parses dates across unix, ISO, and Excel serials', () => {
    const res = parseFlexibleDate('1700000000', 'auto', 1700000000 * 1000)
    expect(res.valid).toBe(true)
    expect(res.isoUtc).toBe('2023-11-14T22:13:20.000Z')
    expect(res.isoWeek).toBeGreaterThanOrEqual(1)
    expect(res.unicodeCalendars?.length).toBeGreaterThanOrEqual(4)
    const excel = parseFlexibleDate('45244', 'excel')
    expect(excel.valid).toBe(true)

    const plusWeek = addDateOffset(new Date('2026-12-26T00:00:00Z'), 1, 'weeks')
    expect(plusWeek.toISOString().startsWith('2027-01-02')).toBe(true)
    const minusDays = addDateOffset(new Date('2026-12-26T00:00:00Z'), -3, 'days')
    expect(minusDays.toISOString().startsWith('2026-12-23')).toBe(true)

    const sample = new Date('2026-12-26T15:04:09Z')
    expect(formatDateWithPattern(sample, 'yyyy-MM-dd HH:mm:ss', true)).toBe('2026-12-26 15:04:09')
    expect(formatDateWithPattern(sample, 'yyyy-dd-ss', true)).toBe('2026-26-09')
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

    expect(generateColorShades(rgb)).toHaveLength(9)
    const combos = generateColorCombinations(rgb)
    expect(combos).toHaveLength(6)
    expect(combos.some((c) => c.name === 'Complementary' && c.colors.length === 2)).toBe(true)
    const pixels = new Uint8ClampedArray([
      16, 185, 129, 255,
      16, 185, 129, 255,
      239, 68, 68, 255,
    ])
    const swatches = extractDominantColorsFromPixels(pixels, 4)
    expect(swatches.length).toBe(2)
    expect(swatches[0]?.hex).toBe('#10B981')
  })

  it('evaluates regex matches and flags nested/double-wrapped ReDoS patterns', () => {
    const redos = analyzeRedosRisk('(a+)+b')
    expect(redos.risk).toBe('high')
    const nested = analyzeRedosRisk('((a+))+$')
    expect(nested.risk).toBe('high')
    const clean = analyzeRedosRisk('^[a-z]+$')
    expect(clean.risk).toBe('none-detected')
    const matches = evaluateRegexMatches('(\\w+)=(\\d+)', 'g', 'a=1 b=22', '$1:$2')
    expect(matches.valid).toBe(true)
    expect(matches.matches).toHaveLength(2)
    expect(matches.matches[1]?.groups).toEqual(['b', '22'])
    expect(matches.substituted).toBe('a:1 b:22')
    const explained = explainRegexPattern('^(?<id>\\d+)+$')
    expect(explained.length).toBeGreaterThanOrEqual(4)
  })

  it('converts docker run + Compose to Swarm and loads reference JSON catalogs', () => {
    const res = convertDockerRunToCompose(
      'docker run -dit --name web --cpus=1.5 --privileged --mount type=bind,source=./cfg,target=/etc/cfg,readonly -p 8080:80 -v /var/run/docker.sock:/var/run/docker.sock nginx:latest node app.js',
    )
    expect(res.yaml).toContain('privileged: true')
    expect(res.yaml).toContain('8080:80')
    expect(res.yaml).toContain('stdin_open: true')
    expect(res.yaml).toContain('cpus: \'1.5\'')
    expect(res.yaml).toContain('./cfg:/etc/cfg:ro')
    expect(res.findings.some((f) => f.level === 'danger')).toBe(true)

    const swarm = convertComposeToSwarm(res.yaml, {
      stackName: 'prod',
      replicas: 3,
      parallelism: 1,
      updateDelay: '10s',
      failureAction: 'rollback',
      restartCondition: 'on-failure',
      placementConstraint: 'node.role == worker',
    })
    expect(swarm.swarmYaml).toContain('replicas: 3')
    expect(swarm.deployCommand).toContain('docker stack deploy')

    expect(gitCommandsData.length).toBeGreaterThanOrEqual(25)
    expect(gitCommandsData.every((g) => Boolean(g.useCase && g.note))).toBe(true)
    expect(dockerCommandsData.length).toBeGreaterThanOrEqual(20)
    expect(dockerCommandsData.every((d) => Boolean(d.useCase && d.note))).toBe(true)
    expect(regexCheatsheetData.length).toBeGreaterThanOrEqual(25)
    expect(httpStatusesData.length).toBeGreaterThanOrEqual(45)
    expect(mimeTypesData.length).toBeGreaterThanOrEqual(40)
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
