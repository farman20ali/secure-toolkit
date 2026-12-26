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
  const normalized = cmd.replace(/\\\r?\n/g, ' ').trim()
  const tokens: string[] = []
  let current = ''
  let quote: '"' | "'" | null = null

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i]!
    if (quote) {
      if (ch === quote) quote = null
      else current += ch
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

export function convertDockerRunToCompose(rawCmd: string): DockerComposeResult {
  const tokens = tokenizeShellArgs(rawCmd)
  if (tokens.length === 0) throw new Error('Empty docker run command')

  let idx = 0
  if (tokens[idx] === 'docker') idx++
  if (tokens[idx] === 'run') idx++

  let name = ''
  let image = ''
  let restart = ''
  let network = ''
  let user = ''
  let privileged = false
  const ports: string[] = []
  const volumes: string[] = []
  const env: string[] = []
  const capAdd: string[] = []
  const commandParts: string[] = []

  while (idx < tokens.length) {
    const tok = tokens[idx]!
    if (image) {
      commandParts.push(tok)
      idx++
      continue
    }

    const readVal = (flag: string): string => {
      if (flag.includes('=')) return flag.slice(flag.indexOf('=') + 1)
      idx++
      return tokens[idx] ?? ''
    }

    if (tok === '-d' || tok === '--detach' || tok === '--rm' || tok === '-i' || tok === '-t' || tok === '-it') {
      idx++
      continue
    }
    if (tok === '--privileged') {
      privileged = true
      idx++
      continue
    }
    if (tok === '--name' || tok.startsWith('--name=')) {
      name = readVal(tok)
    } else if (tok === '-p' || tok === '--publish' || tok.startsWith('--publish=')) {
      ports.push(readVal(tok))
    } else if (tok === '-v' || tok === '--volume' || tok.startsWith('--volume=')) {
      volumes.push(readVal(tok))
    } else if (tok === '-e' || tok === '--env' || tok.startsWith('--env=')) {
      env.push(readVal(tok))
    } else if (tok === '--restart' || tok.startsWith('--restart=')) {
      restart = readVal(tok)
    } else if (tok === '--network' || tok === '--net' || tok.startsWith('--network=')) {
      network = readVal(tok)
    } else if (tok === '-u' || tok === '--user' || tok.startsWith('--user=')) {
      user = readVal(tok)
    } else if (tok === '--cap-add' || tok.startsWith('--cap-add=')) {
      capAdd.push(readVal(tok))
    } else if (tok.startsWith('-')) {
      // Skip unknown flag with optional arg if next isn't a flag and not obviously image
      if (!tok.includes('=') && tokens[idx + 1] && !tokens[idx + 1]!.startsWith('-')) {
        // heuristic: single letter flags like -h hostname
        if (tok.length === 2) idx++
      }
    } else {
      image = tok
    }
    idx++
  }

  if (!image) throw new Error('Could not find container image name in docker run command')

  const serviceName = (name || image.split('/').pop()?.split(':')[0] || 'app').replace(/[^a-zA-Z0-9_-]/g, '-')

  const lines: string[] = ['services:', `  ${serviceName}:`, `    image: ${image}`]
  if (name) lines.push(`    container_name: ${name}`)
  if (restart) lines.push(`    restart: ${restart}`)
  if (user) lines.push(`    user: "${user}"`)
  if (privileged) lines.push('    privileged: true')
  if (network) lines.push(`    network_mode: ${network}`)
  if (ports.length > 0) {
    lines.push('    ports:')
    ports.forEach((p) => lines.push(`      - "${p}"`))
  }
  if (volumes.length > 0) {
    lines.push('    volumes:')
    volumes.forEach((v) => lines.push(`      - "${v}"`))
  }
  if (env.length > 0) {
    lines.push('    environment:')
    env.forEach((e) => lines.push(`      - "${e}"`))
  }
  if (capAdd.length > 0) {
    lines.push('    cap_add:')
    capAdd.forEach((c) => lines.push(`      - ${c}`))
  }
  if (commandParts.length > 0) {
    lines.push(`    command: ${commandParts.join(' ')}`)
  }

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

  return { yaml: lines.join('\n'), serviceName, image, findings }
}
