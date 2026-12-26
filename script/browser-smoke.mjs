import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const PREVIEW_PORT = Number(process.env.SMOKE_PORT || 4173)
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
}

function detectDistBasePath() {
  const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8')
  const match = indexHtml.match(/(?:src|href)="(\/[^"]*?)assets\//)
  if (!match || !match[1] || match[1] === '/') return ''
  return match[1].replace(/\/$/, '')
}

function extractRoutes() {
  const registrySource = fs.readFileSync(path.join(ROOT_DIR, 'src/tools/registry.ts'), 'utf8')
  const routes = new Set(['/', '/tools/base32'])
  const regex = /path:\s*'(\/tools\/[^']+)'/g
  let match
  while ((match = regex.exec(registrySource)) !== null) {
    routes.add(match[1])
  }
  return Array.from(routes)
}

function startDistSpaServer(basePrefix) {
  const server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0] || '/'
    let relPath = rawPath
    if (basePrefix) {
      if (!rawPath.startsWith(basePrefix)) {
        res.writeHead(404)
        res.end(`Not Found (outside base prefix ${basePrefix})`)
        return
      }
      relPath = rawPath.slice(basePrefix.length) || '/'
    }

    const normalized = path.posix.normalize(relPath).replace(/^\/+/, '')
    const candidatePath = path.resolve(DIST_DIR, normalized)
    if (!candidatePath.startsWith(DIST_DIR)) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }

    if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
      const ext = path.extname(candidatePath).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
      fs.createReadStream(candidatePath).pipe(res)
      return
    }

    // Serve 404 for missing file assets with extensions (e.g. broken .webmanifest or .js paths)
    if (path.extname(normalized)) {
      res.writeHead(404)
      res.end(`Not Found: ${rawPath}`)
      return
    }

    // SPA route fallback (serves dist/index.html just like GitHub Pages 404.html / Tauri)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    fs.createReadStream(path.join(DIST_DIR, 'index.html')).pipe(res)
  })

  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(PREVIEW_PORT, '127.0.0.1', () => resolve(server))
  })
}

async function main() {
  const { chromium } = await import('playwright').catch(() => {
    throw new Error(
      'Playwright is not installed. Run "npm install --no-save playwright && npx playwright install chromium" first.',
    )
  })

  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('dist/index.html not found. Run "npm run build" before running browser smoke tests.')
  }

  const basePrefix = detectDistBasePath()
  const server = await startDistSpaServer(basePrefix)
  const routes = extractRoutes()
  const viewports = [
    { name: 'desktop-1280', width: 1280, height: 800 },
    { name: 'mobile-375', width: 375, height: 844 },
  ]

  const failures = []

  try {
    const browser = await chromium.launch({ headless: true })

    try {
      for (const vp of viewports) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
        const page = await context.newPage()

        for (const route of routes) {
          const pageErrors = []
          const consoleErrors = []
          const badResponses = []
          const onPageError = (err) => pageErrors.push(err.message)
          const onConsole = (msg) => {
            if (msg.type() === 'error') consoleErrors.push(msg.text())
          }
          const onResponse = (resp) => {
            if (resp.status() >= 400 && resp.url().startsWith(BASE_URL)) {
              badResponses.push(`${resp.status()} ${resp.url()}`)
            }
          }
          page.on('pageerror', onPageError)
          page.on('console', onConsole)
          page.on('response', onResponse)

          try {
            const targetUrl = `${BASE_URL}${basePrefix}${route}`
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 })
            await page.waitForFunction(
              () => {
                const text = document.body?.innerText?.trim() || ''
                return text.length > 0 && !text.includes('Loading utility module')
              },
              null,
              { timeout: 10000 },
            )

            const metrics = await page.evaluate(() => ({
              scrollWidth: document.documentElement.scrollWidth,
              innerWidth: window.innerWidth,
              textLength: (document.body?.innerText || '').trim().length,
            }))

            if (metrics.textLength === 0) {
              failures.push(`[${vp.name}] ${route}: empty body rendered`)
            }
            if (metrics.scrollWidth > metrics.innerWidth + 2) {
              failures.push(
                `[${vp.name}] ${route}: horizontal overflow (${metrics.scrollWidth}px > ${metrics.innerWidth}px)`,
              )
            }
            if (pageErrors.length > 0) {
              failures.push(`[${vp.name}] ${route}: pageerror -> ${pageErrors.join(' | ')}`)
            }
            if (badResponses.length > 0) {
              failures.push(`[${vp.name}] ${route}: http error -> ${badResponses.join(' | ')}`)
            }
            if (consoleErrors.length > 0) {
              failures.push(`[${vp.name}] ${route}: console.error -> ${consoleErrors.join(' | ')}`)
            }
          } catch (err) {
            const extra = [
              pageErrors.length ? `pageerror=${pageErrors.join('; ')}` : '',
              badResponses.length ? `http=${badResponses.join('; ')}` : '',
              consoleErrors.length ? `console=${consoleErrors.join('; ')}` : '',
            ]
              .filter(Boolean)
              .join(' ')
            failures.push(
              `[${vp.name}] ${route}: navigation/check failed -> ${err instanceof Error ? err.message : String(err)}${extra ? ` (${extra})` : ''}`,
            )
          } finally {
            page.off('pageerror', onPageError)
            page.off('console', onConsole)
            page.off('response', onResponse)
          }
        }

        await context.close()
      }
    } finally {
      await browser.close()
    }
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }

  console.log(`Checked ${routes.length} routes across ${viewports.length} viewports (${routes.length * viewports.length} visits).`)
  if (failures.length > 0) {
    console.error(`Browser smoke failures (${failures.length}):`)
    for (const f of failures) console.error(`  - ${f}`)
    process.exit(1)
  }
  console.log('All routes passed desktop (1280px) & mobile (375px) smoke checks with zero overflow or console errors.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
