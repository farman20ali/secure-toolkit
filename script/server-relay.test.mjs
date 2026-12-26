import http from 'node:http'
import { createRequire } from 'node:module'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { createRelayApp, MAX_BULK_ITEMS } = require('./server-relay.js')

function requestRelay(port, method, path, headers = {}, body = undefined) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : undefined
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': String(Buffer.byteLength(payload)) }
            : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = ''
        res.on('data', (chunk) => {
          raw += chunk
        })
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode ?? 0, body: JSON.parse(raw || '{}') })
          } catch {
            resolve({ status: res.statusCode ?? 0, body: { raw } })
          }
        })
      },
    )
    req.on('error', reject)
    if (payload) req.write(payload)
    req.end()
  })
}

describe('server-relay security controls', () => {
  let server
  let port
  const token = 'test-relay-secret-token-123456'

  beforeAll(async () => {
    const { app } = createRelayApp({ port: 0, token })
    server = http.createServer(app)
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address()
        if (addr && typeof addr === 'object') port = addr.port
        resolve()
      })
    })
  })

  afterAll(async () => {
    await new Promise((resolve) => server.close(() => resolve()))
  })

  it('rejects requests without token or with wrong token', async () => {
    const noToken = await requestRelay(port, 'GET', '/api/net/dns?host=example.com')
    expect(noToken.status).toBe(401)

    const badToken = await requestRelay(
      port,
      'POST',
      '/api/smtp-test-relay',
      { Authorization: 'Bearer wrong-token' },
      { host: '127.0.0.1', port: 25, user: 'a', pass: 'b' },
    )
    expect(badToken.status).toBe(401)
  })

  it('rejects disallowed CORS origins and unexpected Host headers', async () => {
    const badOrigin = await requestRelay(
      port,
      'GET',
      '/api/net/dns?host=example.com',
      { Origin: 'https://evil-attacker.example', Authorization: `Bearer ${token}` },
    )
    expect(badOrigin.status).toBe(403)

    const badHost = await requestRelay(
      port,
      'GET',
      '/api/smtp-test-relay',
      { Host: 'rebind.attacker.example:3001' },
    )
    expect(badHost.status).toBe(403)
  })

  it('enforces bulk recipient cap when authenticated from an allowed origin', async () => {
    const items = Array.from({ length: MAX_BULK_ITEMS + 1 }, (_, i) => ({
      to: `user${i}@example.com`,
      subject: 's',
      body: 'b',
    }))
    const res = await requestRelay(
      port,
      'POST',
      '/api/smtp-bulk-relay',
      { Origin: 'http://localhost:5173', Authorization: `Bearer ${token}` },
      { host: '127.0.0.1', port: 587, user: 'u', pass: 'p', items },
    )
    expect(res.status).toBe(400)
  })
})
