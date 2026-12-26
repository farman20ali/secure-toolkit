import { useMemo, useState } from 'react'
import { CopyButton } from '../../components/CopyButton'
import { convertDockerRunToCompose } from './docker-compose.logic'

export default function DockerComposeTool() {
  const [command, setCommand] = useState(
    'docker run -d --name secure-api --restart unless-stopped -p 127.0.0.1:8080:8080 -v ./data:/app/data -e NODE_ENV=production nginx:1.27-alpine',
  )

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: convertDockerRunToCompose(command) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [command])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🐳</span>
          <span>Docker Run → Compose Converter &amp; Security Audit</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert <code>docker run</code> CLI invocations to <code>compose.yml</code> and detect privileged container or socket exposure risks.
        </p>
      </header>

      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase text-slate-500">docker run Command</label>
        <textarea
          rows={4}
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
        />
      </div>

      {result.ok ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">compose.yml</span>
              <CopyButton text={result.data.yaml} label="Copy YAML" />
            </div>
            <pre className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
              {result.data.yaml}
            </pre>
          </div>

          {result.data.findings.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">Container Security Audit</div>
              {result.data.findings.map((f, i) => (
                <div
                  key={i}
                  className={`rounded-xl border px-4 py-3 text-xs font-semibold ${
                    f.level === 'danger'
                      ? 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
                      : f.level === 'warning'
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                        : 'border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300'
                  }`}
                >
                  {f.level === 'info' ? 'ℹ️' : '⚠️'} {f.message}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
          {result.error}
        </div>
      )}
    </div>
  )
}
