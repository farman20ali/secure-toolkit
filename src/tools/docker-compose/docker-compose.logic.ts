import { dump as yamlDump, load as yamlLoad } from 'js-yaml'

export interface DockerAuditFinding {
  level: 'danger' | 'warning' | 'info'
  message: string
}

export interface DockerComposeResult {
  yaml: string
  serviceName: string
  image: string
  findings: DockerAuditFinding[]
}

function tokenizeShellArgs(cmd: string): string[] {
  // Strip bash line continuations (\ + newline) and normalize whitespace
  const normalized = cmd.replace(/\\\r?\n/g, ' ').trim()
  const tokens: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < normalized.length) {
        current += normalized[i + 1]
        i++
      } else if (ch === quote) {
        quote = null
      } else {
        current += ch
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch
    } else if (/\s/.test(ch)) {
      if (current) {
        tokens.push(current)
        current = ''
      }
    } else {
      current += ch
    }
  }
  if (current) tokens.push(current)
  return tokens
}

const VALUE_FLAGS = new Set([
  '--name', '-p', '--publish', '-v', '--volume', '--mount', '-e', '--env', '--env-file',
  '--restart', '--network', '--net', '-u', '--user', '--cap-add', '--cap-drop',
  '--cpus', '-m', '--memory', '-w', '--workdir', '-h', '--hostname', '--add-host',
  '--entrypoint', '-l', '--label', '--security-opt', '--platform', '--pull',
  '--log-driver', '--ulimit', '--pid', '--ipc', '--shm-size',
])

export function convertDockerRunToCompose(rawCmd: string): DockerComposeResult {
  const tokens = tokenizeShellArgs(rawCmd)
  if (tokens.length === 0) throw new Error('Empty docker run command')

  let idx = 0
  if (tokens[idx] === 'docker') idx++
  if (tokens[idx] === 'container') idx++
  if (tokens[idx] === 'run') idx++

  let name = ''
  let image = ''
  let restart = ''
  let network = ''
  let user = ''
  let workdir = ''
  let hostname = ''
  let entrypoint = ''
  let cpus = ''
  let memory = ''
  let platform = ''
  let privileged = false
  let readOnly = false
  let initProc = false
  let stdinOpen = false
  let tty = false
  const ports: string[] = []
  const volumes: string[] = []
  const env: string[] = []
  const envFiles: string[] = []
  const capAdd: string[] = []
  const capDrop: string[] = []
  const extraHosts: string[] = []
  const securityOpt: string[] = []
  const labels: string[] = []
  const commandParts: string[] = []

  while (idx < tokens.length) {
    const tok = tokens[idx]!
    if (image) {
      commandParts.push(tok)
      idx++
      continue
    }

    const eqIdx = tok.indexOf('=')
    const baseFlag = eqIdx !== -1 ? tok.slice(0, eqIdx) : tok
    const readVal = (): string => {
      if (eqIdx !== -1) return tok.slice(eqIdx + 1)
      idx++
      return tokens[idx] ?? ''
    }

    // Combined short boolean flags like -dit, -it, -id
    if (/^-[dtiP]{2,}$/.test(tok)) {
      if (tok.includes('i')) stdinOpen = true
      if (tok.includes('t')) tty = true
      idx++
      continue
    }

    if (baseFlag === '-d' || baseFlag === '--detach' || baseFlag === '--rm' || baseFlag === '-P' || baseFlag === '--publish-all') {
      idx++
      continue
    }
    if (baseFlag === '-i' || baseFlag === '--interactive') {
      stdinOpen = true
      idx++
      continue
    }
    if (baseFlag === '-t' || baseFlag === '--tty') {
      tty = true
      idx++
      continue
    }
    if (baseFlag === '--privileged') {
      privileged = true
      idx++
      continue
    }
    if (baseFlag === '--read-only') {
      readOnly = true
      idx++
      continue
    }
    if (baseFlag === '--init') {
      initProc = true
      idx++
      continue
    }

    switch (baseFlag) {
      case '--name':
        name = readVal()
        break
      case '-p':
      case '--publish':
        ports.push(readVal())
        break
      case '-v':
      case '--volume':
        volumes.push(readVal())
        break
      case '--mount': {
        const m = readVal()
        const src = m.match(/(?:source|src)=([^,]+)/)?.[1]
        const dst = m.match(/(?:target|dst|destination)=([^,]+)/)?.[1]
        const ro = /(?:readonly|ro)/.test(m)
        if (src && dst) volumes.push(`${src}:${dst}${ro ? ':ro' : ''}`)
        else volumes.push(m)
        break
      }
      case '-e':
      case '--env':
        env.push(readVal())
        break
      case '--env-file':
        envFiles.push(readVal())
        break
      case '--restart':
        restart = readVal()
        break
      case '--network':
      case '--net':
        network = readVal()
        break
      case '-u':
      case '--user':
        user = readVal()
        break
      case '-w':
      case '--workdir':
        workdir = readVal()
        break
      case '-h':
      case '--hostname':
        hostname = readVal()
        break
      case '--entrypoint':
        entrypoint = readVal()
        break
      case '--cpus':
        cpus = readVal()
        break
      case '-m':
      case '--memory':
        memory = readVal()
        break
      case '--platform':
        platform = readVal()
        break
      case '--cap-add':
        capAdd.push(readVal())
        break
      case '--cap-drop':
        capDrop.push(readVal())
        break
      case '--add-host':
        extraHosts.push(readVal())
        break
      case '--security-opt':
        securityOpt.push(readVal())
        break
      case '-l':
      case '--label':
        labels.push(readVal())
        break
      default:
        if (tok.startsWith('-')) {
          if (eqIdx === -1 && VALUE_FLAGS.has(baseFlag) && tokens[idx + 1]) {
            idx++
          }
        } else {
          image = tok
        }
    }
    idx++
  }

  if (!image) throw new Error('Could not find container image name in docker run command')

  const serviceName = (name || image.split('/').pop()?.split(':')[0] || 'app').replace(/[^a-zA-Z0-9_-]/g, '-')

  const serviceObj: Record<string, unknown> = { image }
  if (name) serviceObj.container_name = name
  if (platform) serviceObj.platform = platform
  if (restart) serviceObj.restart = restart
  if (user) serviceObj.user = user
  if (workdir) serviceObj.working_dir = workdir
  if (hostname) serviceObj.hostname = hostname
  if (entrypoint) serviceObj.entrypoint = entrypoint
  if (privileged) serviceObj.privileged = true
  if (readOnly) serviceObj.read_only = true
  if (initProc) serviceObj.init = true
  if (stdinOpen) serviceObj.stdin_open = true
  if (tty) serviceObj.tty = true
  if (network) serviceObj.network_mode = network
  if (ports.length > 0) serviceObj.ports = ports
  if (volumes.length > 0) serviceObj.volumes = volumes
  if (envFiles.length > 0) serviceObj.env_file = envFiles
  if (env.length > 0) serviceObj.environment = env
  if (capAdd.length > 0) serviceObj.cap_add = capAdd
  if (capDrop.length > 0) serviceObj.cap_drop = capDrop
  if (extraHosts.length > 0) serviceObj.extra_hosts = extraHosts
  if (securityOpt.length > 0) serviceObj.security_opt = securityOpt
  if (labels.length > 0) serviceObj.labels = labels
  if (cpus || memory) {
    const limits: Record<string, string> = {}
    if (cpus) limits.cpus = cpus
    if (memory) limits.memory = memory
    serviceObj.deploy = { resources: { limits } }
  }
  if (commandParts.length > 0) {
    serviceObj.command = commandParts.join(' ')
  }

  const yaml = yamlDump({ services: { [serviceName]: serviceObj } }, { noRefs: true, lineWidth: 120 }).trim()

  // Security Audit
  const findings: DockerAuditFinding[] = []
  if (privileged) {
    findings.push({ level: 'danger', message: 'Container runs with --privileged, granting full host kernel/device access.' })
  }
  if (volumes.some((v) => v.includes('/var/run/docker.sock'))) {
    findings.push({ level: 'danger', message: 'Mounting /var/run/docker.sock grants root-equivalent control over the Docker host.' })
  }
  if (ports.some((p) => !p.startsWith('127.0.0.1:'))) {
    findings.push({ level: 'warning', message: 'Published ports bind to 0.0.0.0 by default. Prefix with 127.0.0.1: for local-only services.' })
  }
  if (env.some((e) => /(password|secret|token|key)=/i.test(e))) {
    findings.push({ level: 'warning', message: 'Plaintext secret detected in -e environment flag. Prefer Docker secrets or .env files.' })
  }
  if (!image.includes(':') || image.endsWith(':latest')) {
    findings.push({ level: 'info', message: 'Image uses unpinned or :latest tag. Pin a specific version or SHA256 digest for reproducibility.' })
  }

  return { yaml, serviceName, image, findings }
}

export interface SwarmConversionOptions {
  stackName: string
  replicas: number
  parallelism: number
  updateDelay: string
  failureAction: 'rollback' | 'pause' | 'continue'
  restartCondition: 'on-failure' | 'any' | 'none'
  placementConstraint: string
}

export function convertComposeToSwarm(
  composeYaml: string,
  opts: SwarmConversionOptions,
): { swarmYaml: string; deployCommand: string; notes: string[] } {
  const parsed = yamlLoad(composeYaml)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Expected a valid YAML object with a top-level "services" map')
  }

  const root = parsed as Record<string, unknown>
  const services = (root.services ?? root) as Record<string, Record<string, unknown>>
  if (!services || typeof services !== 'object' || Array.isArray(services)) {
    throw new Error('Could not find "services:" section in Compose YAML')
  }

  const notes: string[] = []
  const nextServices: Record<string, Record<string, unknown>> = {}

  for (const [svcName, svcRaw] of Object.entries(services)) {
    if (!svcRaw || typeof svcRaw !== 'object') continue
    const svc = { ...svcRaw }

    // Swarm ignores container_name, build, and top-level restart: (moved to deploy.restart_policy)
    if ('container_name' in svc) {
      delete svc.container_name
      notes.push(`Removed "container_name" from "${svcName}" (unsupported in Docker Swarm stacks).`)
    }
    if ('build' in svc) {
      delete svc.build
      notes.push(`Removed "build" from "${svcName}" — Swarm requires pre-built registry images.`)
    }
    if ('restart' in svc) {
      delete svc.restart
    }

    const existingDeploy = (svc.deploy && typeof svc.deploy === 'object' ? svc.deploy : {}) as Record<string, unknown>
    const deploy: Record<string, unknown> = {
      ...existingDeploy,
      mode: 'replicated',
      replicas: Math.max(1, opts.replicas),
      update_config: {
        parallelism: Math.max(1, opts.parallelism),
        delay: opts.updateDelay || '10s',
        failure_action: opts.failureAction,
        order: 'start-first',
      },
      rollback_config: {
        parallelism: 1,
        delay: '5s',
      },
      restart_policy: {
        condition: opts.restartCondition,
        delay: '5s',
        max_attempts: 3,
      },
    }

    if (opts.placementConstraint.trim()) {
      deploy.placement = { constraints: [opts.placementConstraint.trim()] }
    }

    svc.deploy = deploy
    if (!svc.networks && !svc.network_mode) {
      svc.networks = ['swarm_overlay']
    }
    nextServices[svcName] = svc
  }

  const swarmDoc: Record<string, unknown> = {
    services: nextServices,
    networks: {
      swarm_overlay: {
        driver: 'overlay',
        attachable: true,
      },
    },
  }
  if (root.volumes) swarmDoc.volumes = root.volumes
  if (root.secrets) swarmDoc.secrets = root.secrets

  const swarmYaml = yamlDump(swarmDoc, { noRefs: true, lineWidth: 120 }).trim()
  const safeStack = opts.stackName.trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'my-stack'
  const deployCommand = `docker stack deploy -c compose.swarm.yml --with-registry-auth ${safeStack}`

  return { swarmYaml, deployCommand, notes }
}
