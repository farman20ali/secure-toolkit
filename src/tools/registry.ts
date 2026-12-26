export type ToolStatus = 'live' | 'coming-soon'

export type ToolRuntime = 'browser-only' | 'browser-hardware' | 'relay-or-desktop'

export type ToolCategory =
  | 'cryptography'
  | 'auth'
  | 'tokens'
  | 'pki'
  | 'qr-barcode'
  | 'web-security'
  | 'network'
  | 'secrets'
  | 'converters'
  | 'development'
  | 'text-data'
  | 'math-measurement'

export type CategoryDefinition = {
  id: ToolCategory
  title: string
  icon: string
  description: string
}

export const categories: CategoryDefinition[] = [
  {
    id: 'cryptography',
    title: 'Cryptography',
    icon: '🔐',
    description: 'AES encryption, digital signatures, hashing, BIP39, ULID, and key management.',
  },
  {
    id: 'auth',
    title: 'Authentication & Passwords',
    icon: '🔑',
    description: 'Passwords, passkeys, WebAuthn, TOTP MFA, Bcrypt, and KDF hashing.',
  },
  {
    id: 'tokens',
    title: 'Token & Identity',
    icon: '🎫',
    description: 'JWT inspection, signature verification, and OAuth tokens.',
  },
  {
    id: 'pki',
    title: 'PKI & Certificates',
    icon: '📜',
    description: 'X.509 certificate decoding, PDF signature inspection, and key conversion.',
  },
  {
    id: 'qr-barcode',
    title: 'QR, Barcode & Media',
    icon: '📱',
    description: 'Generate, decode, scan, and security-analyze QR codes, barcodes, SVGs, and camera feeds.',
  },
  {
    id: 'web-security',
    title: 'Web & HTTP Security',
    icon: '🌐',
    description: 'URL threat analysis, SafeLink decoding, headers, MIME, HTML sanitization, and SMTP.',
  },
  {
    id: 'network',
    title: 'Network & Diagnostics',
    icon: '📡',
    description: 'IPv4/IPv6 CIDR math, MAC OUI lookup, and native/relay port, DNS, and TLS checks.',
  },
  {
    id: 'secrets',
    title: 'Secret & PII Detection',
    icon: '🕵️',
    description: 'Browser-local secret scanner for code, .env files, PII redaction, and API keys.',
  },
  {
    id: 'converters',
    title: 'Converters & Encodings',
    icon: '🔄',
    description: 'JSON/YAML/TOML/XML/CSV, Base64/32/58, Date-Time, Color/WCAG, Bases, and Units.',
  },
  {
    id: 'development',
    title: 'Development & DevOps',
    icon: '🛠️',
    description: 'JSON Explorer, Regex ReDoS Guard, Docker audit, Chmod, Crontab, Diff, and Git memo.',
  },
  {
    id: 'text-data',
    title: 'Text & Data Utilities',
    icon: '📝',
    description: 'Case, ASCII art, NATO, IBAN, Phone parser, Lorem Ipsum, and text statistics.',
  },
  {
    id: 'math-measurement',
    title: 'Math & Measurement',
    icon: '📐',
    description: 'Safe math evaluator, percentage/ETA calculators, chronometer, and benchmarks.',
  },
]

export type SubToolDefinition = {
  id: string
  title: string
  tab: string
  queryParams?: string
  keywords: string[]
}

export type ToolDefinition = {
  id: string
  path: string
  title: string
  icon: string
  description: string
  category: ToolCategory
  status: ToolStatus
  runtime: ToolRuntime
  popular?: boolean
  keywords?: string[]
  itToolsAliases?: string[]
  subTools?: SubToolDefinition[]
}

export const tools: ToolDefinition[] = [
  // 📱 QR & Barcode Security Lab
  {
    id: 'qr-barcode',
    path: '/tools/qr-barcode',
    title: 'QR & Barcode Security Lab',
    icon: '📱',
    description:
      'Generate, decode, scan (camera/file), Wi-Fi QR codes, and security-analyze payloads for malicious redirects.',
    category: 'qr-barcode',
    status: 'live',
    runtime: 'browser-hardware',
    popular: true,
    keywords: ['qr', 'wifi', 'barcode', 'scanner', 'camera', 'totp'],
    itToolsAliases: ['QR code generator', 'WiFi QR code generator'],
    subTools: [
      { id: 'qr-wifi', title: 'WiFi QR Code Generator', tab: 'qr-studio', queryParams: 'type=wifi', keywords: ['wifi', 'ssid', 'wpa', 'qr'] },
      { id: 'qr-scanner', title: 'QR & Barcode Scanner', tab: 'qr-scan', keywords: ['scan', 'decode', 'camera', 'upload'] },
      { id: 'barcode-gen', title: 'Barcode Generator', tab: 'barcode', keywords: ['barcode', 'ean', 'code128', 'upc'] },
      { id: 'qr-batch', title: 'Batch QR Generator', tab: 'batch', keywords: ['batch', 'bulk', 'csv', 'qr'] },
    ],
  },

  // 🕵️ Secret Scanner
  {
    id: 'secret-scanner',
    path: '/tools/secret-scanner',
    title: 'Secret & Credential Detector',
    icon: '🕵️',
    description:
      'Scan code, .env files, and JSON payloads locally for leaked API keys, tokens, and credentials.',
    category: 'secrets',
    status: 'live',
    runtime: 'browser-only',
    popular: true,
    keywords: ['secrets', 'api key', 'token', 'env', 'leak'],
  },

  // 🔑 TOTP MFA Tool
  {
    id: 'totp',
    path: '/tools/totp',
    title: 'TOTP Generator & QR Tool',
    icon: '⏱️',
    description:
      'Generate live TOTP 2FA tokens, countdowns, and parse or generate otpauth:// QR codes.',
    category: 'auth',
    status: 'live',
    runtime: 'browser-only',
    popular: true,
    keywords: ['otp', '2fa', 'mfa', 'authenticator', 'totp'],
    itToolsAliases: ['OTP code generator'],
  },

  // 🔐 AES & Digital Signatures
  {
    id: 'crypto-lab',
    path: '/tools/crypto-lab',
    title: 'AES & Digital Signatures',
    icon: '🔐',
    description:
      'AES-GCM encryption/decryption and RSA/ECDSA digital message signing and verification.',
    category: 'cryptography',
    status: 'live',
    runtime: 'browser-only',
    popular: true,
    keywords: ['encrypt', 'decrypt', 'aes', 'cypher', 'signature', 'ecdsa'],
    itToolsAliases: ['Encrypt / decrypt text'],
    subTools: [
      { id: 'aes-gcm', title: 'AES-256-GCM Encrypt / Decrypt', tab: 'aes', keywords: ['aes', 'encrypt', 'decrypt', 'gcm'] },
      { id: 'ecdsa-sign', title: 'ECDSA Digital Sign & Verify', tab: 'ecdsa', keywords: ['ecdsa', 'sign', 'verify', 'signature'] },
    ],
  },

  // 🔑 Password Security Analyzer
  {
    id: 'password-analyzer',
    path: '/tools/password-analyzer',
    title: 'Password Security Analyzer',
    icon: '🛡️',
    description:
      'Analyze password entropy, character composition, pattern risk warnings, and bcrypt/PBKDF2 hashes.',
    category: 'auth',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['password', 'strength', 'entropy', 'crack', 'analyzer'],
    itToolsAliases: ['Password strength analyser'],
  },

  // 🌐 URL Security Analyzer
  {
    id: 'url-analyzer',
    path: '/tools/url-analyzer',
    title: 'URL Security Analyzer & Parser',
    icon: '🌐',
    description:
      'Parse URL structures, detect embedded credentials, punycode domain spoofing, and open redirect parameters.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['url', 'parser', 'punycode', 'phishing', 'query params'],
    itToolsAliases: ['URL parser'],
  },

  // 📦 File Security Inspector
  {
    id: 'file-security',
    path: '/tools/file-security',
    title: 'File Integrity & Magic Byte Inspector',
    icon: '📦',
    description:
      'Multi-hash file verification, checksum matcher, extension vs magic-byte mismatch detector, and entropy visualizer.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['file', 'magic bytes', 'checksum', 'mime', 'entropy'],
  },

  // 🔤 Chainable Encoding Lab
  {
    id: 'encoding-lab',
    path: '/tools/encoding-lab',
    title: 'Chainable Encoding Lab',
    icon: '🔤',
    description:
      'Multi-step pipeline builder for Base64, Base32, Base58, Hex, Binary, URL, HTML, and Unicode conversions.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['pipeline', 'base64', 'base32', 'base58', 'hex', 'binary', 'encoding'],
  },

  // 📧 SMTP Security & Mail Tester Studio
  {
    id: 'smtp-tester',
    path: '/tools/smtp-tester',
    title: 'SMTP Security & Mail Tester Studio',
    icon: '📧',
    description:
      'Verify SMTP credentials, TLS ports, handshake simulations, CSV mail merge, and live sending via local relay or desktop.',
    category: 'web-security',
    status: 'live',
    runtime: 'relay-or-desktop',
    popular: true,
    keywords: ['smtp', 'email', 'mail', 'tls', 'relay', 'gmail'],
  },

  // 🔍 JSON Explorer & Diagnostic Lab
  {
    id: 'json-explorer',
    path: '/tools/json-explorer',
    title: 'JSON Explorer & Diagnostic Lab',
    icon: '🔍',
    description:
      'Validate, auto-repair, traverse tree hierarchy, view object graphs, query JSONPath, generate schemas/POJOs, and scan secrets.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    popular: true,
    keywords: ['json', 'viewer', 'tree', 'schema', 'jsonpath', 'pojo', 'dto'],
    itToolsAliases: ['JSON prettify and format'],
  },

  // Existing Tools
  {
    id: 'password',
    path: '/tools/password',
    title: 'Password, Token & Bcrypt Studio',
    icon: '🔑',
    description:
      'Cryptographically strong passwords/tokens, Bcrypt hash/verify, and PBKDF2 key derivation.',
    category: 'auth',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['password', 'token', 'bcrypt', 'pbkdf2', 'salt', 'generator'],
    itToolsAliases: ['Token generator', 'Bcrypt'],
    subTools: [
      { id: 'pwd-gen', title: 'Password Generator', tab: 'generator', keywords: ['password', 'random', 'entropy'] },
      { id: 'tok-gen', title: 'Random Token Generator', tab: 'tokens', keywords: ['token', 'api key', 'secret', 'random'] },
      { id: 'bcrypt-kdf', title: 'Bcrypt Hash & PBKDF2 Studio', tab: 'bcrypt', keywords: ['bcrypt', 'pbkdf2', 'salt', 'verify'] },
    ],
  },
  {
    id: 'uuid',
    path: '/tools/uuid',
    title: 'UUID Generator',
    icon: '🆔',
    description:
      'Generate random UUID v4 and timestamp-ordered UUID v7 identifiers securely.',
    category: 'cryptography',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['uuid', 'guid', 'v4', 'v7'],
    itToolsAliases: ['UUIDs generator'],
  },
  {
    id: 'base64',
    path: '/tools/base64',
    title: 'Base32 & Base64 Encoder / Decoder',
    icon: '🔤',
    description:
      'Encode, decode, and generate Base32 (RFC 4648 / TOTP 2FA secrets) and Base64 (Standard & URL-safe) keys.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['base64', 'base32', 'base64url', 'totp secret'],
    itToolsAliases: ['Base64 string encoder/decoder'],
  },
  {
    id: 'code-beautify',
    path: '/tools/code-beautify',
    title: 'Code, YAML & SQL Beautifier',
    icon: '🧹',
    description: 'Format and minify JSON, YAML, XML, HTML, SQL queries, and inline text locally.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['sql', 'yaml', 'xml', 'html', 'json', 'minify', 'prettify', 'format'],
    itToolsAliases: ['SQL prettify and format', 'XML formatter', 'YAML viewer', 'JSON minify'],
  },
  {
    id: 'code-compare',
    path: '/tools/code-compare',
    title: 'Code & Text Diff Comparer',
    icon: '⚖️',
    description:
      'Compare two or three codes or texts side-by-side with Myers diff and semantic formatting.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['diff', 'compare', 'text diff', '3-way'],
    itToolsAliases: ['Text diff'],
  },
  {
    id: 'hash-generator',
    path: '/tools/hash-generator',
    title: 'Hash & HMAC Generator',
    icon: '🔒',
    description:
      'Generate SHA-256, SHA-512, SHA-384, SHA-224, SHA3-256/512, RIPEMD-160, SHA-1, MD5, and HMAC signatures locally.',
    category: 'cryptography',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['hash', 'sha256', 'sha512', 'sha224', 'sha3', 'ripemd160', 'md5', 'hmac', 'digest'],
    itToolsAliases: ['Hash text', 'HMAC generator'],
  },
  {
    id: 'jwt-decoder',
    path: '/tools/jwt-decoder',
    title: 'JWT Encoder & Decoder',
    icon: '🎫',
    description:
      'Decode and inspect existing JWTs, verify HMAC/RSA/ECDSA signatures, or sign new tokens locally.',
    category: 'tokens',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['jwt', 'json web token', 'claims', 'hmac', 'jws'],
    itToolsAliases: ['JWT parser'],
  },
  {
    id: 'url-codec',
    path: '/tools/url-codec',
    title: 'URL Encode / Decode',
    icon: '🔗',
    description: 'Encode and decode URLs and query components locally.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['url', 'encode', 'decode', 'percent'],
    itToolsAliases: ['Encode/decode URL-formatted strings'],
  },
  {
    id: 'rsa-generator',
    path: '/tools/rsa-generator',
    title: 'RSA Key Generator',
    icon: '🗝️',
    description:
      'Generate public/private RSA keys (up to 4096-bit) in PEM format locally using Web Crypto.',
    category: 'cryptography',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['rsa', 'pem', 'keypair', 'public key', 'private key'],
    itToolsAliases: ['RSA key pair generator'],
  },
  {
    id: 'cert-inspector',
    path: '/tools/cert-inspector',
    title: 'X.509 Certificate Tool',
    icon: '📜',
    description:
      'Inspect X.509 certificates (Subject, Issuer, Validity, Fingerprint) or generate RSA key pairs.',
    category: 'pki',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['x509', 'ssl', 'tls', 'certificate', 'pem', 'san'],
  },
  {
    id: 'passkey',
    path: '/tools/passkey',
    title: 'Passkey & WebAuthn Tool',
    icon: '🪪',
    description:
      'Test WebAuthn FIDO2 Passkey credentials locally, inspect authenticators, and parse clientDataJSON.',
    category: 'auth',
    status: 'live',
    runtime: 'browser-hardware',
    keywords: ['webauthn', 'fido2', 'passkey', 'authenticator', 'biometric'],
  },

  // ── Phase 2: Math, Measurement, Converters & Text ────────────────────────
  {
    id: 'math-evaluator',
    path: '/tools/math-evaluator',
    title: 'Safe Math Evaluator',
    icon: '🧮',
    description:
      'Evaluate arithmetic, powers, factorials, trig, and logs using a safe recursive-descent parser (no eval).',
    category: 'math-measurement',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['math', 'calculator', 'expression', 'sqrt', 'trig', 'formula', 'symbols', 'keyboard', 'greek', 'ascii'],
    itToolsAliases: ['Math evaluator'],
    subTools: [
      { id: 'math-eval', title: 'Safe Math Expression Evaluator', tab: 'evaluator', keywords: ['math', 'calculator', 'eval', 'formula'] },
      { id: 'math-symbols', title: 'Math & Keyboard Characters / Symbols', tab: 'symbols', keywords: ['math symbols', 'keyboard characters', 'greek', 'ascii', 'latex'] },
    ],
  },
  {
    id: 'calculators',
    path: '/tools/calculators',
    title: 'Percentage & Transfer ETA',
    icon: '📊',
    description:
      'Calculate percentage ratios, growth deltas, and file transfer completion times from bandwidth speeds.',
    category: 'math-measurement',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['percentage', 'eta', 'bandwidth', 'transfer', 'download time'],
    itToolsAliases: ['Percentage calculator', 'ETA calculator'],
    subTools: [
      { id: 'pct', title: 'Percentage Calculator', tab: 'percentage', keywords: ['percentage', 'ratio', 'percent'] },
      { id: 'eta', title: 'Transfer Time / ETA Calculator', tab: 'eta', keywords: ['eta', 'bandwidth', 'download', 'speed'] },
    ],
  },
  {
    id: 'unit-converter',
    path: '/tools/unit-converter',
    title: 'Units, Temperature & Currency Converter',
    icon: '🌡️',
    description:
      'Simultaneous conversion across Temperature (8 scales), Data, Length, Mass, Speed, Time, Area, Volume, Pressure, Angle & Currencies.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['temperature', 'celsius', 'fahrenheit', 'kelvin', 'delisle', 'bytes', 'gib', 'length', 'mass', 'speed', 'currency', 'forex', 'pkr', 'usd', 'eur', 'time', 'area', 'volume', 'pressure', 'angle'],
    itToolsAliases: ['Temperature converter'],
    subTools: [
      { id: 'temp-conv', title: 'Temperature Converter (8 Scales)', tab: 'temperature', keywords: ['temperature', 'celsius', 'fahrenheit', 'kelvin', 'rankine', 'delisle'] },
      { id: 'currency-conv', title: 'Currency & Country Code Directory', tab: 'currency', keywords: ['currency', 'exchange rate', 'usd', 'pkr', 'eur', 'country code', 'iso 4217'] },
      { id: 'length-conv', title: 'Length Converter', tab: 'length', keywords: ['length', 'meter', 'mile', 'nautical', 'inch', 'feet'] },
      { id: 'mass-conv', title: 'Mass / Weight Converter', tab: 'mass', keywords: ['mass', 'weight', 'kg', 'lb', 'ounce', 'stone'] },
      { id: 'data-conv', title: 'Data Storage Unit Converter', tab: 'data', keywords: ['bytes', 'kib', 'gib', 'tib', 'megabit'] },
    ],
  },
  {
    id: 'chronometer',
    path: '/tools/chronometer',
    title: 'Chronometer & Benchmark Builder',
    icon: '⏱️',
    description:
      'Precision millisecond stopwatch with lap splits plus statistical latency benchmark analyzer (mean, p95, stddev).',
    category: 'math-measurement',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['stopwatch', 'timer', 'chronometer', 'benchmark', 'latency', 'p95'],
    itToolsAliases: ['Chronometer', 'Benchmark builder'],
    subTools: [
      { id: 'stopwatch', title: 'Precision Chronometer / Stopwatch', tab: 'chronometer', keywords: ['stopwatch', 'chronometer', 'lap', 'timer'] },
      { id: 'benchmark', title: 'Latency Benchmark Builder', tab: 'benchmark', keywords: ['benchmark', 'p95', 'latency', 'stddev'] },
    ],
  },
  {
    id: 'number-base',
    path: '/tools/number-base',
    title: 'Integer Base & Roman Converter',
    icon: '🔢',
    description:
      'Arbitrary-precision BigInt base conversion (Base 2–64) and bidirectional Roman numeral converter.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['binary', 'hex', 'octal', 'decimal', 'base', 'roman numeral', 'bigint'],
    itToolsAliases: ['Integer base converter', 'Roman numeral converter'],
  },
  {
    id: 'text-transformer',
    path: '/tools/text-transformer',
    title: 'Text Transformer Suite',
    icon: '✍️',
    description:
      'Case converter, URL slugifier, numeronyms, NATO phonetic alphabet, binary, Unicode escapes, and ASCII banners.',
    category: 'text-data',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['case', 'camelCase', 'snake_case', 'slugify', 'nato', 'binary', 'unicode', 'numeronym', 'ascii art'],
    itToolsAliases: ['Case converter', 'Slugify string', 'Text to NATO alphabet', 'Text to binary', 'Text to Unicode', 'Numeronym generator', 'ASCII text drawer'],
    subTools: [
      { id: 'case-conv', title: 'Case Converter', tab: 'case', keywords: ['camelCase', 'snake_case', 'kebab', 'pascal', 'case'] },
      { id: 'slugify', title: 'Slugify & Numeronym', tab: 'slug-numeronym', keywords: ['slug', 'numeronym', 'k8s', 'i18n'] },
      { id: 'nato', title: 'NATO Phonetic Converter', tab: 'nato', keywords: ['nato', 'alfa', 'bravo', 'phonetic'] },
      { id: 'text-bin', title: 'Text ↔ Binary Converter', tab: 'binary', keywords: ['binary', 'bits', 'utf8'] },
      { id: 'text-uni', title: 'Text to Unicode Escapes', tab: 'unicode', keywords: ['unicode', 'codepoint', 'escape'] },
      { id: 'ascii-art', title: 'ASCII Art Banner Generator', tab: 'ascii', keywords: ['ascii', 'banner', 'figlet', 'art'] },
    ],
  },
  {
    id: 'text-inspector',
    path: '/tools/text-inspector',
    title: 'Text Stats, PII Redactor & Lorem',
    icon: '📝',
    description:
      'Text metrics & Shannon entropy, smart PII/secret redactor, string obfuscator, Lorem Ipsum, and emoji picker.',
    category: 'text-data',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['statistics', 'word count', 'entropy', 'lorem ipsum', 'obfuscator', 'redact', 'pii', 'emoji'],
    itToolsAliases: ['Text statistics', 'Lorem ipsum generator', 'String obfuscator', 'Emoji picker'],
    subTools: [
      { id: 'stats-pii', title: 'Text Stats & PII Redactor', tab: 'stats-redact', keywords: ['stats', 'word count', 'redact', 'obfuscate', 'pii'] },
      { id: 'lorem', title: 'Lorem Ipsum Generator', tab: 'lorem', keywords: ['lorem', 'ipsum', 'placeholder'] },
      { id: 'emoji', title: 'Emoji & Symbol Picker', tab: 'emoji', keywords: ['emoji', 'icon', 'symbol'] },
    ],
  },

  // ── Phase 3: Web, Data & Developer Utilities ─────────────────────────────
  {
    id: 'web-reference',
    path: '/tools/web-reference',
    title: 'HTTP Status, MIME & Keycode Lab',
    icon: '📚',
    description:
      'Searchable HTTP status codes with security tips, MIME upload risk analyzer, and live KeyboardEvent keycode inspector.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['http', 'status code', 'mime', 'content-type', 'keycode', 'keyboard'],
    itToolsAliases: ['HTTP status codes', 'MIME types', 'Keycode info'],
    subTools: [
      { id: 'http-codes', title: 'HTTP Status Codes', tab: 'http', keywords: ['http', 'status', '404', '500', '429'] },
      { id: 'mime-types', title: 'MIME Types Lookup', tab: 'mime', keywords: ['mime', 'content-type', 'extension'] },
      { id: 'keycode', title: 'Keycode Info Inspector', tab: 'keycode', keywords: ['keycode', 'keyboard', 'event'] },
    ],
  },
  {
    id: 'http-auth-meta',
    path: '/tools/http-auth-meta',
    title: 'Basic Auth & Security Meta Tags',
    icon: '🪪',
    description:
      'Generate/decode HTTP Basic Auth headers (with plaintext warnings) and Open Graph + CSP/Referrer meta tags.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['basic auth', 'authorization', 'open graph', 'meta tags', 'csp', 'twitter card'],
    itToolsAliases: ['Basic auth generator', 'Open graph meta generator'],
    subTools: [
      { id: 'basic-auth', title: 'HTTP Basic Auth Generator', tab: 'auth', keywords: ['basic auth', 'authorization', 'header'] },
      { id: 'og-meta', title: 'Open Graph & Security Meta Tags', tab: 'meta', keywords: ['open graph', 'og', 'meta', 'csp'] },
    ],
  },
  {
    id: 'link-ua-decoder',
    path: '/tools/link-ua-decoder',
    title: 'SafeLink, Email & UA Decoder',
    icon: '🧼',
    description:
      'Unwrap Outlook SafeLinks / Proofpoint links, strip tracking params, audit emails for homoglyphs, and parse User-Agents.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['safelink', 'outlook', 'proofpoint', 'tracking', 'email normalizer', 'user-agent'],
    itToolsAliases: ['Safelink decoder', 'Email normalizer', 'User-agent parser'],
    subTools: [
      { id: 'safelink', title: 'SafeLink & Tracker Decoder', tab: 'safelink', keywords: ['safelink', 'proofpoint', 'utm', 'tracking'] },
      { id: 'email-norm', title: 'Email Normalizer & Homoglyph Audit', tab: 'email', keywords: ['email', 'gmail', 'normalize', 'homoglyph'] },
      { id: 'ua-parser', title: 'User-Agent Parser', tab: 'ua', keywords: ['user-agent', 'browser', 'os'] },
    ],
  },
  {
    id: 'html-markdown',
    path: '/tools/html-markdown',
    title: 'Markdown Editor, HTML Preview & XSS Lab',
    icon: '🧹',
    description:
      'Split-pane Markdown editor & previewer, sandboxed HTML live preview, rich WYSIWYG editor, two-way HTML ↔ Markdown converter, and XSS sanitizer.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['html entities', 'markdown', 'markdown editor', 'html preview', 'html to markdown', 'wysiwyg', 'xss', 'sanitize', 'rich text'],
    itToolsAliases: ['HTML entities', 'Markdown to HTML', 'HTML WYSIWYG editor'],
    subTools: [
      { id: 'md-editor', title: 'Markdown Editor & Live Preview', tab: 'markdown', keywords: ['markdown', 'editor', 'preview', 'table'] },
      { id: 'html-preview', title: 'HTML Live Preview (Sandboxed)', tab: 'html-preview', keywords: ['html preview', 'render', 'sandbox', 'iframe'] },
      { id: 'wysiwyg', title: 'HTML WYSIWYG Editor', tab: 'wysiwyg', keywords: ['wysiwyg', 'rich text', 'editor'] },
      { id: 'html-to-md', title: 'HTML ↔ Markdown Converter', tab: 'html-to-md', keywords: ['html to markdown', 'markdown to html', 'convert'] },
      { id: 'html-ent', title: 'HTML Entities Codec', tab: 'entities', keywords: ['html', 'entities', 'escape'] },
      { id: 'xss-san', title: 'HTML XSS Sanitizer', tab: 'sanitizer', keywords: ['xss', 'sanitize', 'clean'] },
    ],
  },
  {
    id: 'iban-phone',
    path: '/tools/iban-phone',
    title: 'IBAN Validator & Phone Parser',
    icon: '🏦',
    description:
      'Validate IBAN numbers via ISO 7064 MOD-97 checksums and parse E.164 phone numbers with optional PII masking.',
    category: 'text-data',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['iban', 'bank', 'bban', 'phone', 'e164', 'country code', 'pakistan', 'operator'],
    itToolsAliases: ['IBAN validator and parser', 'Phone parser and formatter'],
    subTools: [
      { id: 'iban', title: 'IBAN Validator & Generator', tab: 'iban', keywords: ['iban', 'bank', 'bban', 'mod97', 'generate'] },
      { id: 'phone', title: 'Phone Parser & Country LOV', tab: 'phone', keywords: ['phone', 'e164', 'country code', 'operator', 'carrier'] },
    ],
  },
  {
    id: 'chmod-ports',
    path: '/tools/chmod-ports',
    title: 'Chmod Calculator & Port Studio',
    icon: '🔒',
    description:
      'Unix chmod octal/symbolic permission builder with security risk audit plus random ephemeral port generator.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['chmod', 'permissions', '755', '777', 'suid', 'port', 'ephemeral'],
    itToolsAliases: ['Chmod calculator', 'Random port generator'],
    subTools: [
      { id: 'chmod', title: 'Chmod Permissions Calculator', tab: 'chmod', keywords: ['chmod', '755', '777', 'suid'] },
      { id: 'ports', title: 'Random Port & Service Lookup', tab: 'ports', keywords: ['port', 'ephemeral', 'random port'] },
    ],
  },
  {
    id: 'cron-list',
    path: '/tools/cron-list',
    title: 'Crontab Generator & Explainer',
    icon: '🗓️',
    description:
      'Build 5-field cron schedules visually, read plain-English explanations & operator help, and preview upcoming UTC/local runs.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['cron', 'crontab', 'schedule', '@daily', 'vixie', 'interval'],
    itToolsAliases: ['Crontab generator'],
  },
  {
    id: 'list-converter',
    path: '/tools/list-converter',
    title: 'List Converter & Deduplicator',
    icon: '📋',
    description:
      'Clean, trim, deduplicate, sort, quote/wrap, and join multi-line lists into CSV, JSON arrays, or SQL tuples.',
    category: 'text-data',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['list', 'deduplicate', 'sort', 'sql tuple', 'prefix', 'suffix'],
    itToolsAliases: ['List converter'],
  },
  {
    id: 'git-memo',
    path: '/tools/git-memo',
    title: 'Git Security & Command Memo',
    icon: '🌿',
    description:
      'Searchable Git cheatsheet covering SSH commit signing, secret history purging, rebase, and reflog recovery.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['git', 'cheatsheet', 'memo', 'gpg', 'signing', 'filter-repo', 'reflog'],
    itToolsAliases: ['Git cheatsheet'],
  },

  // ── Phase 4: Structured Data, Color, Regex, Docker, Media & Crypto ───────
  {
    id: 'datetime-converter',
    path: '/tools/datetime-converter',
    title: 'Date-Time & Epoch Converter',
    icon: '📅',
    description:
      'Convert Unix timestamps (s/ms), ISO 8601, RFC 2822, local time, Excel serial dates, and relative deltas.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['date', 'time', 'unix', 'epoch', 'timestamp', 'iso', 'excel'],
    itToolsAliases: ['Date-time converter'],
  },
  {
    id: 'color-converter',
    path: '/tools/color-converter',
    title: 'Color Picker, Image Eyedropper & WCAG Lab',
    icon: '🎨',
    description:
      'Pick exact pixel colors from uploaded images with a 9x9 cursor loupe, convert HEX/RGB/HSL/CMYK, and verify WCAG 2.1 contrast ratios.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['color', 'color picker', 'eyedropper', 'image color picker', 'hex', 'rgb', 'hsl', 'cmyk', 'wcag', 'contrast'],
    itToolsAliases: ['Color converter'],
    subTools: [
      { id: 'img-picker', title: 'Image Eyedropper & Color Picker', tab: 'image-picker', keywords: ['image color', 'eyedropper', 'loupe', 'hex', 'rgb'] },
      { id: 'wcag-shades', title: 'WCAG Contrast & Shade Ramp', tab: 'converter-wcag', keywords: ['wcag', 'contrast', 'shades', 'accessibility'] },
    ],
  },
  {
    id: 'base64-file',
    path: '/tools/base64-file',
    title: 'Base64 File & Data URI Studio',
    icon: '📎',
    description:
      'Convert files into Base64 strings or Data URIs locally, or reconstruct downloadable files from Base64.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['base64', 'file', 'data uri', 'download', 'attachment'],
    itToolsAliases: ['Base64 file converter'],
  },
  {
    id: 'data-converter',
    path: '/tools/data-converter',
    title: 'JSON / YAML / TOML / XML / CSV & Diff',
    icon: '🔄',
    description:
      'Convert between JSON, YAML, TOML, XML, and CSV (with CSV formula-injection protection) plus structural JSON diff.',
    category: 'converters',
    status: 'live',
    runtime: 'browser-only',
    popular: true,
    keywords: ['yaml', 'toml', 'xml', 'csv', 'json', 'json diff', 'yaml viewer'],
    itToolsAliases: [
      'YAML to JSON',
      'JSON to YAML',
      'YAML to TOML',
      'JSON to TOML',
      'TOML to JSON',
      'TOML to YAML',
      'XML to JSON',
      'JSON to XML',
      'JSON to CSV',
      'YAML viewer',
      'JSON diff',
    ],
    subTools: [
      { id: 'fmt-conv', title: 'JSON / YAML / TOML / XML / CSV Converter', tab: 'convert', keywords: ['yaml', 'toml', 'xml', 'csv', 'json'] },
      { id: 'json-diff', title: 'Structural JSON Diff', tab: 'diff', keywords: ['json diff', 'compare', 'diff'] },
    ],
  },
  {
    id: 'regex-tester',
    path: '/tools/regex-tester',
    title: 'Regex Workbench & ReDoS Guard',
    icon: '🧪',
    description:
      'Regex101-style workbench with flags (g/i/m/s/u/v/y/d), highlights, explanation, substitution, full token cheatsheet, and ReDoS guard.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['regex', 'regexp', 'redos', 'backtracking', 'cheatsheet', 'match', 'flags', 'substitution'],
    itToolsAliases: ['Regex tester', 'Regex cheatsheet'],
    subTools: [
      { id: 'regex-wb', title: 'Regex Workbench (Match, Explain, Replace)', tab: 'workbench', keywords: ['regex', 'regex101', 'match', 'substitution'] },
      { id: 'regex-cheat', title: 'All Regex Tokens & Cheatsheet Examples', tab: 'cheatsheet', keywords: ['regex cheatsheet', 'digits', 'lookahead', 'flags'] },
    ],
  },
  {
    id: 'docker-compose',
    path: '/tools/docker-compose',
    title: 'Docker Run, Compose, Swarm & CLI',
    icon: '🐳',
    description:
      'Convert docker run to compose.yml, convert Compose to Docker Swarm stacks, audit container risks, and browse CLI/logs demos.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['docker', 'compose', 'swarm', 'stack', 'container', 'privileged', 'yaml', 'logs', 'ps'],
    itToolsAliases: ['Docker run to Docker compose converter'],
    subTools: [
      { id: 'docker-run', title: 'docker run → compose.yml & Audit', tab: 'run-to-compose', keywords: ['docker run', 'compose', 'convert'] },
      { id: 'docker-swarm', title: 'Compose → Docker Swarm Stack', tab: 'compose-to-swarm', keywords: ['docker swarm', 'stack deploy', 'replicas'] },
      { id: 'docker-cli', title: 'Docker CLI, ps, logs & Learnings', tab: 'cli-reference', keywords: ['docker ps', 'docker logs', 'docker exec', 'swarm cli'] },
    ],
  },
  {
    id: 'svg-studio',
    path: '/tools/svg-studio',
    title: 'SVG Placeholder & XSS Sanitizer',
    icon: '🖼️',
    description:
      'Generate customizable SVG placeholders or sanitize untrusted SVGs by stripping scripts and inline events.',
    category: 'qr-barcode',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['svg', 'placeholder', 'xss', 'sanitize', 'image'],
    itToolsAliases: ['SVG placeholder generator'],
    subTools: [
      { id: 'svg-ph', title: 'SVG Placeholder Generator', tab: 'placeholder', keywords: ['svg', 'placeholder', 'mockup'] },
      { id: 'svg-san', title: 'SVG XSS Sanitizer', tab: 'sanitizer', keywords: ['svg', 'sanitize', 'xss'] },
    ],
  },
  {
    id: 'ulid-bip39',
    path: '/tools/ulid-bip39',
    title: 'ULID & BIP39 Seed Studio',
    icon: '🌱',
    description:
      'Generate Crockford Base32 ULIDs with timestamp decoding, and official BIP-0039 mnemonic phrases & seeds.',
    category: 'cryptography',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['ulid', 'bip39', 'mnemonic', 'seed', 'passphrase', 'wallet'],
    itToolsAliases: ['ULID generator', 'BIP39 passphrase generator'],
    subTools: [
      { id: 'ulid', title: 'ULID Generator & Decoder', tab: 'ulid', keywords: ['ulid', 'crockford', 'timestamp'] },
      { id: 'bip39', title: 'BIP39 Mnemonic & Seed Studio', tab: 'bip39', keywords: ['bip39', 'mnemonic', 'seed', 'wallet'] },
    ],
  },
  {
    id: 'pdf-inspector',
    path: '/tools/pdf-inspector',
    title: 'PDF Signature & Threat Inspector',
    icon: '📄',
    description:
      'Inspect PDF PKCS#7/CAdES digital signature dictionaries (/ByteRange) and flag embedded JavaScript or /OpenAction.',
    category: 'pki',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['pdf', 'signature', 'pkcs7', 'javascript', 'malware', 'metadata'],
    itToolsAliases: ['PDF signature checker'],
  },

  // ── Phase 5: Network, Hardware & Non-Browser Tools ───────────────────────
  {
    id: 'network-suite',
    path: '/tools/network-suite',
    title: 'IPv4 / IPv6 & MAC Network Suite',
    icon: '🌐',
    description:
      'IPv4 CIDR subnet calculator, IP format converter, range expander, RFC 4193 IPv6 ULA, and MAC generator / offline OUI lookup.',
    category: 'network',
    status: 'live',
    runtime: 'browser-only',
    popular: true,
    keywords: ['ipv4', 'subnet', 'cidr', 'ipv6', 'ula', 'mac address', 'oui', 'range'],
    itToolsAliases: [
      'IPv4 subnet calculator',
      'IPv4 address converter',
      'IPv4 range expander',
      'IPv6 ULA generator',
      'MAC address generator',
      'MAC address lookup',
    ],
    subTools: [
      { id: 'ipv4-sub', title: 'IPv4 Subnet / CIDR Calculator', tab: 'subnet', keywords: ['subnet', 'cidr', 'netmask'] },
      { id: 'ipv4-fmt', title: 'IPv4 Format Converter', tab: 'converter', keywords: ['ipv4', 'hex', 'binary', 'decimal'] },
      { id: 'ipv4-rng', title: 'IPv4 Range Expander', tab: 'range', keywords: ['range', 'expand', 'ip list'] },
      { id: 'ipv6-ula', title: 'IPv6 ULA Generator', tab: 'ipv6', keywords: ['ipv6', 'ula', 'rfc4193'] },
      { id: 'mac-oui', title: 'MAC Generator & OUI Lookup', tab: 'mac', keywords: ['mac', 'oui', 'vendor'] },
    ],
  },
  {
    id: 'device-info',
    path: '/tools/device-info',
    title: 'Device & Browser Security Info',
    icon: '💻',
    description:
      'Inspect navigator, screen/DPR, CPU cores, timezone, WebCrypto, WebAuthn, and browser fingerprinting exposure.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-hardware',
    keywords: ['device', 'screen', 'fingerprint', 'navigator', 'hardware'],
    itToolsAliases: ['Device information'],
  },
  {
    id: 'camera-recorder',
    path: '/tools/camera-recorder',
    title: 'Camera Recorder & Snapshot Lab',
    icon: '📷',
    description:
      'Preview webcam streams locally, record WebM video clips, and capture EXIF-stripped PNG snapshots without uploading.',
    category: 'qr-barcode',
    status: 'live',
    runtime: 'browser-hardware',
    keywords: ['camera', 'webcam', 'video', 'recorder', 'snapshot', 'media', 'exif'],
    itToolsAliases: ['Camera recorder'],
  },
  {
    id: 'data-faker',
    path: '/tools/data-faker',
    title: 'Developer Data Faker & Random Studio',
    icon: '🎲',
    description:
      'Insomnia-style mock data generator: build fake JSON/CSV/SQL fixtures, render {{template}} payloads, and roll random numbers/colors locally.',
    category: 'development',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['faker', 'mock data', 'insomnia', 'random number', 'random color', 'seed', 'test card', 'csv', 'sql'],
    subTools: [
      { id: 'faker-schema', title: 'Schema Faker (JSON / CSV / SQL)', tab: 'schema', keywords: ['faker', 'mock', 'csv', 'sql', 'json'] },
      { id: 'faker-tpl', title: 'Insomnia {{template}} Faker', tab: 'template', keywords: ['insomnia', 'template', 'payload'] },
      { id: 'faker-quick', title: 'Random Number & Color Roller', tab: 'quick-random', keywords: ['random number', 'random color', 'hex'] },
    ],
  },
  {
    id: 'api-security',
    path: '/tools/api-security',
    title: 'cURL, Webhook HMAC & CSP Studio',
    icon: '🛡️',
    description:
      'Convert cURL to fetch/Python/Go with credential leak checks, verify GitHub/Stripe/Slack webhook HMAC signatures, and audit or build CSP headers.',
    category: 'web-security',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['curl', 'fetch', 'webhook', 'hmac', 'stripe', 'github', 'slack', 'csp', 'security headers', 'hsts'],
    subTools: [
      { id: 'curl-conv', title: 'cURL → fetch / Python / Go', tab: 'curl', keywords: ['curl', 'fetch', 'python', 'go'] },
      { id: 'webhook-hmac', title: 'Webhook HMAC Debugger', tab: 'webhook', keywords: ['webhook', 'hmac', 'stripe', 'github', 'slack'] },
      { id: 'csp-audit', title: 'Security Headers & CSP Builder', tab: 'headers-csp', keywords: ['csp', 'hsts', 'headers'] },
    ],
  },
  {
    id: 'oauth-saml',
    path: '/tools/oauth-saml',
    title: 'OAuth PKCE & SAML 2.0 Debugger',
    icon: '🎫',
    description:
      'Generate OAuth 2.0 PKCE S256 verifiers/challenges and decode/audit Base64 or Deflate SAML 2.0 assertions locally.',
    category: 'tokens',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['oauth', 'pkce', 's256', 'oidc', 'saml', 'sso', 'assertion', 'authorization url'],
    subTools: [
      { id: 'oauth-pkce', title: 'OAuth 2.0 PKCE & Auth URL', tab: 'pkce', keywords: ['oauth', 'pkce', 'oidc'] },
      { id: 'saml-debug', title: 'SAML 2.0 Decoder & Audit', tab: 'saml', keywords: ['saml', 'sso', 'xml'] },
    ],
  },
  {
    id: 'jwk-ssh',
    path: '/tools/jwk-ssh',
    title: 'JWK ↔ PEM & SSH Key Fingerprint',
    icon: '🔑',
    description:
      'Convert RSA/EC/Ed25519 keys between JWK JSON and PEM, compute RFC 7638 jkt thumbprints, and inspect OpenSSH SHA-256 fingerprints.',
    category: 'pki',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['jwk', 'pem', 'spki', 'pkcs8', 'rfc7638', 'ssh', 'ed25519', 'fingerprint'],
    subTools: [
      { id: 'jwk-pem', title: 'JWK ↔ PEM & RFC 7638 Thumbprint', tab: 'jwk-pem', keywords: ['jwk', 'pem', 'jkt'] },
      { id: 'ssh-fp', title: 'OpenSSH Public Key Fingerprint', tab: 'ssh', keywords: ['ssh', 'ed25519', 'rsa', 'sha256'] },
    ],
  },
  {
    id: 'har-exif',
    path: '/tools/har-exif',
    title: 'HAR Auditor & Image EXIF Stripper',
    icon: '🔎',
    description:
      'Audit HTTP Archive (.har) captures offline for leaked tokens & slow requests, and inspect or strip JPEG/GPS EXIF metadata from images.',
    category: 'secrets',
    status: 'live',
    runtime: 'browser-only',
    keywords: ['har', 'http archive', 'waterfall', 'exif', 'gps', 'metadata', 'privacy', 'image strip'],
    subTools: [
      { id: 'har-audit', title: 'HAR HTTP Capture & Secret Audit', tab: 'har', keywords: ['har', 'capture', 'leak'] },
      { id: 'exif-strip', title: 'Image EXIF Inspector & Stripper', tab: 'exif', keywords: ['exif', 'gps', 'strip', 'metadata'] },
    ],
  },
  {
    id: 'network-diagnostics',
    path: '/tools/network-diagnostics',
    title: 'Live DNS (Cloudflare/Google/Quad9) & Ports',
    icon: '📡',
    description:
      'Resolve DNS directly in browser with key-free DoH (Cloudflare, Google, Quad9) or check System DNS & raw TCP ports via Desktop/Relay.',
    category: 'network',
    status: 'live',
    runtime: 'relay-or-desktop',
    keywords: ['dns', 'doh', 'cloudflare', 'google dns', 'quad9', 'port check', 'tcp', 'diagnostics'],
  },
]

export function getToolById(id: string): ToolDefinition | undefined {
  return tools.find((tool) => tool.id === id)
}

export function getCategoryById(id: ToolCategory): CategoryDefinition | undefined {
  return categories.find((cat) => cat.id === id)
}

export function matchesToolSearch(tool: ToolDefinition, query: string): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  if (tool.title.toLowerCase().includes(q)) return true
  if (tool.description.toLowerCase().includes(q)) return true
  if (tool.keywords?.some((k) => k.toLowerCase().includes(q))) return true
  if (tool.itToolsAliases?.some((a) => a.toLowerCase().includes(q))) return true
  if (tool.subTools?.some((s) => s.title.toLowerCase().includes(q) || s.keywords.some((k) => k.toLowerCase().includes(q)))) {
    return true
  }
  return false
}

export function buildSubToolPath(tool: ToolDefinition, sub: SubToolDefinition): string {
  return `${tool.path}?tab=${encodeURIComponent(sub.tab)}${sub.queryParams ? `&${sub.queryParams}` : ''}`
}

export function searchSubTools(query: string): { tool: ToolDefinition; subTool: SubToolDefinition; path: string }[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const matches: { tool: ToolDefinition; subTool: SubToolDefinition; path: string }[] = []
  for (const tool of tools) {
    for (const subTool of tool.subTools ?? []) {
      if (
        subTool.title.toLowerCase().includes(q) ||
        subTool.keywords.some((k) => k.toLowerCase().includes(q))
      ) {
        matches.push({ tool, subTool, path: buildSubToolPath(tool, subTool) })
      }
    }
  }
  return matches
}
