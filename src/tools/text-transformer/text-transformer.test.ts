import { describe, expect, it } from 'vitest'
import {
  binaryToText,
  convertCases,
  renderAsciiBanner,
  slugifyText,
  textToBinary,
  textToNato,
  textToUnicodeEntities,
  toNumeronym,
} from './text-transformer.logic'

describe('text-transformer.logic', () => {
  it('transforms cases, slugs, and numeronyms', () => {
    const cases = convertCases('helloWorld_test-case')
    expect(cases.snake_case).toBe('hello_world_test_case')
    expect(cases['kebab-case']).toBe('hello-world-test-case')
    expect(cases.PascalCase).toBe('HelloWorldTestCase')
    expect(slugifyText('Café & Security 2026!')).toBe('cafe-security-2026')
    expect(toNumeronym('kubernetes internationalization')).toBe('k8s i18n')
  })

  it('converts text to NATO, binary, unicode, and ASCII banner', () => {
    expect(textToNato('AB1')).toBe('Alfa Bravo One')
    const bin = textToBinary('Hi')
    expect(binaryToText(bin)).toBe('Hi')
    expect(textToUnicodeEntities('A').codePoints).toBe('U+0041')
    expect(renderAsciiBanner('HI').split('\n')).toHaveLength(5)
    expect(renderAsciiBanner('HI', '#', 'slant', 2).split('\n')).toHaveLength(10)
    const boxed = renderAsciiBanner('OK', '█', 'box', 3)
    const boxedLines = boxed.split('\n')
    expect(boxedLines).toHaveLength(17) // 5 * 3 rows + 2 borders
    expect(boxedLines[0]?.startsWith('+')).toBe(true)
  })
})
