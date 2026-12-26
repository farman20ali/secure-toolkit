import { useState } from 'react'
import { CopyButton } from '../../components/CopyButton'

export default function Base64FileTool() {
  const [fileName, setFileName] = useState('')
  const [mimeType, setMimeType] = useState('')
  const [dataUri, setDataUri] = useState('')
  const [rawBase64, setRawBase64] = useState('')
  const [decodeInput, setDecodeInput] = useState('')
  const [downloadName, setDownloadName] = useState('decoded-file.bin')
  const [decodeError, setDecodeError] = useState<string | null>(null)

  const handleFile = (file: File | null) => {
    if (!file) return
    setFileName(file.name)
    setMimeType(file.type || 'application/octet-stream')
    const reader = new FileReader()
    reader.onload = () => {
      const res = String(reader.result || '')
      setDataUri(res)
      const comma = res.indexOf(',')
      setRawBase64(comma !== -1 ? res.slice(comma + 1) : res)
    }
    reader.readAsDataURL(file)
  }

  const handleDownloadDecoded = () => {
    setDecodeError(null)
    const trimmed = decodeInput.trim()
    if (!trimmed) return
    try {
      let detectedMime = 'application/octet-stream'
      let base64Part = trimmed
      const dataMatch = trimmed.match(/^data:([^;]+);base64,([\s\S]+)$/i)
      if (dataMatch) {
        detectedMime = dataMatch[1] || detectedMime
        base64Part = dataMatch[2] || ''
      }
      const normalized = base64Part.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
      const binary = atob(normalized)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: detectedMime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = downloadName || 'decoded-file.bin'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
    } catch {
      setDecodeError('Invalid Base64 payload. Check padding or remove unexpected characters.')
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📎</span>
          <span>Base64 File &amp; Data URI Converter</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert files into Base64 strings or Data URIs locally, or reconstruct downloadable files from Base64 payloads.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <h2 className="text-xs font-bold uppercase text-slate-500">File → Base64 / Data URI</h2>
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 p-6 cursor-pointer hover:border-emerald-500">
            <span className="text-xs font-semibold">
              {fileName ? `${fileName} (${mimeType})` : 'Choose any file to encode'}
            </span>
            <input type="file" className="hidden" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
          </label>

          {rawBase64 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Raw Base64</span>
                <CopyButton text={rawBase64} />
              </div>
              <textarea
                readOnly
                rows={4}
                value={rawBase64}
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Data URI</span>
                <CopyButton text={dataUri} />
              </div>
              <textarea
                readOnly
                rows={3}
                value={dataUri}
                className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <h2 className="text-xs font-bold uppercase text-slate-500">Base64 / Data URI → Download File</h2>
          <textarea
            rows={6}
            value={decodeInput}
            onChange={(e) => {
              setDecodeInput(e.target.value)
              setDecodeError(null)
            }}
            placeholder="Paste raw Base64 or data:...;base64,... URI"
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
          />
          {decodeError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
              {decodeError}
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={downloadName}
              onChange={(e) => setDownloadName(e.target.value)}
              placeholder="Output filename"
              className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
            />
            <button
              type="button"
              onClick={handleDownloadDecoded}
              disabled={!decodeInput.trim()}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              Download File
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
