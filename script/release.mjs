import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const PATHS = {
  packageJson: path.join(ROOT, 'package.json'),
  packageLock: path.join(ROOT, 'package-lock.json'),
  tauriConf: path.join(ROOT, 'src-tauri', 'tauri.conf.json'),
  cargoToml: path.join(ROOT, 'src-tauri', 'Cargo.toml'),
  dockerfile: path.join(ROOT, 'Dockerfile'),
  envRelease: path.join(ROOT, '.env.release'),
}

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/

function printUsage() {
  console.log(`Usage:
  npm run release -- <patch|minor|major|x.y.z> [options]

Options:
  --dry-run               Show planned version changes and commands without modifying anything
  --no-docker             Only bump versions across package.json, Tauri, and Dockerfile
  --no-push, --build-only Build the Docker image locally without pushing
  --no-latest             Tag and push only :<version> (skip :latest)
  --registry <host>       Registry host (default: Docker Hub; or set DOCKER_REGISTRY, e.g. harbor.example.com)
  --namespace <name>      Docker account/project namespace (default: DOCKER_NAMESPACE or "alienhub")
  --image <name>          Docker repository name (default: DOCKER_IMAGE or "secure-toolkit")
  --platform <platforms>  Use docker buildx for target platform(s), e.g. "linux/amd64,linux/arm64"
  --git-tag               Commit bumped files and create tag v<version>
  --git-push              Commit, tag v<version>, and push commit + tag to origin
  -h, --help              Show this help message

Optional .env.release (gitignored) or environment variables:
  DOCKER_REGISTRY         Optional custom registry host (omit for Docker Hub / docker.com)
  DOCKER_NAMESPACE        Docker Hub username or Harbor project (default: alienhub)
  DOCKER_IMAGE            Repository name (default: secure-toolkit)
  DOCKER_USERNAME         Username for non-interactive docker login (optional if already logged in)
  DOCKER_TOKEN            Docker Hub PAT or registry password (or DOCKER_PASSWORD)
`)
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const raw = fs.readFileSync(filePath, 'utf8')
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIndex = trimmed.indexOf('=')
    if (eqIndex <= 0) continue
    const key = trimmed.slice(0, eqIndex).trim()
    let value = trimmed.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) {
      process.env[key] = value
    }
  }
}

function parseArgs(argv) {
  const options = {
    bump: null,
    dryRun: false,
    docker: true,
    push: true,
    latest: true,
    registry: process.env.DOCKER_REGISTRY?.trim() || '',
    namespace: process.env.DOCKER_NAMESPACE?.trim() || 'alienhub',
    image: process.env.DOCKER_IMAGE?.trim() || 'secure-toolkit',
    platform: '',
    gitTag: false,
    gitPush: false,
    help: false,
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    switch (arg) {
      case '-h':
      case '--help':
        options.help = true
        break
      case '--dry-run':
        options.dryRun = true
        break
      case '--no-docker':
        options.docker = false
        break
      case '--no-push':
      case '--build-only':
        options.push = false
        break
      case '--no-latest':
        options.latest = false
        break
      case '--git-tag':
        options.gitTag = true
        break
      case '--git-push':
        options.gitTag = true
        options.gitPush = true
        break
      case '--registry':
        options.registry = requireValue(argv, ++i, '--registry')
        break
      case '--namespace':
        options.namespace = requireValue(argv, ++i, '--namespace')
        break
      case '--image':
        options.image = requireValue(argv, ++i, '--image')
        break
      case '--platform':
        options.platform = requireValue(argv, ++i, '--platform')
        break
      default:
        if (arg.startsWith('-')) {
          throw new Error(`Unknown option: ${arg}`)
        }
        if (options.bump !== null) {
          throw new Error(`Unexpected extra argument: ${arg}`)
        }
        options.bump = arg
    }
  }

  return options
}

function requireValue(argv, index, flag) {
  const value = argv[index]
  if (!value || value.startsWith('-')) {
    throw new Error(`Missing value for ${flag}`)
  }
  return value.trim()
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'))
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

function readCurrentVersion() {
  const tauriConf = readJson(PATHS.tauriConf)
  const version = String(tauriConf.version || '').trim()
  if (!SEMVER_RE.test(version)) {
    throw new Error(`Invalid current version in src-tauri/tauri.conf.json: "${version}"`)
  }
  return version
}

function resolveNextVersion(current, target) {
  const cleanTarget = target.replace(/^v/i, '').trim()
  const match = SEMVER_RE.exec(current)
  if (!match) {
    throw new Error(`Current version "${current}" is not valid semver.`)
  }

  const major = Number(match[1])
  const minor = Number(match[2])
  const patch = Number(match[3])

  if (cleanTarget === 'patch') return `${major}.${minor}.${patch + 1}`
  if (cleanTarget === 'minor') return `${major}.${minor + 1}.0`
  if (cleanTarget === 'major') return `${major + 1}.0.0`

  if (!SEMVER_RE.test(cleanTarget)) {
    throw new Error(
      `Invalid version or bump keyword "${target}". Use patch, minor, major, or x.y.z.`,
    )
  }
  return cleanTarget
}

function updateCargoToml(filePath, nextVersion, dryRun) {
  const raw = fs.readFileSync(filePath, 'utf8')
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const lines = raw.split(/\r?\n/)
  let inPackage = false
  let updated = false

  const nextLines = lines.map((line) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      inPackage = trimmed === '[package]'
      return line
    }
    if (inPackage && !updated && /^version\s*=\s*"[^"]*"/.test(trimmed)) {
      updated = true
      return line.replace(/version\s*=\s*"[^"]*"/, `version = "${nextVersion}"`)
    }
    return line
  })

  if (!updated) {
    throw new Error('Could not find [package] version in src-tauri/Cargo.toml')
  }
  if (!dryRun) {
    fs.writeFileSync(filePath, nextLines.join(eol), 'utf8')
  }
}

function updateDockerfile(filePath, nextVersion, dryRun) {
  const raw = fs.readFileSync(filePath, 'utf8')
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const argPattern = /^ARG\s+APP_VERSION=.*$/m

  if (!argPattern.test(raw)) {
    throw new Error('Could not find "ARG APP_VERSION=..." in Dockerfile')
  }

  const nextContent = raw.replace(argPattern, `ARG APP_VERSION=${nextVersion}`).replace(/\r?\n/g, eol)
  if (!dryRun) {
    fs.writeFileSync(filePath, nextContent, 'utf8')
  }
}

function updateVersions(nextVersion, dryRun) {
  const pkg = readJson(PATHS.packageJson)
  pkg.version = nextVersion
  if (!dryRun) writeJson(PATHS.packageJson, pkg)

  if (fs.existsSync(PATHS.packageLock)) {
    const lock = readJson(PATHS.packageLock)
    lock.version = nextVersion
    if (lock.packages?.['']) {
      lock.packages[''].version = nextVersion
    }
    if (!dryRun) writeJson(PATHS.packageLock, lock)
  }

  const tauriConf = readJson(PATHS.tauriConf)
  tauriConf.version = nextVersion
  if (!dryRun) writeJson(PATHS.tauriConf, tauriConf)

  updateCargoToml(PATHS.cargoToml, nextVersion, dryRun)
  updateDockerfile(PATHS.dockerfile, nextVersion, dryRun)
}

function runCommand(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: opts.stdio ?? 'inherit',
    input: opts.input,
    encoding: 'utf8',
  })
  if (result.error) {
    throw new Error(`Failed to run "${cmd}": ${result.error.message}`)
  }
  if (result.status !== 0) {
    throw new Error(`Command "${cmd} ${args.join(' ')}" exited with status ${result.status}`)
  }
  return result
}

function ensureDockerReady() {
  const check = spawnSync('docker', ['info'], { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' })
  if (check.error) {
    throw new Error(`Docker CLI not found: ${check.error.message}`)
  }
  if (check.status !== 0) {
    const detail = (check.stderr || check.stdout || '').trim()
    throw new Error(
      `Docker daemon is not reachable. Start Docker Desktop / Docker Engine and retry.\n${detail}`,
    )
  }
}

function dockerLoginIfConfigured(registry) {
  const username = process.env.DOCKER_USERNAME?.trim()
  const secret = process.env.DOCKER_TOKEN?.trim() || process.env.DOCKER_PASSWORD?.trim()
  if (!username || !secret) return

  if (/^(dckr_pat_your_|your[-_]|<.+>$)/i.test(secret)) {
    throw new Error(
      'DOCKER_TOKEN is still set to a placeholder value. Remove DOCKER_USERNAME/DOCKER_TOKEN from .env.release to use your existing "docker login" session, or replace it with a real Docker Hub PAT (Read & Write).',
    )
  }

  const loginArgs = ['login']
  if (registry) loginArgs.push(registry)
  loginArgs.push('--username', username, '--password-stdin')

  console.log(`Logging in to ${registry || 'Docker Hub (docker.io)'} as ${username}...`)
  try {
    runCommand('docker', loginArgs, {
      stdio: ['pipe', 'inherit', 'inherit'],
      input: `${secret}\n`,
    })
  } catch (err) {
    throw new Error(
      `${err.message}\nTip: Your local "docker login" session already works without .env.release. Remove DOCKER_USERNAME/DOCKER_TOKEN from .env.release (or update DOCKER_TOKEN with a valid Read & Write PAT).`,
    )
  }
}

function buildImageName({ registry, namespace, image }) {
  const prefix = registry ? `${registry.replace(/\/+$/, '')}/` : ''
  return `${prefix}${namespace}/${image}`
}

function buildAndPublishDocker(options, nextVersion) {
  const repo = buildImageName(options)
  const tags = [`${repo}:${nextVersion}`]
  if (options.latest) tags.push(`${repo}:latest`)

  if (options.platform) {
    const isMultiArch = options.platform.includes(',')
    if (isMultiArch && !options.push) {
      throw new Error('Multi-platform docker buildx cannot use --no-push (--load only supports a single platform).')
    }
    const buildxArgs = [
      'buildx',
      'build',
      '--pull',
      '--platform',
      options.platform,
      '--build-arg',
      `APP_VERSION=${nextVersion}`,
      ...tags.flatMap((t) => ['-t', t]),
      options.push ? '--push' : '--load',
      '.',
    ]

    if (options.dryRun) {
      console.log(`[dry-run] docker ${buildxArgs.join(' ')}`)
      return tags
    }

    ensureDockerReady()
    if (options.push) dockerLoginIfConfigured(options.registry)
    console.log(`\nBuilding & ${options.push ? 'pushing' : 'loading'} multi-arch Docker image...`)
    runCommand('docker', buildxArgs)
    return tags
  }

  const buildArgs = [
    'build',
    '--pull',
    '--build-arg',
    `APP_VERSION=${nextVersion}`,
    ...tags.flatMap((t) => ['-t', t]),
    '.',
  ]

  if (options.dryRun) {
    console.log(`[dry-run] docker ${buildArgs.join(' ')}`)
    if (options.push) {
      for (const tag of tags) console.log(`[dry-run] docker push ${tag}`)
    }
    return tags
  }

  ensureDockerReady()
  console.log(`\nBuilding Docker image ${tags.join(', ')}...`)
  runCommand('docker', buildArgs)

  if (options.push) {
    dockerLoginIfConfigured(options.registry)
    for (const tag of tags) {
      console.log(`Pushing ${tag}...`)
      runCommand('docker', ['push', tag])
    }
  }

  return tags
}

function commitAndTag(nextVersion, pushGit, dryRun) {
  const tagName = `v${nextVersion}`
  const files = [
    'package.json',
    ...(fs.existsSync(PATHS.packageLock) ? ['package-lock.json'] : []),
    'src-tauri/tauri.conf.json',
    'src-tauri/Cargo.toml',
    'Dockerfile',
  ]

  if (dryRun) {
    console.log(`[dry-run] git add ${files.join(' ')}`)
    console.log(`[dry-run] git commit -m "chore(release): ${tagName}"`)
    console.log(`[dry-run] git tag ${tagName}`)
    if (pushGit) {
      console.log('[dry-run] git push')
      console.log(`[dry-run] git push origin ${tagName}`)
    }
    return
  }

  const existingTag = execFileSync('git', ['tag', '--list', tagName], {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim()
  if (existingTag) {
    throw new Error(`Git tag "${tagName}" already exists.`)
  }

  runCommand('git', ['add', ...files])
  runCommand('git', ['commit', '-m', `chore(release): ${tagName}`])
  runCommand('git', ['tag', tagName])

  if (pushGit) {
    runCommand('git', ['push'])
    runCommand('git', ['push', 'origin', tagName])
  }
}

function main() {
  loadEnvFile(PATHS.envRelease)
  const options = parseArgs(process.argv.slice(2))

  if (options.help || !options.bump) {
    printUsage()
    process.exit(options.help ? 0 : 1)
  }

  const currentVersion = readCurrentVersion()
  const nextVersion = resolveNextVersion(currentVersion, options.bump)

  console.log(`Release version: ${currentVersion} -> ${nextVersion}${options.dryRun ? ' (dry-run)' : ''}`)
  console.log('Files to update:')
  console.log('  - package.json')
  if (fs.existsSync(PATHS.packageLock)) console.log('  - package-lock.json')
  console.log('  - src-tauri/tauri.conf.json')
  console.log('  - src-tauri/Cargo.toml')
  console.log('  - Dockerfile')

  updateVersions(nextVersion, options.dryRun)

  let builtTags = []
  if (options.docker) {
    builtTags = buildAndPublishDocker(options, nextVersion)
  }

  if (options.gitTag) {
    commitAndTag(nextVersion, options.gitPush, options.dryRun)
  }

  console.log('\nDone!')
  if (builtTags.length > 0) {
    console.log(`Docker image tags: ${builtTags.join(', ')}`)
  }
  if (!options.gitTag) {
    console.log(
      `Next step for desktop release (GitHub Actions): commit changes, tag v${nextVersion}, and push (or pass --git-tag / --git-push).`,
    )
  } else if (!options.gitPush) {
    console.log(`Run "git push && git push origin v${nextVersion}" to trigger the desktop build workflow.`)
  }
}

try {
  main()
} catch (err) {
  console.error(`\nError: ${err.message}`)
  process.exit(1)
}
