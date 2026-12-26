function arrayBufferToBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function base64ToUint8Array(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64.replace(/\s+/g, ''))
  const bytes = new Uint8Array(new ArrayBuffer(bin.length))
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function base64UrlEncode(bytes: Uint8Array): string {
  return arrayBufferToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function formatPemBlock(label: string, bytes: ArrayBuffer): string {
  const b64 = arrayBufferToBase64(bytes)
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`
}

function stripPemHeaders(pem: string): { kind: 'spki' | 'pkcs8'; der: Uint8Array } {
  const trimmed = pem.trim()
  const isPrivate = /BEGIN PRIVATE KEY/i.test(trimmed)
  const b64 = trimmed
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '')
  if (!b64) throw new Error('Invalid or empty PEM block')
  return { kind: isPrivate ? 'pkcs8' : 'spki', der: base64ToUint8Array(b64) }
}

function getWebCryptoImportAlg(jwk: JsonWebKey): AlgorithmIdentifier | RsaHashedImportParams | EcKeyImportParams {
  if (jwk.kty === 'RSA') {
    const algName = jwk.alg?.startsWith('PS') ? 'RSA-PSS' : jwk.alg?.startsWith('RSA-OAEP') ? 'RSA-OAEP' : 'RSASSA-PKCS1-v1_5'
    const hash = jwk.alg?.endsWith('512') ? 'SHA-512' : jwk.alg?.endsWith('384') ? 'SHA-384' : 'SHA-256'
    return { name: algName, hash }
  }
  if (jwk.kty === 'EC') {
    return { name: 'ECDSA', namedCurve: jwk.crv || 'P-256' }
  }
  if (jwk.kty === 'OKP' && jwk.crv === 'Ed25519') {
    return 'Ed25519'
  }
  throw new Error(`Unsupported JWK key type "${jwk.kty ?? 'unknown'}". Supports RSA, EC (P-256/P-384/P-521), and OKP (Ed25519).`)
}

/**
 * Computes RFC 7638 JWK SHA-256 Thumbprint (`jkt`).
 */
export async function computeJwkThumbprint(jwk: JsonWebKey): Promise<string> {
  let canonical: Record<string, string | undefined>
  if (jwk.kty === 'RSA') {
    canonical = { e: jwk.e, kty: jwk.kty, n: jwk.n }
  } else if (jwk.kty === 'EC') {
    canonical = { crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y }
  } else if (jwk.kty === 'OKP') {
    canonical = { crv: jwk.crv, kty: jwk.kty, x: jwk.x }
  } else {
    throw new Error('RFC 7638 thumbprint supports RSA, EC, or OKP keys.')
  }
  const json = JSON.stringify(canonical)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(json))
  return base64UrlEncode(new Uint8Array(digest))
}

export async function convertJwkToPem(jwkJson: string): Promise<{ pem: string; format: 'PUBLIC KEY' | 'PRIVATE KEY'; thumbprint: string }> {
  const jwk = JSON.parse(jwkJson) as JsonWebKey
  const isPrivate = Boolean(jwk.d)
  const alg = getWebCryptoImportAlg(jwk)
  const key = await crypto.subtle.importKey('jwk', jwk, alg, true, isPrivate ? [] : [])
  const exportFormat = isPrivate ? 'pkcs8' : 'spki'
  const der = await crypto.subtle.exportKey(exportFormat, key)
  const label = isPrivate ? 'PRIVATE KEY' : 'PUBLIC KEY'
  const thumbprint = await computeJwkThumbprint(jwk)
  return { pem: formatPemBlock(label, der), format: label, thumbprint }
}

export async function convertPemToJwk(
  pemText: string,
  algHint: 'EC-P256' | 'EC-P384' | 'RSA-256' | 'Ed25519' = 'EC-P256',
): Promise<{ jwk: JsonWebKey; thumbprint: string }> {
  const { kind, der } = stripPemHeaders(pemText)
  const algMap: Record<typeof algHint, AlgorithmIdentifier | RsaHashedImportParams | EcKeyImportParams> = {
    'EC-P256': { name: 'ECDSA', namedCurve: 'P-256' },
    'EC-P384': { name: 'ECDSA', namedCurve: 'P-384' },
    'RSA-256': { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    Ed25519: 'Ed25519',
  }
  const alg = algMap[algHint]
  const derBuffer = der.buffer.slice(der.byteOffset, der.byteOffset + der.byteLength) as ArrayBuffer
  const key = await crypto.subtle.importKey(kind, derBuffer, alg, true, kind === 'pkcs8' ? ['sign'] : ['verify'])
  const jwk = await crypto.subtle.exportKey('jwk', key)
  const thumbprint = await computeJwkThumbprint(jwk)
  return { jwk, thumbprint }
}

export interface ParsedOpenSshKey {
  algorithm: string
  comment: string
  keyBits?: number
  sha256Fingerprint: string
  byteLength: number
}

function readSshUint32(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset]! << 24) |
      (bytes[offset + 1]! << 16) |
      (bytes[offset + 2]! << 8) |
      bytes[offset + 3]!) >>>
    0
  )
}

export async function inspectOpenSshPublicKey(rawLine: string): Promise<ParsedOpenSshKey> {
  const parts = rawLine.trim().split(/\s+/)
  if (parts.length < 2) {
    throw new Error('Expected OpenSSH public key line format: "<algorithm> <base64-blob> [comment]"')
  }
  const alg = parts[0]!
  const b64 = parts[1]!
  const comment = parts.slice(2).join(' ')
  const blob = base64ToUint8Array(b64)
  if (blob.length < 8) throw new Error('SSH key blob is too short')

  // Decode inner SSH wire-format key type string
  const firstLen = readSshUint32(blob, 0)
  let keyBits: number | undefined
  if (4 + firstLen <= blob.length) {
    const wireAlg = new TextDecoder().decode(blob.slice(4, 4 + firstLen))
    if (wireAlg !== alg) {
      throw new Error(`Prefix algorithm "${alg}" does not match embedded blob type "${wireAlg}"`)
    }
    let cursor = 4 + firstLen
    if (wireAlg === 'ssh-ed25519') {
      keyBits = 256
    } else if (wireAlg === 'ssh-rsa' && cursor + 4 < blob.length) {
      const eLen = readSshUint32(blob, cursor)
      cursor += 4 + eLen
      if (cursor + 4 < blob.length) {
        const nLen = readSshUint32(blob, cursor)
        // Strip optional leading zero sign byte for RSA modulus bit estimate
        const modSlice = blob.slice(cursor + 4, cursor + 4 + nLen)
        const nonZero = modSlice[0] === 0 ? modSlice.length - 1 : modSlice.length
        keyBits = nonZero * 8
      }
    } else if (wireAlg === 'ecdsa-sha2-nistp256') {
      keyBits = 256
    } else if (wireAlg === 'ecdsa-sha2-nistp384') {
      keyBits = 384
    } else if (wireAlg === 'ecdsa-sha2-nistp521') {
      keyBits = 521
    }
  }

  const blobBuffer = blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength) as ArrayBuffer
  const sha256 = await crypto.subtle.digest('SHA-256', blobBuffer)
  const sha256Fingerprint = `SHA256:${base64UrlEncode(new Uint8Array(sha256)).replace(/-/g, '+').replace(/_/g, '/')}`

  return {
    algorithm: alg,
    comment: comment || '(none)',
    keyBits,
    sha256Fingerprint,
    byteLength: blob.length,
  }
}
