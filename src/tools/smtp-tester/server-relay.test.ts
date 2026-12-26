import { describe, expect, it } from 'vitest'
import { buildMergePreview, detectEmailColumn, parseCSV, parseRecipientList } from './smtp-tester.logic'

describe('smtp-tester recipient & CSV merge helpers', () => {
  it('parses comma/semicolon/newline separated recipient lists', () => {
    expect(parseRecipientList('a@example.com, b@example.com; c@example.com')).toEqual([
      'a@example.com',
      'b@example.com',
      'c@example.com',
    ])
  })

  it('parses CSV rows and builds mail-merge previews with CC and BCC', () => {
    const csv = parseCSV('Name,Email,CC\nAlice,alice@example.com,lead@example.com')
    expect(detectEmailColumn(csv.headers)).toBe('email')
    const preview = buildMergePreview(
      csv.rows[0]!,
      'email',
      'Hello {{name}}',
      'Welcome {{name}}',
      'cc',
      'audit@example.com',
    )
    expect(preview.to).toBe('alice@example.com')
    expect(preview.cc).toBe('lead@example.com')
    expect(preview.bcc).toBe('audit@example.com')
    expect(preview.subject).toBe('Hello Alice')
  })
})
