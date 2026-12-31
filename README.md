# 🔐 Secure Toolkit

> **50+ privacy-first security laboratory & developer IT-tools — local-first in your browser or Tauri desktop app.**
> No telemetry, no analytics, no tracking. Browser-only tools run strictly in local memory; hardware and network-socket tools are explicitly labeled.

**Live site →** [`https://farman20ali.github.io/secure-toolkit/`](https://farman20ali.github.io/secure-toolkit/)  
**Docker Hub →** [`alienhub/secure-toolkit`](https://hub.docker.com/r/alienhub/secure-toolkit)

![Deploy to GitHub Pages](https://github.com/farman20ali/secure-toolkit/actions/workflows/deploy-pages.yml/badge.svg)
[![Docker Hub](https://img.shields.io/docker/v/alienhub/secure-toolkit?label=Docker%20Hub&logo=docker&sort=semver)](https://hub.docker.com/r/alienhub/secure-toolkit)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite)
![Tauri](https://img.shields.io/badge/Tauri-2-FFC131?logo=tauri)

---

## ✨ Tool Categories (55 Utilities / 50+ Tools)

| Category | Tools Included |
|---|---|
| **🔐 Cryptography** | AES-GCM & ECDSA Digital Signatures, Hash & HMAC Generator (SHA-2/SHA-3/RIPEMD-160/MD5), RSA Key Generator (2048/4096-bit), UUID Generator (v4/v7), ULID & BIP39 Seed Studio |
| **🔑 Authentication & Passwords** | Password / Token / Bcrypt / PBKDF2 Studio, Password Security Analyzer, TOTP Generator & QR Tool, Passkey & WebAuthn Sandbox *(Hardware API)* |
| **🎫 Token & Identity** | JWT Encoder, Decoder & Signature Verifier (`HS*`, `RS*`, `ES*`), OAuth PKCE & SAML 2.0 Debugger |
| **📜 PKI & Certificates** | X.509 Certificate Inspector, JWK ↔ PEM & SSH Key Fingerprint, PDF Signature & Threat Inspector |
| **📱 QR, Barcode & Media** | QR & Barcode Security Lab *(Hardware API for live camera)*, SVG Placeholder & XSS Sanitizer, Camera Recorder & Snapshot Lab *(Hardware API)* |
| **🌐 Web & HTTP Security** | URL Security Analyzer & Parser, URL Encode/Decode, HTTP Status/MIME/Keycode Lab, Basic Auth & Security Meta Tags, SafeLink/Email/UA Decoder, HTML Entities/Markdown/WYSIWYG/XSS Sanitizer, cURL, Webhook HMAC & CSP Studio, Device & Browser Security Info *(Hardware API)*, SMTP Security & Mail Tester Studio *(Relay / Desktop)* |
| **📡 Network & Diagnostics** | IPv4/IPv6 & MAC Network Suite (CIDR, range expander, IPv6 ULA, offline OUI), Live DNS (Cloudflare/Google/Quad9) & TCP Port Diagnostics *(Relay / Desktop)* |
| **🕵️ Secret & PII Detection** | Secret & Credential Detector (`.env`, code, JSON), HAR Auditor & Image EXIF Stripper |
| **🔄 Converters & Encodings** | JSON/YAML/TOML/XML/CSV Converter & Structural JSON Diff, Chainable Encoding Lab, Base32/Base64 Encoder/Decoder, Base64 File & Data URI Studio, File Integrity & Magic Byte Inspector, Date-Time & Epoch Converter, Color & WCAG Contrast Studio, Integer Base & Roman Converter, Temperature & Unit Converter |
| **🛠️ Development & DevOps** | JSON Explorer & Diagnostic Lab, Code/YAML/SQL Beautifier, Code & Text Diff Comparer, Regex Tester & ReDoS Guard, Docker Run → Compose & Audit, Chmod Calculator & Port Studio, Crontab Builder & List Converter, Git Security & Command Memo, Developer Data Faker & Random Studio |
| **📝 Text & Data Utilities** | Text Transformer Suite (Case, Slug, Numeronym, NATO, Binary, Unicode, ASCII Banner), Text Stats/PII Redactor/Lorem/Emoji, IBAN Validator & Phone Parser |
| **📐 Math & Measurement** | Safe Math Expression Evaluator, Percentage & Transfer ETA Calculators, Chronometer & Benchmark Builder |

---

## 🛡️ Threat Model & Execution Modes

| Mode | Guarantee |
|---|---|
| **Browser-Only (Default)** | Executes 100% inside the browser sandbox with zero network calls. Powered by Web Crypto API (`crypto.subtle`) and client-side parsers. |
| **Hardware API** | Uses local browser/OS device APIs (`navigator.credentials`, `navigator.mediaDevices`) with explicit user permission; no media or credentials are uploaded. |
| **Relay / Desktop (`NET`)** | Tools that require raw TCP/DNS/SMTP sockets (**SMTP Tester**, **Live DNS & TCP Port Diagnostics**) cannot run purely in browser sandboxes. They execute via the Tauri Desktop native Rust backend or the authenticated local Node relay (`npm run relay`, bound to `127.0.0.1` with a per-run secret token). |

---

## 🚀 Local Development & Desktop App

### Prerequisites
- Node.js >= 22
- npm >= 10
- Optional (for local Tauri desktop builds): Rust (`rustup`), `cargo install tauri-cli --version "^2"`

### Web App
```bash
git clone https://github.com/farman20ali/secure-toolkit.git
cd secure-toolkit
npm install
npm run dev
```

### Self-Hosting with Docker
Pull and run the prebuilt hardened non-root image from [Docker Hub (`alienhub/secure-toolkit`)](https://hub.docker.com/r/alienhub/secure-toolkit):
```bash
docker pull alienhub/secure-toolkit:latest
docker run -d --name secure-toolkit -p 127.0.0.1:8080:8080 --restart unless-stopped alienhub/secure-toolkit:latest
```
Then open `http://127.0.0.1:8080` in your browser.

### Local Relay (for SMTP & Live DNS/Port Diagnostics in Browser)
```bash
npm run relay
```
Copy the random `Relay Access Token` printed in the terminal into the tool's Relay Token field.

### Desktop App (Tauri v2)
```bash
# Generate committed icons once if missing:
npm run tauri:icon
# Run desktop app in dev mode or build installer:
cargo tauri dev
cargo tauri build
```

> CI desktop builds in [`.github/workflows/build-desktop.yml`](./.github/workflows/build-desktop.yml) target **Ubuntu (`ubuntu-22.04`)** and **Windows (`windows-latest`)** on `v*` tags.

### Docker & Release Publishing
```bash
# Preview version bump + Docker build/push (updates package.json, Tauri, and Dockerfile)
npm run release -- patch --dry-run

# Bump version and publish alienhub/secure-toolkit:<version> and :latest to Docker Hub
npm run release -- patch

# Bump, publish Docker image, commit, tag vX.Y.Z, and push to trigger desktop CI
npm run release -- patch --git-push
```

See [docs/releasing.md](./docs/releasing.md) for full setup instructions (`.env.release`, `docker login`, multi-arch `buildx`, and custom registries like Harbor).

### Available Scripts
| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check (`tsc -b`) + build production bundle + `404.html` |
| `npm run test` | Run Vitest unit test suite |
| `npm run lint` | Run OxLint static analysis |
| `npm run relay` | Start local authenticated `127.0.0.1` SMTP & network relay |
| `npm run tauri:icon` | Generate multi-resolution Tauri desktop icons into `src-tauri/icons/` |
| `npm run release` | Bump package/Tauri/Dockerfile versions and build/push Docker image ([docs](./docs/releasing.md)) |

---

## 📄 License

[MIT License](./LICENSE) © [farman20ali](https://github.com/farman20ali)
