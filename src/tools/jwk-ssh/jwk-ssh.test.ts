import { describe, expect, it } from 'vitest'
import { convertJwkToPem, convertPemToJwk, inspectOpenSshPublicKey } from './jwk-ssh.logic'

describe('JWK ↔ PEM & OpenSSH Key Inspector', () => {
  it('converts ECDSA P-256 JWK to PEM and back with identical RFC 7638 thumbprint', async () => {
    const sampleJwk = JSON.stringify({
      kty: 'EC',
      crv: 'P-256',
      x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4',
      y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM',
      ext: true,
    })
    const toPem = await convertJwkToPem(sampleJwk)
    expect(toPem.pem).toContain('BEGIN PUBLIC KEY')
    expect(toPem.thumbprint.length).toBeGreaterThan(20)

    const backToJwk = await convertPemToJwk(toPem.pem, 'EC-P256')
    expect(backToJwk.jwk.kty).toBe('EC')
    expect(backToJwk.thumbprint).toBe(toPem.thumbprint)
  })

  it('parses OpenSSH Ed25519 public key and calculates SHA-256 fingerprint', async () => {
    const ssh = await inspectOpenSshPublicKey(
      'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl devops@secure-toolkit',
    )
    expect(ssh.algorithm).toBe('ssh-ed25519')
    expect(ssh.keyBits).toBe(256)
    expect(ssh.comment).toBe('devops@secure-toolkit')
    expect(ssh.sha256Fingerprint).toMatch(/^SHA256:/)
  })
})
