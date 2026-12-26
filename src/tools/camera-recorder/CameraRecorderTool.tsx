import { useEffect, useRef, useState } from 'react'

export default function CameraRecorderTool() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [active, setActive] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setActive(false)
  }

  useEffect(() => {
    return () => stopCamera()
  }, [])

  const startCamera = async () => {
    setError(null)
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera MediaDevices API is unavailable in this browser or context.')
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setActive(true)
      const devs = await navigator.mediaDevices.enumerateDevices()
      setDevices(devs.filter((d) => d.kind === 'videoinput' || d.kind === 'audioinput'))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Camera permission denied or device unavailable.')
    }
  }

  const takeSnapshot = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    // Canvas export strips EXIF/GPS metadata automatically
    setSnapshotUrl(canvas.toDataURL('image/png'))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📷</span>
          <span>Camera Snapshot &amp; Media Device Lab</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Test webcam streams locally and capture EXIF-free PNG snapshots via canvas re-encoding (no data leaves your device).
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        {!active ? (
          <button
            type="button"
            onClick={startCamera}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
          >
            Start Camera Preview
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={takeSnapshot}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Capture Clean PNG Snapshot
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-2.5 text-xs font-bold text-red-600 dark:text-red-400"
            >
              Stop Camera
            </button>
          </>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-black overflow-hidden aspect-video flex items-center justify-center">
          <video ref={videoRef} muted playsInline className="w-full h-full object-cover" />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 flex flex-col items-center justify-center space-y-3">
          {snapshotUrl ? (
            <>
              <img src={snapshotUrl} alt="Captured snapshot" className="max-h-64 rounded-xl border border-slate-200 dark:border-zinc-800" />
              <a
                href={snapshotUrl}
                download="clean-snapshot.png"
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
              >
                Download EXIF-Stripped PNG
              </a>
            </>
          ) : (
            <span className="text-xs text-slate-500">Captured snapshot will appear here</span>
          )}
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      {devices.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
          <div className="text-xs font-bold uppercase text-slate-500">Detected Media Devices</div>
          {devices.map((d, i) => (
            <div key={d.deviceId || i} className="text-xs font-mono text-slate-700 dark:text-zinc-300">
              [{d.kind}] {d.label || `Device #${i + 1}`}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
