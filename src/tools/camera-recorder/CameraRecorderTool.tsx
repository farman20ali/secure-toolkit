import { useEffect, useRef, useState } from 'react'

export default function CameraRecorderTool() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const [active, setActive] = useState(false)
  const [recording, setRecording] = useState(false)
  const [paused, setPaused] = useState(false)
  const [recordSeconds, setRecordSeconds] = useState(0)
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
    clearTimer()
    setRecording(false)
    setPaused(false)
  }

  const pauseOrResumeRecording = () => {
    const rec = recorderRef.current
    if (!rec || rec.state === 'inactive') return
    if (rec.state === 'recording' && typeof rec.pause === 'function') {
      rec.pause()
      clearTimer()
      setPaused(true)
    } else if (rec.state === 'paused' && typeof rec.resume === 'function') {
      rec.resume()
      setPaused(false)
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000)
    }
  }

  const stopCamera = () => {
    stopRecording()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setActive(false)
  }

  const resetAllMedia = () => {
    stopRecording()
    if (recordedVideoUrl) URL.revokeObjectURL(recordedVideoUrl)
    setRecordedVideoUrl(null)
    setSnapshotUrl(null)
    setRecordSeconds(0)
    setError(null)
  }

  useEffect(() => {
    return () => {
      stopCamera()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const startRecording = () => {
    if (!streamRef.current || typeof MediaRecorder === 'undefined') {
      setError('MediaRecorder API is unavailable in this browser.')
      return
    }
    setError(null)
    if (recordedVideoUrl) URL.revokeObjectURL(recordedVideoUrl)
    setRecordedVideoUrl(null)
    chunksRef.current = []

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : ''

    const recorder = mimeType
      ? new MediaRecorder(streamRef.current, { mimeType })
      : new MediaRecorder(streamRef.current)

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' })
      setRecordedVideoUrl(URL.createObjectURL(blob))
    }

    recorderRef.current = recorder
    recorder.start(250)
    setRecordSeconds(0)
    setRecording(true)
    setPaused(false)
    clearTimer()
    timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000)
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
    setSnapshotUrl(canvas.toDataURL('image/png'))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📷</span>
          <span>Camera Recorder &amp; Snapshot Lab</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Preview webcam streams locally, record/pause WebM video clips, and capture EXIF-stripped PNG snapshots without uploading anything.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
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
            {!recording ? (
              <button
                type="button"
                onClick={startRecording}
                className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-2.5 text-xs font-bold text-amber-700 dark:text-amber-300"
              >
                ⏺ Start Video Recording
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={pauseOrResumeRecording}
                  className="rounded-xl border border-sky-500/50 bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-700 dark:text-sky-300"
                >
                  {paused ? `▶ Resume (${recordSeconds}s)` : `⏸ Pause (${recordSeconds}s)`}
                </button>
                <button
                  type="button"
                  onClick={stopRecording}
                  className={`rounded-xl border border-red-500/50 bg-red-500/15 px-5 py-2.5 text-xs font-bold text-red-600 dark:text-red-300 ${
                    paused ? '' : 'animate-pulse'
                  }`}
                >
                  ⏹ Stop Recording ({recordSeconds}s)
                </button>
              </>
            )}
            <button
              type="button"
              onClick={stopCamera}
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-5 py-2.5 text-xs font-bold text-red-600 dark:text-red-400"
            >
              Stop Camera
            </button>
          </>
        )}

        {(snapshotUrl || recordedVideoUrl || error) && (
          <button
            type="button"
            onClick={resetAllMedia}
            className="rounded-xl border border-slate-300 dark:border-zinc-700 px-4 py-2.5 text-xs font-semibold hover:border-amber-500"
          >
            ↺ Reset Captures
          </button>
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
              <div className="flex flex-wrap gap-2">
                <a
                  href={snapshotUrl}
                  download="clean-snapshot.png"
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
                >
                  Download EXIF-Stripped PNG
                </a>
                <button
                  type="button"
                  onClick={() => setSnapshotUrl(null)}
                  className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold"
                >
                  ↺ Clear Snapshot
                </button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-500">Captured snapshot will appear here</span>
          )}
        </div>
      </div>

      {recordedVideoUrl && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-slate-500">Recorded Video Clip (WebM)</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(recordedVideoUrl)
                  setRecordedVideoUrl(null)
                  setRecordSeconds(0)
                }}
                className="rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold"
              >
                ↺ Reset Recording
              </button>
              <a
                href={recordedVideoUrl}
                download="camera-recording.webm"
                className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white"
              >
                Download WebM Video
              </a>
            </div>
          </div>
          <video src={recordedVideoUrl} controls className="w-full max-h-80 rounded-xl border border-slate-200 dark:border-zinc-800 bg-black" />
        </div>
      )}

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
