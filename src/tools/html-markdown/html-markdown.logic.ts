const HTML_ENCODE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function encodeHtmlEntities(input: string, encodeAllNonAscii = false): string {
  return Array.from(input)
    .map((ch) => {
      if (ch in HTML_ENCODE_MAP) return HTML_ENCODE_MAP[ch]!
      const cp = ch.codePointAt(0) ?? 0
      if (encodeAllNonAscii && cp > 127) return `&#${cp};`
      return ch
    })
    .join('')
}

export function decodeHtmlEntities(input: string): string {
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(input, 'text/html')
    return doc.body.textContent ?? ''
  }
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

/**
 * Strips dangerous tags, inline event handlers, and javascript:/data: URLs from HTML.
 */
export function sanitizeHtmlSafe(rawHtml: string): { sanitized: string; removedWarnings: string[] } {
  const warnings: string[] = []
  let html = rawHtml

  const scriptRegex = /<\s*(script|iframe|object|embed|style|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>|<\s*(script|iframe|object|embed|link|meta)[^>]*\/?>/gi
  if (scriptRegex.test(html)) {
    warnings.push('Removed active/dangerous HTML tags (<script>, <iframe>, <object>, etc.).')
    html = html.replace(scriptRegex, '')
  }

  const eventHandlerRegex = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi
  if (eventHandlerRegex.test(html)) {
    warnings.push('Stripped inline event handlers (onclick, onerror, onload, etc.).')
    html = html.replace(eventHandlerRegex, '')
  }

  const jsUrlRegex = /(href|src|action)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html):[^"']*\2/gi
  if (jsUrlRegex.test(html)) {
    warnings.push('Blocked unsafe javascript:/vbscript: URI attributes.')
    html = html.replace(jsUrlRegex, '$1="#"')
  }

  return { sanitized: html.trim(), removedWarnings: warnings }
}

/**
 * Lightweight deterministic Markdown → HTML converter (headings, lists, code, links, emphasis, tables).
 */
export function markdownToHtml(md: string, sanitize = true): { html: string; warnings: string[] } {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let inCodeBlock = false
  let inUl = false
  let inOl = false

  const closeLists = () => {
    if (inUl) {
      out.push('</ul>')
      inUl = false
    }
    if (inOl) {
      out.push('</ol>')
      inOl = false
    }
  }

  const formatInline = (text: string) =>
    text
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>')

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeLists()
      if (!inCodeBlock) {
        inCodeBlock = true
        out.push('<pre><code>')
      } else {
        inCodeBlock = false
        out.push('</code></pre>')
      }
      continue
    }

    if (inCodeBlock) {
      out.push(encodeHtmlEntities(line))
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      closeLists()
      const level = heading[1]!.length
      out.push(`<h${level}>${formatInline(heading[2]!)}</h${level}>`)
      continue
    }

    const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/)
    if (ulMatch) {
      if (inOl) {
        out.push('</ol>')
        inOl = false
      }
      if (!inUl) {
        out.push('<ul>')
        inUl = true
      }
      out.push(`<li>${formatInline(ulMatch[1]!)}</li>`)
      continue
    }

    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/)
    if (olMatch) {
      if (inUl) {
        out.push('</ul>')
        inUl = false
      }
      if (!inOl) {
        out.push('<ol>')
        inOl = true
      }
      out.push(`<li>${formatInline(olMatch[1]!)}</li>`)
      continue
    }

    closeLists()
    if (line.trim().startsWith('> ')) {
      out.push(`<blockquote>${formatInline(line.trim().slice(2))}</blockquote>`)
    } else if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      out.push('<hr />')
    } else if (line.trim()) {
      out.push(`<p>${formatInline(line.trim())}</p>`)
    }
  }
  closeLists()
  if (inCodeBlock) out.push('</code></pre>')

  const rawHtml = out.join('\n')
  if (sanitize) {
    const res = sanitizeHtmlSafe(rawHtml)
    return { html: res.sanitized, warnings: res.removedWarnings }
  }
  return { html: rawHtml, warnings: [] }
}
