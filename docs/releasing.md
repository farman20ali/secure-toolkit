# Releasing & Publishing (Desktop + Docker)

This guide documents how to bump versions, build and publish the Docker image (`alienhub/secure-toolkit`), and trigger desktop installer builds across **Windows**, **Ubuntu**, and **macOS** using `script/release.mjs`.

---

## 1. Prerequisites

- **Node.js >= 22** and **npm >= 10**
- **Docker** (Docker Desktop on Windows/macOS, or Docker Engine on Ubuntu/Linux) running locally
- **Docker Hub authentication** as `alienhub` using **either** of these methods (do not set a placeholder `.env.release` if using method 1):
  1. **Interactive login (recommended):**
     ```bash
     docker login
     ```
     Sign in with your `alienhub` account. When `DOCKER_TOKEN` is unset, `npm run release` automatically uses your saved `docker login` credentials.
  2. **Local `.env.release` file (optional, for headless/non-interactive runs):**
     Create `.env.release` in the repository root with a real **Read & Write** Personal Access Token from Docker Hub:
     ```ini
     DOCKER_USERNAME=alienhub
     DOCKER_TOKEN=<your-real-docker-hub-pat>
     ```
     > Never commit `.env.release` or tokens to Git. `.gitignore` and `.dockerignore` already exclude `.env.*`. If `.env.release` contains an invalid or placeholder token, it overrides your working `docker login` session and causes `unauthorized: incorrect username or password`.

---

## 2. Files Updated by the Release Script

Running `npm run release -- <version-or-bump>` updates the version consistently in:

- `package.json` (`"version"`)
- `package-lock.json` (`"version"` and `packages[""].version`)
- `src-tauri/tauri.conf.json` (`"version"`)
- `src-tauri/Cargo.toml` (`[package]` `version`)
- `Dockerfile` (`ARG APP_VERSION=...`, baked into OCI image metadata)

---

## 3. Common Release Commands

All commands work identically in PowerShell/CMD (Windows), bash (Ubuntu), and zsh (macOS).

### Preview changes first (dry run)
```bash
npm run release -- patch --dry-run
```

### Bump version, build Docker image, and push to Docker Hub
```bash
# 0.1.2 -> 0.1.3, builds & pushes alienhub/secure-toolkit:0.1.3 and :latest
npm run release -- patch
```

Other version arguments:
```bash
npm run release -- minor   # 0.1.2 -> 0.2.0
npm run release -- major   # 0.1.2 -> 1.0.0
npm run release -- 0.2.5   # explicit semver (v0.2.5 is also accepted)
```

### Full release (Docker Hub + Git tag + GitHub Actions Desktop build)
Pushing a `v*` tag triggers [`.github/workflows/build-desktop.yml`](../.github/workflows/build-desktop.yml), which builds **Ubuntu (`ubuntu-22.04`)** and **Windows (`windows-latest`)** Tauri desktop installers and attaches them to the GitHub Release:
```bash
npm run release -- patch --git-push
```

Or commit and create the tag locally first without pushing yet:
```bash
npm run release -- patch --git-tag
git push && git push origin v0.1.3
```

### Build locally without pushing to Docker Hub
```bash
npm run release -- patch --no-push
```

### Bump version files only (skip Docker)
```bash
npm run release -- patch --no-docker
```

### Multi-architecture Docker build & push (`buildx`)
```bash
npm run release -- patch --platform linux/amd64,linux/arm64
```

### Push to Harbor or another custom registry
```bash
npm run release -- patch --registry harbor.example.com --namespace my-project
```

---

## 4. Script Options & Environment Variables

| CLI Flag | Description |
|---|---|
| `--dry-run` | Print planned version changes and commands without modifying files or running Docker/Git |
| `--no-docker` | Only bump version numbers across project files |
| `--no-push`, `--build-only` | Build Docker image locally without pushing |
| `--no-latest` | Push only `:<version>` without `:latest` |
| `--registry <host>` | Custom registry host (omit for Docker Hub / `docker.com`) |
| `--namespace <name>` | Docker namespace or Harbor project (default: `alienhub`) |
| `--image <name>` | Image repository name (default: `secure-toolkit`) |
| `--platform <platforms>` | Multi-arch build via `docker buildx build --platform ...` |
| `--git-tag` | Commit bumped files and create Git tag `v<version>` |
| `--git-push` | Commit, tag `v<version>`, and push commit + tag to `origin` |
| `-h`, `--help` | Show CLI help |

| Environment Variable / `.env.release` Key | Default | Purpose |
|---|---|---|
| `DOCKER_REGISTRY` | *(empty — Docker Hub)* | Optional custom registry host (e.g. `harbor.example.com`) |
| `DOCKER_NAMESPACE` | `alienhub` | Docker Hub username or Harbor project |
| `DOCKER_IMAGE` | `secure-toolkit` | Docker repository name |
| `DOCKER_USERNAME` | *(unset)* | Optional username for non-interactive `docker login` |
| `DOCKER_TOKEN` / `DOCKER_PASSWORD` | *(unset)* | Optional PAT/password passed via `--password-stdin` |

---

## 5. Running the Published Docker Image

```bash
docker run -d --name secure-toolkit -p 127.0.0.1:8080:8080 --restart unless-stopped alienhub/secure-toolkit:latest
```

Then open `http://127.0.0.1:8080` in your browser.
