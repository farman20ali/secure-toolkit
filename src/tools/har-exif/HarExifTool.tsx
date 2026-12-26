import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { analyzeHarJson, parseJpegExifTags, type ExifTagEntry } from './har-exif.logic'

const HAR_EXIF_TABS = ['har', 'exif'] as const

const SAMPLE_HAR = JSON.stringify(
  {
    log: {
      entries: [
        {
          time: 142,
          request: {
            method: 'GET',
            url: 'https://api.example.com/v1/profile?api_key=demo123',
            headers: [{ name: 'Authorization', value: 'Bearer sample_token' }],
          },
          response: { status: 200, bodySize: 2048 },
        },
        {
          time: 38,
          request: { method: 'GET', url: 'https://cdn.example.com/app.js', headers: [] },
          response: { status: 200, bodySize: 48200 },
        },
      ],
    },
  },
  null,
  2,
)

export default function HarExifTool() {
  const [tab, setTab] = useTabParam(HAR_EXIF_TABS, 'har')

  // Tab 1: HAR Analyzer
  const [harText, setHarText] = useState(SAMPLE_HAR)

  // Tab 2: EXIF Inspector & Privacy Stripper
  const [imgName, setImgName] = useState('')
  const [imgPreviewUrl, setImgPreviewUrl] = useState<string | null>(null)
  const [cleanedUrl, setCleanedUrl] = useState<string | null>(null)
  const [exifTags, setExifTags] = useState<ExifTagEntry[]>([])
  const [imgDimensions, setImgDimensions] = useState<{ w: number; h: number } | null>(null)

  const harSummary = useMemo(() => {
    try {
      return { ok: true as const, data: analyzeHarJson(harText) }
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) }
    }
  }, [harText])

  const handleHarFile = async (file: File | undefined) => {
    if (!file) return
    setHarText(await file.text())
  }

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return
    setImgName(file.name)
    const buf = await file.arrayBuffer()
    setExifTags(parseJpegExifTags(buf))

    const objectUrl = URL.createObjectURL(file)
    setImgPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return objectUrl
    })

    const img = new Image()
    img.onload = () => {
      setImgDimensions({ w: img.naturalWidth, h: img.naturalHeight })
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(img, 0, 0)
        // Re-encoding through HTMLCanvas strips all EXIF, XMP, IPTC, and GPS segments
        setCleanedUrl(canvas.toDataURL('image/png'))
      }
    }
    img.src = objectUrl
  }

  const resetExif = () => {
    if (imgPreviewUrl) URL.revokeObjectURL(imgPreviewUrl)
    setImgName('')
    setImgPreviewUrl(null)
    setCleanedUrl(null)
    setExifTags([])
    setImgDimensions(null)
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🔎</span>
          <span>HAR Capture Auditor &amp; Image EXIF Privacy Stripper</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Inspect DevTools <code>.har</code> HTTP logs offline for slow endpoints and leaked Authorization/Cookie secrets, or inspect &amp; strip camera/GPS EXIF metadata from images locally.
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        <div className="flex gap-2">
          {[
            { id: 'har', label: 'HAR HTTP Capture & Secret Audit' },
            { id: 'exif', label: 'Image EXIF Inspector & Stripper' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof HAR_EXIF_TABS)[number])}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => (tab === 'har' ? setHarText(SAMPLE_HAR) : resetExif())}
          className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'har' ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase text-slate-500">Drop .har JSON or Paste Below</label>
              <input
                type="file"
                accept=".har,.json,application/json"
                onChange={(e) => void handleHarFile(e.target.files?.[0])}
                className="text-xs"
              />
            </div>
            <textarea
              rows={6}
              value={harText}
              onChange={(e) => setHarText(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs"
            />
          </div>

          {harSummary.ok ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Total Requests', value: String(harSummary.data.totalRequests) },
                  { label: 'Hosts Contacted', value: String(harSummary.data.hosts.length) },
                  { label: 'Total Body Bytes', value: harSummary.data.totalTransferBytes.toLocaleString() },
                  { label: 'Security Flags', value: String(harSummary.data.findings.length) },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
                    <div className="text-[10px] font-bold uppercase text-slate-500">{m.label}</div>
                    <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">{m.value}</div>
                  </div>
                ))}
              </div>

              {harSummary.data.findings.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase text-slate-500">Credential &amp; Transport Warnings</div>
                  {harSummary.data.findings.map((f, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border px-4 py-2.5 text-xs ${
                        f.severity === 'danger'
                          ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      <strong>[{f.method}]</strong> {f.issue} — <code className="break-all">{f.url}</code>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Slowest Requests</div>
                {harSummary.data.slowestRequests.map((r, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs"
                  >
                    <span className="truncate max-w-xl">{r.method} {r.url}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                      HTTP {r.status} • {r.timeMs} ms
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600">
              {harSummary.error}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="text-xs font-bold uppercase text-slate-500">Upload Image (JPEG / PNG / WebP)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleImageUpload(e.target.files?.[0])}
              className="text-xs"
            />
          </div>

          {imgPreviewUrl ? (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <img src={imgPreviewUrl} alt="Uploaded preview" className="max-h-64 rounded-xl border border-slate-200 dark:border-zinc-800" />
                {imgDimensions && (
                  <div className="text-xs font-mono text-slate-500">
                    {imgName} • {imgDimensions.w} × {imgDimensions.h} px
                  </div>
                )}
                {cleanedUrl && (
                  <a
                    href={cleanedUrl}
                    download={`clean_${imgName.replace(/\.[^.]+$/, '') || 'image'}.png`}
                    className="inline-block rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    Download Metadata-Free Clean PNG
                  </a>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">
                  Detected EXIF / Camera / GPS Metadata ({exifTags.length})
                </div>
                {exifTags.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                    ✅ No JPEG APP1 EXIF camera or GPS tags found in this image.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {exifTags.map((t, i) => (
                      <div
                        key={i}
                        className={`rounded-xl border px-3.5 py-2 text-xs flex justify-between gap-2 ${
                          t.privacyRisk
                            ? 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                            : 'border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950'
                        }`}
                      >
                        <span className="font-bold">{t.tag}</span>
                        <span className="font-mono break-all">{t.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 p-8 text-center text-xs text-slate-500">
              Select an image above to inspect hidden EXIF / camera / GPS tags and download a clean metadata-free PNG.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
