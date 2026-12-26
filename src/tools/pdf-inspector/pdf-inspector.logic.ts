export interface PdfSignatureEntry {
  index: number
  subFilter?: string
  name?: string
  reason?: string
  location?: string
  signingTime?: string
  byteRange?: number[]
  coversFullDocument?: boolean
}

export interface PdfInspectionReport {
  isPdf: boolean
  version?: string
  fileSizeBytes: number
  pageCountEstimate: number
  metadata: Record<string, string>
  signatures: PdfSignatureEntry[]
  securityWarnings: string[]
}

function extractPdfField(block: string, key: string): string | undefined {
  const re = new RegExp(`/${key}\\s*(?:\\(([^)]*)\\)|/([^\\s/<>\\[\\]]+))`)
  const m = block.match(re)
  return m ? (m[1] ?? m[2])?.trim() : undefined
}

export function inspectPdfBytes(bytes: Uint8Array): PdfInspectionReport {
  const text = new TextDecoder('latin1').decode(bytes)
  const headerMatch = text.slice(0, 32).match(/^%PDF-(\d+\.\d+)/)

  if (!headerMatch) {
    return {
      isPdf: false,
      fileSizeBytes: bytes.length,
      pageCountEstimate: 0,
      metadata: {},
      signatures: [],
      securityWarnings: ['File does not start with %PDF- magic header.'],
    }
  }

  const version = headerMatch[1]
  const pageMatches = text.match(/\/Type\s*\/Page\b(?!s)/g)
  const pageCountEstimate = pageMatches ? pageMatches.length : 0

  const metadata: Record<string, string> = {}
  for (const key of ['Title', 'Author', 'Creator', 'Producer', 'CreationDate', 'ModDate']) {
    const val = extractPdfField(text, key)
    if (val) metadata[key] = val
  }

  // Signature dictionaries (/Type /Sig or /SubFilter /adbe.pkcs7... or /ETSI.CAdES...)
  const signatures: PdfSignatureEntry[] = []
  const sigRegex = /<<(?:(?!>>).)*?(?:\/Type\s*\/Sig\b|\/SubFilter\s*\/(?:adbe\.|ETSI\.))[\s\S]{0,1500}?>>/g
  let sigMatch: RegExpExecArray | null
  while ((sigMatch = sigRegex.exec(text)) !== null) {
    const block = sigMatch[0]
    const brMatch = block.match(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/)
    const byteRange = brMatch ? [Number(brMatch[1]), Number(brMatch[2]), Number(brMatch[3]), Number(brMatch[4])] : undefined
    const coversFullDocument = byteRange ? byteRange[0] === 0 && byteRange[2]! + byteRange[3]! === bytes.length : undefined

    signatures.push({
      index: signatures.length + 1,
      subFilter: extractPdfField(block, 'SubFilter'),
      name: extractPdfField(block, 'Name'),
      reason: extractPdfField(block, 'Reason'),
      location: extractPdfField(block, 'Location'),
      signingTime: extractPdfField(block, 'M'),
      byteRange,
      coversFullDocument,
    })
  }

  // Active threat indicators
  const securityWarnings: string[] = []
  if (/\/(?:JavaScript|JS)\b/.test(text)) {
    securityWarnings.push('Embedded JavaScript (/JS or /JavaScript) detected inside PDF.')
  }
  if (/\/OpenAction\b|\/AA\b/.test(text)) {
    securityWarnings.push('Automatic trigger action (/OpenAction or /AA) found — executes on document open.')
  }
  if (/\/Launch\b/.test(text)) {
    securityWarnings.push('External /Launch action found — can attempt to execute OS commands.')
  }
  if (/\/EmbeddedFile\b/.test(text)) {
    securityWarnings.push('Contains embedded file attachment (/EmbeddedFile).')
  }
  if (/\/Encrypt\b/.test(text)) {
    securityWarnings.push('PDF uses encryption dictionary (/Encrypt).')
  }

  return {
    isPdf: true,
    version,
    fileSizeBytes: bytes.length,
    pageCountEstimate,
    metadata,
    signatures,
    securityWarnings,
  }
}
