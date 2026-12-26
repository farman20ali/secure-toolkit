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
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'lineargradient', 'radialgradient', 'stop', 'title', 'desc',
])

const SAFE_HTML_ATTRS = new Set([
  'href', 'src', 'alt', 'title', 'target', 'rel',
  'class', 'id', 'width', 'height', 'colspan', 'rowspan', 'scope', 'align',
  'xmlns', 'viewbox', 'd', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'points', 'opacity', 'transform',
  'offset', 'stop-color', 'stop-opacity', 'text-anchor', 'dominant-baseline', 'font-size', 'font-weight',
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
 * Extended deterministic Markdown → HTML converter supporting headings, GFM tables,
 * fenced code blocks, task lists, blockquotes, images, links, bold/italic/strikethrough, and hrs.
 * Runs DOM-based sanitization by default.
 */
export function markdownToHtml(md: string, sanitize = true): { html: string; warnings: string[] } {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let inCodeBlock = false
  let inUl = false
  let inOl = false
  let inBlockquote = false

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

  const closeBlockquote = () => {
    if (inBlockquote) {
      out.push('</blockquote>')
      inBlockquote = false
    }
  }

  const formatInline = (text: string) => {
    const placeholders: string[] = []
    const stash = (html: string) => {
      const idx = placeholders.length
      placeholders.push(html)
      return `%%SEC_MD_TOKEN_${idx}%%`
    }

    // 1. Protect inline code spans first so formatting rules don't touch code contents
    let work = text.replace(/`([^`]+)`/g, (_m, c: string) =>
      stash(`<code>${encodeHtmlEntities(c)}</code>`),
    )

    // 2. Protect backslash-escaped Markdown punctuation
    work = work.replace(/\\([\\`*_{}[\]()#+\-.!~|>])/g, (_m, ch: string) =>
      stash(encodeHtmlEntities(ch)),
    )

    // 3. Protect images, links, and autolinks BEFORE bold/italic/underscore formatting
    //    so URLs containing `_` or `~` (e.g. `my_file_name.png`) are never mangled.
    work = work
      .replace(/!\[([^\]]*)\]\(([^)\s]+(?:\s+"[^"]*")?)\)/g, (_m, alt: string, rawUrl: string) => {
        const cleanUrl = rawUrl.replace(/\s+"[^"]*"$/, '').trim()
        const safeSrc = isSafeSanitizedUrl(cleanUrl, true) ? encodeHtmlEntities(cleanUrl) : ''
        return stash(`<img src="${safeSrc}" alt="${encodeHtmlEntities(alt)}" />`)
      })
      .replace(/\[([^\]]+)\]\(([^)\s]+(?:\s+"[^"]*")?)\)/g, (_m, label: string, rawUrl: string) => {
        const cleanUrl = rawUrl.replace(/\s+"[^"]*"$/, '').trim()
        const safeHref = isSafeSanitizedUrl(cleanUrl, false) ? encodeHtmlEntities(cleanUrl) : '#'
        const formattedLabel = label.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>')
        return stash(`<a href="${safeHref}" rel="noopener noreferrer">${formattedLabel}</a>`)
      })
      .replace(/<(https?:\/\/[^\s<>]+)>/g, (_m, url: string) => {
        const safeHref = isSafeSanitizedUrl(url, false) ? encodeHtmlEntities(url) : '#'
        return stash(`<a href="${safeHref}" rel="noopener noreferrer">${encodeHtmlEntities(url)}</a>`)
      })

    // 4. Inline emphasis, highlight, strikethrough
    work = work
      .replace(/==([^=]+)==/g, '<mark>$1</mark>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>')
      .replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>')
      .replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')

    return work.replace(/%%SEC_MD_TOKEN_(\d+)%%/g, (_m, idxStr: string) => placeholders[Number(idxStr)] ?? '')
  }

  const splitTableRow = (line: string): string[] =>
    line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim())

  const isTableDivider = (line: string): boolean => {
    const cells = splitTableRow(line)
    return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c))
  }

  let paragraphLines: string[] = []
  const flushParagraph = () => {
    if (paragraphLines.length === 0) return
    out.push(`<p>${formatInline(paragraphLines.join(' '))}</p>`)
    paragraphLines = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const trimmed = line.trim()

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      flushParagraph()
      closeLists()
      closeBlockquote()
      if (!inCodeBlock) {
        inCodeBlock = true
        const lang = trimmed.slice(3).trim().replace(/[^a-zA-Z0-9_-]/g, '')
        out.push(lang ? `<pre><code class="language-${lang}">` : '<pre><code>')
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

    // GFM Table detection: header row + separator row
    if (line.includes('|') && i + 1 < lines.length && lines[i + 1]!.includes('|') && isTableDivider(lines[i + 1]!)) {
      flushParagraph()
      closeLists()
      closeBlockquote()
      const headers = splitTableRow(line)
      out.push('<table>')
      out.push('<thead><tr>' + headers.map((h) => `<th>${formatInline(h)}</th>`).join('') + '</tr></thead>')
      out.push('<tbody>')
      i += 2
      while (i < lines.length && lines[i]!.includes('|') && lines[i]!.trim()) {
        const cols = splitTableRow(lines[i]!)
        out.push('<tr>' + headers.map((_h, idx) => `<td>${formatInline(cols[idx] ?? '')}</td>`).join('') + '</tr>')
        i++
      }
      i--
      out.push('</tbody></table>')
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      flushParagraph()
      closeLists()
      closeBlockquote()
      const level = heading[1]!.length
      out.push(`<h${level}>${formatInline(heading[2]!.trim())}</h${level}>`)
      continue
    }

    const bqMatch = line.match(/^\s*>\s?(.*)$/)
    if (bqMatch) {
      flushParagraph()
      closeLists()
      if (!inBlockquote) {
        out.push('<blockquote>')
        inBlockquote = true
      }
      if (bqMatch[1]!.trim()) out.push(`<p>${formatInline(bqMatch[1]!)}</p>`)
      continue
    }
    closeBlockquote()

    const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/)
    if (ulMatch) {
      flushParagraph()
      if (inOl) {
        out.push('</ol>')
        inOl = false
      }
      if (!inUl) {
        out.push('<ul>')
        inUl = true
      }
      const itemBody = ulMatch[1]!
      const taskMatch = itemBody.match(/^\[( |x|X)\]\s+(.+)$/)
      if (taskMatch) {
        const checked = taskMatch[1]!.toLowerCase() === 'x'
        out.push(`<li>${checked ? '☑' : '☐'} ${formatInline(taskMatch[2]!)}</li>`)
      } else {
        out.push(`<li>${formatInline(itemBody)}</li>`)
      }
      continue
    }

    const olMatch = line.match(/^\s*\d+\.\s+(.+)$/)
    if (olMatch) {
      flushParagraph()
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
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph()
      out.push('<hr />')
    } else if (!trimmed) {
      flushParagraph()
    } else {
      paragraphLines.push(trimmed)
    }
  }
  flushParagraph()
  closeLists()
  closeBlockquote()
  if (inCodeBlock) out.push('</code></pre>')

  const rawHtml = out.join('\n')
  if (sanitize) {
    const res = sanitizeHtmlSafe(rawHtml)
    return { html: res.sanitized, warnings: res.removedWarnings }
  }
  return { html: rawHtml, warnings: [] }
}

const STRIPPED_HTML_TO_MD_TAGS = new Set(['script', 'style', 'iframe', 'object', 'embed'])

function nodeChildrenToMd(node: Node, listDepth = 0): string {
  return Array.from(node.childNodes)
    .map((child) => domNodeToMarkdown(child, listDepth))
    .join('')
}

function domNodeToMarkdown(node: Node, listDepth = 0): string {
  if (node.nodeType === 3) {
    // Text node: collapse runs of whitespace inside prose
    return (node.textContent ?? '').replace(/\s+/g, ' ')
  }
  if (node.nodeType !== 1) return ''

  const el = node as Element
  const tag = el.tagName.toLowerCase()
  if (STRIPPED_HTML_TO_MD_TAGS.has(tag)) return ''

  switch (tag) {
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6': {
      const level = Number(tag.slice(1))
      return `\n${'#'.repeat(level)} ${nodeChildrenToMd(el, listDepth).trim()}\n\n`
    }
    case 'p': {
      const inner = nodeChildrenToMd(el, listDepth).trim()
      return inner ? `\n${inner}\n\n` : ''
    }
    case 'br':
      return '  \n'
    case 'hr':
      return '\n---\n\n'
    case 'strong':
    case 'b': {
      const inner = nodeChildrenToMd(el, listDepth).trim()
      return inner ? `**${inner}**` : ''
    }
    case 'em':
    case 'i': {
      const inner = nodeChildrenToMd(el, listDepth).trim()
      return inner ? `*${inner}*` : ''
    }
    case 'del':
    case 's': {
      const inner = nodeChildrenToMd(el, listDepth).trim()
      return inner ? `~~${inner}~~` : ''
    }
    case 'mark': {
      const inner = nodeChildrenToMd(el, listDepth).trim()
      return inner ? `==${inner}==` : ''
    }
    case 'blockquote': {
      const inner = nodeChildrenToMd(el, listDepth)
        .replace(/\n{2,}/g, '\n')
        .trim()
      if (!inner) return ''
      const quoted = inner
        .split('\n')
        .filter((line) => line.trim().length > 0)
        .map((line) => `> ${line}`)
        .join('\n')
      return `\n${quoted}\n\n`
    }
    case 'a': {
      const href = el.getAttribute('href') ?? ''
      const label = nodeChildrenToMd(el, listDepth).trim() || href
      const safeHref = isSafeSanitizedUrl(href, false) ? href : '#'
      return `[${label}](${safeHref})`
    }
    case 'img': {
      const src = el.getAttribute('src') ?? ''
      const alt = el.getAttribute('alt') ?? ''
      if (!isSafeSanitizedUrl(src, true)) return ''
      return `![${alt}](${src})`
    }
    case 'ul':
    case 'ol': {
      const ordered = tag === 'ol'
      const indent = '  '.repeat(listDepth)
      let idx = 1
      const items = Array.from(el.children)
        .filter((c) => c.tagName.toLowerCase() === 'li')
        .map((li) => {
          const marker = ordered ? `${idx++}. ` : '- '
          const content = nodeChildrenToMd(li, listDepth + 1)
            .replace(/\n{2,}/g, '\n')
            .trim()
          return `${indent}${marker}${content}`
        })
      return `${listDepth === 0 ? '\n' : '\n'}${items.join('\n')}${listDepth === 0 ? '\n\n' : ''}`
    }
    case 'table': {
      const rows = Array.from(el.querySelectorAll('tr'))
      if (rows.length === 0) return ''
      const matrix = rows.map((tr) =>
        Array.from(tr.children)
          .filter((c) => c.tagName.toLowerCase() === 'th' || c.tagName.toLowerCase() === 'td')
          .map((cell) => nodeChildrenToMd(cell, listDepth).replace(/\s+/g, ' ').trim()),
      )
      const colCount = Math.max(...matrix.map((r) => r.length), 1)
      const padRow = (r: string[]) => `| ${Array.from({ length: colCount }, (_v, i) => r[i] ?? '').join(' | ')} |`
      const header = padRow(matrix[0] ?? [])
      const sep = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`
      const body = matrix.slice(1).map(padRow)
      return `\n${[header, sep, ...body].join('\n')}\n\n`
    }
    default:
      return nodeChildrenToMd(el, listDepth)
  }
}

/**
 * Converts HTML into clean Markdown using DOMParser while dropping dangerous elements.
 */
export function htmlToMarkdown(rawHtml: string): { markdown: string; warnings: string[] } {
  if (!rawHtml.trim()) return { markdown: '', warnings: [] }
  const cleaned = sanitizeHtmlSafe(rawHtml)
  const doc = new DOMParser().parseFromString(cleaned.sanitized, 'text/html')
  const md = nodeChildrenToMd(doc.body, 0)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return { markdown: md, warnings: cleaned.removedWarnings }
}
