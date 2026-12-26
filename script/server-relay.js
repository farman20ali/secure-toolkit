// SMTP & Network Diagnostics Relay Server — CommonJS
// Usage:  node script/server-relay.js    OR    npm run relay
// Binds strictly to 127.0.0.1 with strict CORS, Host validation, TLS verification, and per-run auth token.

const crypto     = require('node:crypto');
const dns        = require('node:dns').promises;
const net        = require('node:net');
const express    = require('express');
const cors       = require('cors');
const nodemailer = require('nodemailer');

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'https://farman20ali.github.io',
  'tauri://localhost',
  'http://tauri.localhost',
  'https://tauri.localhost',
];

const MAX_BULK_ITEMS = 50;

function safeTokenEqual(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string') return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createRelayApp(options = {}) {
  const port = Number(options.port ?? process.env.PORT ?? 3001);
  const relayToken = options.token ?? process.env.RELAY_TOKEN ?? crypto.randomBytes(24).toString('hex');
  const allowedOrigins = new Set(
    options.allowedOrigins ??
      (process.env.RELAY_ALLOWED_ORIGINS
        ? process.env.RELAY_ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
        : DEFAULT_ALLOWED_ORIGINS),
  );
  const allowedHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`, '127.0.0.1', 'localhost']);

  const app = express();

  // ── Host header check (prevents DNS rebinding) ─────────────────────────────
  app.use((req, res, next) => {
    const hostHeader = String(req.headers.host || '').toLowerCase();
    const isAllowed =
      port === 0 ? /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(hostHeader) : allowedHosts.has(hostHeader);
    if (!isAllowed) {
      return res.status(403).json({ success: false, error: 'Forbidden Host header' });
    }
    return next();
  });

  // ── Strict Origin CORS ─────────────────────────────────────────────────────
  app.use(
    cors({
      origin(origin, callback) {
        // Same-origin / server-to-server requests without Origin header are allowed; browser cross-origin must match allowlist
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by relay CORS policy'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Relay-Token'],
    }),
  );

  app.use(express.json({ limit: '5mb' }));

  // Handle CORS rejections cleanly with 403
  app.use((err, _req, res, next) => {
    if (err && err.message && err.message.includes('CORS')) {
      return res.status(403).json({ success: false, error: err.message });
    }
    return next(err);
  });

  // ── Auth middleware for all privileged operations ──────────────────────────
  function requireRelayToken(req, res, next) {
    const authHeader = String(req.headers.authorization || '');
    const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
    const headerToken = String(req.headers['x-relay-token'] || '').trim();
    const candidate = bearer || headerToken;

    if (!candidate || !safeTokenEqual(candidate, relayToken)) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: missing or invalid Relay Access Token (pass Authorization: Bearer <token>)',
      });
    }
    return next();
  }

  // ── Health check (non-privileged status only) ──────────────────────────────
  app.get('/api/smtp-test-relay', (_req, res) => {
    res.json({ status: 'online', authRequired: true, message: 'Secure Relay is running on 127.0.0.1' });
  });

  // ── Network Diagnostics (DNS & TCP Port Check) ─────────────────────────────
  app.get('/api/net/dns', requireRelayToken, async (req, res) => {
    const host = String(req.query.host || '').trim();
    if (!host) return res.status(400).json({ success: false, error: 'Missing ?host=' });
    try {
      const records = await dns.lookup(host, { all: true });
      return res.json({ success: true, hostname: host, addresses: records.map((r) => r.address) });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  app.post('/api/net/port-check', requireRelayToken, (req, res) => {
    const { host, port: targetPort } = req.body || {};
    const portNum = Number(targetPort);
    if (!host || !Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      return res.status(400).json({ success: false, error: 'Invalid host or port' });
    }
    const start = Date.now();
    const socket = new net.Socket();
    socket.setTimeout(4000);
    socket.on('connect', () => {
      const latencyMs = Date.now() - start;
      socket.destroy();
      res.json({ success: true, host, port: portNum, open: true, latencyMs });
    });
    socket.on('timeout', () => {
      socket.destroy();
      res.json({ success: true, host, port: portNum, open: false, latencyMs: Date.now() - start, error: 'Connection timed out' });
    });
    socket.on('error', (err) => {
      socket.destroy();
      res.json({ success: true, host, port: portNum, open: false, latencyMs: Date.now() - start, error: err.message });
    });
    socket.connect(portNum, String(host));
  });

  // ── Send email ─────────────────────────────────────────────────────────────
  app.post('/api/smtp-test-relay', requireRelayToken, async (req, res) => {
    const { host, port: smtpPort, security, user, pass, from, to, cc, bcc, subject, body, isHtml, attachments, allowInsecureTls } = req.body || {};

    if (!host || !smtpPort || !user || !pass) {
      return res.status(400).json({ success: false, error: 'Missing required fields: host, port, user, pass' });
    }

    const transporter = nodemailer.createTransport({
      host,
      port: Number(smtpPort),
      secure: security === 'tls',
      auth: { user, pass },
      tls: { rejectUnauthorized: !allowInsecureTls },
      connectionTimeout: 15000,
      greetingTimeout: 10000,
    });

    const nmAttachments = Array.isArray(attachments)
      ? attachments.map((a) => ({
          filename: a.filename,
          content: a.content,
          encoding: 'base64',
          contentType: a.contentType,
        }))
      : [];

    try {
      const mailOptions = {
        from: from || user,
        to,
        subject: subject || 'SMTP Verification Test Email',
        [isHtml ? 'html' : 'text']: body || 'Test email dispatched by Secure-Toolkit SMTP Tester.',
        attachments: nmAttachments,
      };
      if (cc && (Array.isArray(cc) ? cc.length : String(cc).trim())) mailOptions.cc = cc;
      if (bcc && (Array.isArray(bcc) ? bcc.length : String(bcc).trim())) mailOptions.bcc = bcc;

      const info = await transporter.sendMail(mailOptions);
      return res.json({ success: true, messageId: info.messageId, response: info.response });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ── Bulk send emails (capped at MAX_BULK_ITEMS) ────────────────────────────
  app.post('/api/smtp-bulk-relay', requireRelayToken, async (req, res) => {
    const { host, port: smtpPort, security, user, pass, from, items, delayMs = 300, allowInsecureTls } = req.body || {};

    if (!host || !smtpPort || !user || !pass || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: host, port, user, pass, items (array of emails)',
      });
    }

    if (items.length > MAX_BULK_ITEMS) {
      return res.status(400).json({
        success: false,
        error: `Bulk dispatch capped at ${MAX_BULK_ITEMS} recipients per request (received ${items.length}).`,
      });
    }

    const transporter = nodemailer.createTransport({
      host,
      port: Number(smtpPort),
      secure: security === 'tls',
      auth: { user, pass },
      tls: { rejectUnauthorized: !allowInsecureTls },
      pool: true,
      maxConnections: 3,
      maxMessages: MAX_BULK_ITEMS,
      connectionTimeout: 15000,
    });

    const results = [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      try {
        const nmAttachments = Array.isArray(item.attachments)
          ? item.attachments.map((a) => ({
              filename: a.filename,
              content: a.content,
              encoding: 'base64',
              contentType: a.contentType,
            }))
          : [];

        const mailOptions = {
          from: from || user,
          to: item.to,
          subject: item.subject || 'Notification',
          [item.isHtml ? 'html' : 'text']: item.body || '',
          attachments: nmAttachments,
        };
        if (item.cc && (Array.isArray(item.cc) ? item.cc.length : String(item.cc).trim())) mailOptions.cc = item.cc;
        if (item.bcc && (Array.isArray(item.bcc) ? item.bcc.length : String(item.bcc).trim())) mailOptions.bcc = item.bcc;

        const info = await transporter.sendMail(mailOptions);
        results.push({ index: i, to: item.to, success: true, messageId: info.messageId });
      } catch (err) {
        results.push({ index: i, to: item.to, success: false, error: err.message });
      }

      if (i < items.length - 1 && delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    transporter.close();
    const successCount = results.filter((r) => r.success).length;
    return res.json({
      success: true,
      total: items.length,
      sent: successCount,
      failed: items.length - successCount,
      results,
    });
  });

  return { app, relayToken, port };
}

if (require.main === module) {
  const { app, relayToken, port } = createRelayApp();
  app.listen(port, '127.0.0.1', () => {
    console.log('');
    console.log('╔═══════════════════════════════════════════════════════════════════╗');
    console.log(`║  🚀 Secure Local Relay → http://127.0.0.1:${port}/api              ║`);
    console.log(`║  🔑 Relay Access Token → ${relayToken} ║`);
    console.log('║  Paste this token into the UI Relay Token box before dispatching. ║');
    console.log('╚═══════════════════════════════════════════════════════════════════╝');
    console.log('');
  });
}

module.exports = { createRelayApp, MAX_BULK_ITEMS, DEFAULT_ALLOWED_ORIGINS };
