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

const SAFE_HTML_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'br', 'hr', 'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark',
  'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'span', 'div', 'sub', 'sup',
])

const SAFE_HTML_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'target', 'rel',
  'class', 'id', 'width', 'height', 'colspan', 'rowspan', 'scope',
])

export function isSafeSanitizedUrl(rawUrl: string, allowDataImage = false): boolean {
  // Strip ASCII control characters and whitespace before scheme inspection
  let cleaned = ''
  for (const ch of rawUrl) {
    const code = ch.charCodeAt(0)
    if (code > 0x20 && code !== 0x7f) cleaned += ch
  }
  const lower = cleaned.toLowerCase()
  if (!lower) return true
  if (lower.startsWith('#') || lower.startsWith('/') || lower.startsWith('./') || lower.startsWith('../')) {
    return true
  }
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('mailto:') || lower.startsWith('tel:')) {
    return true
  }
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=]+$/i.test(cleaned)) {
    return true
  }
  // Reject any explicit scheme (javascript:, vbscript:, data:, etc.)
  if (/^[a-z][a-z0-9+.-]*:/i.test(lower)) {
    return false
  }
  return true
}

/**
 * DOM-based allowlist HTML sanitizer.
 * Immune to regex bypasses such as `<img/src=x/onerror=alert(1)>`,
 * unquoted `href=javascript:...`, and entity-encoded `java&#x73;cript:`.
 */
export function sanitizeHtmlSafe(rawHtml: string): { sanitized: string; removedWarnings: string[] } {
  const warnings = new Set<string>()
  if (!rawHtml.trim()) return { sanitized: '', removedWarnings: [] }

  const parser = new DOMParser()
  const doc = parser.parseFromString(rawHtml, 'text/html')

  const walkAndClean = (root: Element) => {
    const children = Array.from(root.children)
    for (const el of children) {
      const tag = el.tagName.toLowerCase()
      if (!SAFE_HTML_TAGS.has(tag)) {
        warnings.add(`Removed disallowed HTML element <${tag}>.`)
        el.remove()
        continue
      }

      for (const attr of Array.from(el.attributes)) {
        const attrName = attr.name.toLowerCase()
        if (attrName.startsWith('on')) {
          warnings.add(`Stripped inline event handler "${attrName}".`)
          el.removeAttribute(attr.name)
          continue
        }
        if (!SAFE_HTML_ATTRS.has(attrName)) {
          warnings.add(`Removed disallowed attribute "${attrName}".`)
          el.removeAttribute(attr.name)
          continue
        }
        if (attrName === 'href' || attrName === 'src') {
          const allowDataImg = tag === 'img' && attrName === 'src'
          if (!isSafeSanitizedUrl(attr.value, allowDataImg)) {
            warnings.add(`Blocked unsafe ${attrName} URI scheme.`)
            el.removeAttribute(attr.name)
          }
        }
      }

      if (tag === 'a' && el.getAttribute('target') === '_blank') {
        el.setAttribute('rel', 'noopener noreferrer')
      }

      walkAndClean(el)
    }
  }

  walkAndClean(doc.body)
  return {
    sanitized: doc.body.innerHTML.trim(),
    removedWarnings: Array.from(warnings),
  }
}

/**
 * Lightweight deterministic Markdown → HTML converter (headings, lists, code, links, emphasis).
 * Runs DOM-based sanitization by default.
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
      .replace(/`([^`]+)`/g, (_m, c: string) => `<code>${encodeHtmlEntities(c)}</code>`)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, url: string) => {
        const safeHref = isSafeSanitizedUrl(url, false) ? encodeHtmlEntities(url) : '#'
        return `<a href="${safeHref}" rel="noopener noreferrer">${label}</a>`
      })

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
