import { describe, expect, it } from 'vitest'
import { decodeSamlPayload, generateOAuthPkceBundle } from './oauth-saml.logic'

describe('OAuth PKCE & SAML 2.0 Debugger', () => {
  it('generates PKCE S256 verifier, challenge, and auth URL', async () => {
    const res = await generateOAuthPkceBundle({
      authorizeEndpoint: 'https://auth.example.com/authorize',
      clientId: 'client-123',
      redirectUri: 'https://app.example.com/cb',
      scope: 'openid profile',
    })
    expect(res.codeVerifier.length).toBeGreaterThanOrEqual(43)
    expect(res.codeChallengeS256.length).toBe(43)
    expect(res.authorizationUrl).toContain('code_challenge_method=S256')
    expect(res.authorizationUrl).toContain('client_id=client-123')
  })

  it('decodes Base64 SAML responses and flags missing XML signature', async () => {
    const xml = `<samlp:Response xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion"><saml:Issuer>https://idp.test</saml:Issuer><saml:Assertion><saml:Subject><saml:NameID>user@test.io</saml:NameID></saml:Subject></saml:Assertion></samlp:Response>`
    const res = await decodeSamlPayload(btoa(xml))
    expect(res.issuer).toBe('https://idp.test')
    expect(res.nameId).toBe('user@test.io')
    expect(res.warnings.some((w) => w.includes('Signature'))).toBe(true)
  })
})
