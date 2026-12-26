import { describe, expect, it } from 'vitest'
import {
  auditChmodSecurity,
  chmodMatrixToOctal,
  chmodMatrixToSymbolic,
  chmodOctalToMatrix,
  chmodSymbolicToMatrix,
  explainChmodConditions,
} from './chmod-ports.logic'

describe('Linux Chmod Converter & Conditions Explainer', () => {
  it('converts octal codes ↔ symbolic modes bidirectionally including special bits', () => {
    const m755 = chmodOctalToMatrix('755')
    expect(chmodMatrixToOctal(m755)).toBe('755')
    expect(chmodMatrixToSymbolic(m755)).toBe('rwxr-xr-x')

    const mFromSym = chmodSymbolicToMatrix('-rwxr-xr-x')
    expect(chmodMatrixToOctal(mFromSym)).toBe('755')

    const m4755 = chmodSymbolicToMatrix('rwsr-xr-x')
    expect(chmodMatrixToOctal(m4755)).toBe('4755')
    expect(m4755.special.setuid).toBe(true)

    const m1777 = chmodSymbolicToMatrix('drwxrwxrwt')
    expect(chmodMatrixToOctal(m1777)).toBe('1777')
    expect(m1777.special.sticky).toBe(true)
  })

  it('produces plain-English conditions and audits unsafe permissions', () => {
    const m600 = chmodOctalToMatrix('600')
    const explained600 = explainChmodConditions(m600)
    expect(explained600.octal).toBe('600')
    expect(explained600.symbolic).toBe('rw-------')
    expect(explained600.conditions).toHaveLength(4)
    expect(explained600.conditions[0]?.accessText).toContain('Read, Write')
    expect(explained600.conditions[2]?.accessText).toContain('No access')
    expect(auditChmodSecurity(m600)[0]?.level).toBe('ok')

    const m777 = chmodOctalToMatrix('777')
    expect(auditChmodSecurity(m777).some((a) => a.level === 'danger')).toBe(true)
    const explained777 = explainChmodConditions(m777)
    expect(explained777.conditions[2]?.explanation).toContain('ANY local user')
  })
})
