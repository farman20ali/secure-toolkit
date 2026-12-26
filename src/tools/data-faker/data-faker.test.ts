import { describe, expect, it } from 'vitest'
import {
  formatDatasetOutput,
  generateFakeDataset,
  generateRandomHexColor,
  generateTestCardNumber,
  randomIntRange,
  renderFakerTemplate,
} from './data-faker.logic'

describe('Developer Data Faker & Random Studio', () => {
  it('generates structured datasets in JSON, CSV, and SQL formats', () => {
    const rows = generateFakeDataset(
      [
        { id: '1', name: 'id', type: 'uuid' },
        { id: '2', name: 'email', type: 'email' },
        { id: '3', name: 'active', type: 'boolean' },
      ],
      4,
    )
    expect(rows).toHaveLength(4)
    expect(rows[0]?.email).toContain('@')

    const csv = formatDatasetOutput(rows, 'csv')
    expect(csv.split('\n')).toHaveLength(5)

    const sql = formatDatasetOutput(rows, 'sql', 'users')
    expect(sql).toContain('INSERT INTO users (id, email, active) VALUES')
  })

  it('renders Insomnia-style templates and generates Luhn-valid synthetic Visa cards & hex colors', () => {
    const rendered = renderFakerTemplate('{"num":{{randomInt(10,20)}},"role":"{{pick(admin,user)}}"}', 1)
    const obj = JSON.parse(rendered) as { num: number; role: string }
    expect(obj.num).toBeGreaterThanOrEqual(10)
    expect(obj.num).toBeLessThanOrEqual(20)
    expect(['admin', 'user']).toContain(obj.role)

    expect(generateRandomHexColor()).toMatch(/^#[0-9A-F]{6}$/)
    expect(randomIntRange(5, 5)).toBe(5)

    const digits = generateTestCardNumber().replace(/-/g, '').split('').map(Number)
    expect(digits).toHaveLength(16)
    let sum = 0
    for (let i = digits.length - 1, alt = false; i >= 0; i--, alt = !alt) {
      let d = digits[i]!
      if (alt) {
        d *= 2
        if (d > 9) d -= 9
      }
      sum += d
    }
    expect(sum % 10).toBe(0)
  })
})
