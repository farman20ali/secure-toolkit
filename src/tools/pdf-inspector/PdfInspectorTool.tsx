import { useState } from 'react'
import { inspectPdfBytes, type PdfInspectionReport } from './pdf-inspector.logic'

export default function PdfInspectorTool() {
  const [report, setReport] = useState<PdfInspectionReport | null>(null)
  const [fileName, setFileName] = useState<string>('')

  const handleFile = async (file: File | null) => {
    if (!file) return
    setFileName(file.name)
    const buf = new Uint8Array(await file.arrayBuffer())
    setReport(inspectPdfBytes(buf))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📄</span>
          <span>PDF Signature &amp; Threat Inspector</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Inspect PDF PKCS#7/CAdES digital signature dictionaries (/ByteRange, /SubFilter) and detect embedded JavaScript or /OpenAction threats locally.
        </p>
      </header>

      <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900/40 p-8 cursor-pointer hover:border-emerald-500 transition">
        <span className="text-3xl mb-2">📂</span>
        <span className="text-sm font-bold text-slate-800 dark:text-zinc-200">
          {fileName ? `Loaded: ${fileName}` : 'Click to choose a .pdf file for local inspection'}
        </span>
        <span className="text-xs text-slate-500 mt-1">100% browser-local — file bytes never leave your device</span>
        <input
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
      </label>

      {report && (
        <div className="space-y-5">
          {!report.isPdf ? (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-400">
              {report.securityWarnings[0]}
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  { label: 'PDF Version', value: `PDF ${report.version}` },
                  { label: 'File Size', value: `${(report.fileSizeBytes / 1024).toFixed(1)} KB` },
                  { label: 'Pages (est.)', value: String(report.pageCountEstimate) },
                  { label: 'Signatures Found', value: String(report.signatures.length) },
                ].map((c) => (
                  <div key={c.label} className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
                    <div className="text-[11px] text-slate-500">{c.label}</div>
                    <div className="mt-1 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{c.value}</div>
                  </div>
                ))}
              </div>

              {report.securityWarnings.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-amber-600 dark:text-amber-400">Security Warnings</div>
                  {report.securityWarnings.map((w, i) => (
                    <div key={i} className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300">
                      ⚠️ {w}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  ✅ No embedded JavaScript, OpenAction, Launch, or EmbeddedFile dictionaries detected.
                </div>
              )}

              {report.signatures.length > 0 && (
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase text-slate-500">Digital Signature Dictionaries</div>
                  {report.signatures.map((sig) => (
                    <div key={sig.index} className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 font-mono text-xs space-y-1">
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">Signature #{sig.index}</div>
                      {sig.name && <div>Signer Name: {sig.name}</div>}
                      {sig.subFilter && <div>SubFilter: {sig.subFilter}</div>}
                      {sig.reason && <div>Reason: {sig.reason}</div>}
                      {sig.signingTime && <div>Timestamp: {sig.signingTime}</div>}
                      {sig.byteRange && (
                        <div>
                          ByteRange: [{sig.byteRange.join(', ')}] — Full file coverage: {sig.coversFullDocument ? 'Yes' : 'Partial / Incremental'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
