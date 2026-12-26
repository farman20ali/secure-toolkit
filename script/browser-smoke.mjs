import fs from 'node:fs'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..')
const PREVIEW_PORT = Number(process.env.SMOKE_PORT || 4173)
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`

function detectDistBasePath() {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'dist/index.html'), 'utf8')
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

async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // Server not listening yet
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server at ${url} did not respond within ${timeoutMs}ms`)
}

async function main() {
  const { chromium } = await import('playwright').catch(() => {
    throw new Error(
      'Playwright is not installed. Run "npm install --no-save playwright && npx playwright install chromium" first.',
    )
  })

  if (!fs.existsSync(path.join(ROOT_DIR, 'dist/index.html'))) {
    throw new Error('dist/index.html not found. Run "npm run build" before running browser smoke tests.')
  }

  const viteBin = path.join(ROOT_DIR, 'node_modules/vite/bin/vite.js')
  const previewProc = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--strictPort'],
    { cwd: ROOT_DIR, stdio: 'pipe' },
  )

  const basePrefix = detectDistBasePath()
  const waitUrl = `${BASE_URL}${basePrefix || '/'}`
  const routes = extractRoutes()
  const viewports = [
    { name: 'desktop-1280', width: 1280, height: 800 },
    { name: 'mobile-375', width: 375, height: 844 },
  ]

  const failures = []

  try {
    await waitForServer(waitUrl)
    const browser = await chromium.launch({ headless: true })

    try {
      for (const vp of viewports) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
        const page = await context.newPage()

        for (const route of routes) {
          const pageErrors = []
          const consoleErrors = []
          const onPageError = (err) => pageErrors.push(err.message)
          const onConsole = (msg) => {
            if (msg.type() === 'error') consoleErrors.push(msg.text())
          }
          page.on('pageerror', onPageError)
          page.on('console', onConsole)

          try {
            const targetUrl = `${BASE_URL}${basePrefix}${route}`
            await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 })
            await page.waitForFunction(
              () => {
                const text = document.body?.innerText?.trim() || ''
                return text.length > 0 && !text.includes('Loading utility module')
              },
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
            if (consoleErrors.length > 0) {
              failures.push(`[${vp.name}] ${route}: console.error -> ${consoleErrors.join(' | ')}`)
            }
          } catch (err) {
            failures.push(`[${vp.name}] ${route}: navigation/check failed -> ${err instanceof Error ? err.message : String(err)}`)
          } finally {
            page.off('pageerror', onPageError)
            page.off('console', onConsole)
          }
        }

        await context.close()
      }
    } finally {
      await browser.close()
    }
  } finally {
    previewProc.kill()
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
