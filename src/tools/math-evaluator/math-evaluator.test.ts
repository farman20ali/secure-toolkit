import { describe, expect, it } from 'vitest'
import { evaluateMathExpression } from './math-evaluator.logic'

describe('evaluateMathExpression', () => {
  it('evaluates operator precedence, parentheses, and exponents', () => {
    expect(evaluateMathExpression('2 + 3 * 4 ^ 2')).toBe(50)
    expect(evaluateMathExpression('(2 + 3) * 4')).toBe(20)
    expect(evaluateMathExpression('2 ^ 3 ^ 2')).toBe(512)
  })

  it('supports scientific functions, constants, and factorials', () => {
    expect(evaluateMathExpression('sqrt(144) + 5!')).toBe(132)
    expect(evaluateMathExpression('round(pi * 100) / 100')).toBe(3.14)
    expect(evaluateMathExpression('max(10, 42, 7)')).toBe(42)
  })

  it('rejects invalid expressions and division by zero', () => {
    expect(() => evaluateMathExpression('10 / 0')).toThrow()
    expect(() => evaluateMathExpression('alert(1)')).toThrow()
    expect(() => evaluateMathExpression('')).toThrow()
  })
})
