import { isSafeSanitizedUrl } from '../html-markdown/html-markdown.logic'

export function generateSvgPlaceholder(opts: {
  width: number
  height: number
  bgColor: string
  textColor: string
  text: string
  fontSize?: number
}): string {
  const w = Math.max(16, Math.min(4096, Math.round(opts.width)))
  const h = Math.max(16, Math.min(4096, Math.round(opts.height)))
  const fs = opts.fontSize ?? Math.max(12, Math.round(Math.min(w, h) / 8))
  const safeText = (opts.text || `${w} × ${h}`)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="100%" height="100%" fill="${opts.bgColor}" />
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${opts.textColor}" font-family="system-ui, sans-serif" font-size="${fs}" font-weight="600">${safeText}</text>
</svg>`
}

const SAFE_SVG_TAGS = new Set([
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'lineargradient', 'radialgradient', 'stop',
  'clippath', 'mask', 'pattern', 'title', 'desc', 'use', 'a',
])

/**
 * DOM-based SVG allowlist sanitizer.
 * Strips `<script>`, `<foreignObject>`, `<animate>`, `<set>`, inline `on*` events,
 * and `javascript:`/`vbscript:`/`data:` `href`/`xlink:href` vectors including entity-encoded ones.
 */
export function sanitizeSvgSafe(rawSvg: string): { sanitized: string; warnings: string[] } {
  const warnings = new Set<string>()
  if (!rawSvg.trim()) return { sanitized: '', warnings: [] }

  const parser = new DOMParser()
  const doc = parser.parseFromString(rawSvg, 'text/html')

  const cleanElement = (root: Element) => {
    for (const el of Array.from(root.children)) {
      const tag = el.tagName.toLowerCase()
      if (!SAFE_SVG_TAGS.has(tag)) {
        warnings.add(`Removed disallowed SVG/HTML element <${tag}>.`)
        el.remove()
        continue
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase()
        if (name.startsWith('on')) {
          warnings.add(`Removed inline SVG event handler "${name}".`)
          el.removeAttribute(attr.name)
          continue
        }
        if (name === 'style') {
          const valLower = attr.value.toLowerCase()
          if (valLower.includes('javascript:') || valLower.includes('expression(') || valLower.includes('url(')) {
            warnings.add('Stripped potentially unsafe inline style attribute.')
            el.removeAttribute(attr.name)
          }
          continue
        }
        if (name === 'href' || name === 'xlink:href' || name === 'src') {
          if (!isSafeSanitizedUrl(attr.value, false)) {
            warnings.add(`Blocked unsafe ${name} URI scheme.`)
            el.removeAttribute(attr.name)
          }
        }
      }

      cleanElement(el)
    }
  }

  cleanElement(doc.body)
  return {
    sanitized: doc.body.innerHTML.trim(),
    warnings: Array.from(warnings),
  }
}
