import { describe, expect, it } from 'vitest'
import { evaluateMathExpression } from './math-evaluator.logic'

describe('evaluateMathExpression', () => {
  it('evaluates operator precedence, parentheses, and exponents', () => {
    expect(evaluateMathExpression('2 + 3 * 4 ^ 2')).toBe(50)
    expect(evaluateMathExpression('(2 + 3) * 4')).toBe(20)
    expect(evaluateMathExpression('2 ^ 3 ^ 2')).toBe(512)
  })

  it('supports scientific functions, constants, factorials, and Unicode math symbols', () => {
    expect(evaluateMathExpression('sqrt(144) + 5!')).toBe(132)
    expect(evaluateMathExpression('round(pi * 100) / 100')).toBe(3.14)
    expect(evaluateMathExpression('max(10, 42, 7)')).toBe(42)
    expect(evaluateMathExpression('√144 + ∛27 × 2 ÷ 1')).toBe(18)
    expect(evaluateMathExpression('√(9 + 16) + 3²')).toBe(14)
    expect(evaluateMathExpression('hypot(3, 4)')).toBe(5)
    expect(evaluateMathExpression('nthroot(81, 4)')).toBe(3)
  })

  it('rejects invalid expressions and division by zero', () => {
    expect(() => evaluateMathExpression('10 / 0')).toThrow()
    expect(() => evaluateMathExpression('alert(1)')).toThrow()
    expect(() => evaluateMathExpression('')).toThrow()
  })
})
