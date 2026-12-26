import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import dockerCommandsData from '../../data/docker-commands.json'
import { convertComposeToSwarm, convertDockerRunToCompose } from './docker-compose.logic'

interface DockerCommandEntry {
  category: string
  title: string
  command: string
  example: string
  useCase: string
  note: string
}

const DOCKER_COMMANDS: DockerCommandEntry[] = dockerCommandsData as DockerCommandEntry[]
const DOCKER_CATEGORIES = ['All', ...Array.from(new Set(DOCKER_COMMANDS.map((d) => d.category)))]
const DOCKER_TABS = ['run-to-compose', 'compose-to-swarm', 'cli-reference'] as const

const DOCKER_RUN_PRESETS = [
  {
    label: 'Nginx Hardened',
    cmd: 'docker run -d --name secure-api --restart unless-stopped --read-only -p 127.0.0.1:8080:8080 -v ./data:/app/data:ro -e NODE_ENV=production nginx:1.27-alpine',
  },
  {
    label: 'PostgreSQL 17',
    cmd: 'docker run -d --name pg17 --cpus=1.5 --memory=1g -p 127.0.0.1:5432:5432 -e POSTGRES_USER=app -e POSTGRES_DB=secure_db -v pgdata:/var/lib/postgresql/data postgres:17-alpine',
  },
  {
    label: 'Multi-line + Mount',
    cmd: 'docker run -dit \\\n  --name worker-01 \\\n  --network backend \\\n  --mount type=bind,source=./cfg,target=/etc/cfg,readonly \\\n  --cap-drop=ALL \\\n  node:22-alpine node server.js',
  },
]

export default function DockerComposeTool() {
  const [tab, setTab] = useTabParam(DOCKER_TABS, 'run-to-compose')

  // Tab 1: docker run -> compose.yml
  const [command, setCommand] = useState(DOCKER_RUN_PRESETS[0]!.cmd)

  // Tab 2: compose.yml -> docker swarm stack
  const [composeInput, setComposeInput] = useState(
    `services:\n  api:\n    image: ghcr.io/org/api:1.4.2\n    container_name: api_local\n    ports:\n      - "8080:8080"\n    environment:\n      - NODE_ENV=production\n    restart: unless-stopped`,
  )
  const [stackName, setStackName] = useState('prod-stack')
  const [replicas, setReplicas] = useState(3)
  const [parallelism, setParallelism] = useState(1)
  const [failureAction, setFailureAction] = useState<'rollback' | 'pause' | 'continue'>('rollback')
  const [placementConstraint, setPlacementConstraint] = useState('node.role == worker')

  // Tab 3: Docker CLI & Learnings
  const [cliQuery, setCliQuery] = useState('')
  const [cliCat, setCliCat] = useState('All')

  const result = useMemo(() => {
    try {
      return { ok: true as const, data: convertDockerRunToCompose(command) }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [command])

  const swarmRes = useMemo(() => {
    try {
      return {
        ok: true as const,
        data: convertComposeToSwarm(composeInput, {
          stackName,
          replicas,
          parallelism,
          updateDelay: '10s',
          failureAction,
          restartCondition: 'on-failure',
          placementConstraint,
        }),
      }
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) }
    }
  }, [composeInput, stackName, replicas, parallelism, failureAction, placementConstraint])

  const filteredCli = useMemo(() => {
    const q = cliQuery.trim().toLowerCase()
    return DOCKER_COMMANDS.filter((d) => {
      if (cliCat !== 'All' && d.category !== cliCat) return false
      if (!q) return true
      return (
        d.title.toLowerCase().includes(q) ||
        d.command.toLowerCase().includes(q) ||
        d.example.toLowerCase().includes(q) ||
        d.useCase.toLowerCase().includes(q) ||
        d.note.toLowerCase().includes(q)
      )
    })
  }, [cliQuery, cliCat])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🐳</span>
          <span>Docker Run, Compose, Swarm &amp; CLI Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Convert <code>docker run</code> to <code>compose.yml</code> with security auditing, upgrade Compose stacks to Docker Swarm <code>deploy:</code> specs, and browse <code>docker ps</code>/<code>logs</code>/<code>swarm</code> references.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'run-to-compose', label: 'docker run → compose.yml' },
          { id: 'compose-to-swarm', label: 'Compose → Docker Swarm' },
          { id: 'cli-reference', label: 'Docker CLI, Logs & Learnings' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'run-to-compose' | 'compose-to-swarm' | 'cli-reference')}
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

      {tab === 'run-to-compose' && (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase text-slate-500">docker run Command</label>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {DOCKER_RUN_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setCommand(p.cmd)}
                    className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 hover:border-emerald-500 font-semibold"
                  >
                    Demo: {p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCommand(DOCKER_RUN_PRESETS[0]!.cmd)}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2 py-0.5 hover:border-emerald-500 font-semibold text-slate-600 dark:text-zinc-300"
                >
                  ↺ Reset
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
            />
          </div>

          {result.ok ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-slate-500">compose.yml</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setComposeInput(result.data.yaml)
                        setTab('compose-to-swarm')
                      }}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                    >
                      Convert to Swarm →
                    </button>
                    <CopyButton text={result.data.yaml} label="Copy YAML" />
                  </div>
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
      )}

      {tab === 'compose-to-swarm' && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Stack Name</label>
              <input
                type="text"
                value={stackName}
                onChange={(e) => setStackName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Replicas</label>
              <input
                type="number"
                min={1}
                max={100}
                value={replicas}
                onChange={(e) => setReplicas(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Update Failure Action</label>
              <select
                value={failureAction}
                onChange={(e) => setFailureAction(e.target.value as 'rollback' | 'pause' | 'continue')}
                className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5"
              >
                <option value="rollback">rollback</option>
                <option value="pause">pause</option>
                <option value="continue">continue</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Update Parallelism &amp; Constraint</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={parallelism}
                  onChange={(e) => setParallelism(Math.max(1, Number(e.target.value) || 1))}
                  className="w-16 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1.5 font-mono"
                />
                <input
                  type="text"
                  value={placementConstraint}
                  onChange={(e) => setPlacementConstraint(e.target.value)}
                  placeholder="node.role == worker"
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase text-slate-500">Input docker-compose.yml</label>
                <button
                  type="button"
                  onClick={() => {
                    setComposeInput(
                      `services:\n  api:\n    image: ghcr.io/org/api:1.4.2\n    container_name: api_local\n    ports:\n      - "8080:8080"\n    environment:\n      - NODE_ENV=production\n    restart: unless-stopped`,
                    )
                    setStackName('prod-stack')
                    setReplicas(3)
                    setParallelism(1)
                    setFailureAction('rollback')
                    setPlacementConstraint('node.role == worker')
                  }}
                  className="rounded border border-slate-300 dark:border-zinc-700 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
                >
                  ↺ Reset Swarm Spec
                </button>
              </div>
              <textarea
                rows={12}
                value={composeInput}
                onChange={(e) => setComposeInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>

            <div className="space-y-3">
              {swarmRes.ok ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">Swarm Stack YAML (deploy:)</span>
                    <CopyButton text={swarmRes.data.swarmYaml} label="Copy Swarm YAML" />
                  </div>
                  <pre className="h-64 overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                    {swarmRes.data.swarmYaml}
                  </pre>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2 font-mono text-xs">
                    <span className="truncate">{swarmRes.data.deployCommand}</span>
                    <CopyButton text={swarmRes.data.deployCommand} label="Copy Deploy" />
                  </div>
                  {swarmRes.data.notes.map((n, idx) => (
                    <div key={idx} className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-800 dark:text-sky-300">
                      ℹ️ {n}
                    </div>
                  ))}
                </>
              ) : (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                  {swarmRes.error}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'cli-reference' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={cliQuery}
                onChange={(e) => setCliQuery(e.target.value)}
                placeholder="Search Docker CLI, ps filters, log tailing, compose, swarm secrets..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 text-sm"
              />
              {(cliQuery || cliCat !== 'All') && (
                <button
                  type="button"
                  onClick={() => {
                    setCliQuery('')
                    setCliCat('All')
                  }}
                  className="rounded-xl border border-slate-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
                >
                  ↺ Reset
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {DOCKER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCliCat(cat)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    cliCat === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredCli.map((item) => (
              <div
                key={`${item.category}-${item.title}`}
                className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">{item.title}</span>
                  <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                    {item.category}
                  </span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Command</div>
                      <code className="font-mono text-xs text-emerald-600 dark:text-emerald-400 break-all">{item.command}</code>
                    </div>
                    <CopyButton text={item.command} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Example Demo</div>
                      <code className="font-mono text-xs text-sky-700 dark:text-sky-300 break-all">{item.example}</code>
                    </div>
                    <CopyButton text={item.example} label="Copy Ex" />
                  </div>
                </div>
                <div className="space-y-1.5 text-xs">
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-1.5 text-slate-700 dark:text-zinc-300">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">When to use: </span>
                    {item.useCase}
                  </div>
                  <p className="text-slate-600 dark:text-zinc-400 px-1">
                    <span className="font-semibold text-slate-700 dark:text-zinc-300">Details: </span>
                    {item.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
