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

export function sanitizeSvgSafe(rawSvg: string): { sanitized: string; warnings: string[] } {
  const warnings: string[] = []
  let out = rawSvg

  const dangerousTagRe = /<\s*(script|foreignObject|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>|<\s*(script|foreignObject|iframe|object|embed)[^>]*\/?>/gi
  if (dangerousTagRe.test(out)) {
    warnings.push('Stripped executable/embedded SVG elements (<script>, <foreignObject>, <iframe>).')
    out = out.replace(dangerousTagRe, '')
  }

  const eventRe = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi
  if (eventRe.test(out)) {
    warnings.push('Removed inline SVG event attributes (onload, onclick, onerror, etc.).')
    out = out.replace(eventRe, '')
  }

  const jsHrefRe = /(href|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html):[^"']*\2/gi
  if (jsHrefRe.test(out)) {
    warnings.push('Blocked unsafe javascript:/data:text/html xlink:href/href attributes.')
    out = out.replace(jsHrefRe, '$1="#"')
  }

  return { sanitized: out.trim(), warnings }
}
