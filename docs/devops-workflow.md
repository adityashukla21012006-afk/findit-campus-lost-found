# DevOps Workflow

## Lifecycle Overview

```mermaid
flowchart LR
    Code["Git Push / PR"] --> Test["Backend Pytest"]
    Test --> Build["Frontend Vite Build"]
    Build --> Compose["Docker Compose Validate & Build"]
    Compose --> Publish["Docker Hub Publish (main + secrets)"]
```

| Stage | Implementation |
|---|---|
| Source control | Git repository with `.gitignore` excluding secrets, caches, virtualenvs, and build artifacts |
| Backend testing | `python -m pytest -q` against isolated in-memory SQLite |
| Frontend build | `npm ci && npm run build` inside `frontend/` using Node.js 22 |
| Containerization | Multi-stage `frontend/Dockerfile` (Node 22 → Nginx 1.27 Alpine) and non-root `backend/Dockerfile` (Python 3.12 Slim) |
| Orchestration | `docker-compose.yml` with `db`, `backend`, and `frontend`, private bridge network, named volume, and health checks |
| CI/CD | `.github/workflows/ci.yml` |

## Docker Compose Architecture

- **`db` (`postgres:16-alpine`):** Persists data in the `postgres_data` named volume. Health check runs `pg_isready`. Not exposed on host ports.
- **`backend` (FastAPI):** Waits for `db` to become healthy, initializes schema via `python -m app.database.init_db`, runs Uvicorn as non-root `appuser`. Health check calls `http://localhost:8000/api/health`.
- **`frontend` (Nginx + React):** Waits for `backend` to become healthy, serves the built SPA from `/usr/share/nginx/html`, reverse-proxies `/api/` to `http://backend:8000`, exposes port `3000:80`, and returns `200 healthy` at `/health`.

All three services define `restart: unless-stopped`. Required secrets (`POSTGRES_PASSWORD` and `JWT_SECRET`) are loaded from `.env` (template in `.env.example`) and are never committed.

## Collaboration and Continuous Feedback

- **Branching & Pull Requests:** Feature work is developed on dedicated branches (never pushed directly to `main`) and merged via GitHub Pull Requests so teammates can review diffs and leave inline comments before merging.
- **Automated PR Checks:** `.github/workflows/ci.yml` runs on every `pull_request` and push to `main`, reporting pass/fail status directly inside the PR checks panel.
- **Failure Feedback Loop:** If any Pytest assertion, Vite build step, or Compose validation fails, the workflow fails immediately, notifies authors on GitHub, and blocks merges until fixed and re-verified.
- **Artifact & Release Feedback:** Successful runs upload the `findit-frontend-dist` build artifact (7-day retention) and, on `main` with registry secrets configured, publish versioned Docker images tagged `latest` and the commit SHA.

## GitHub Actions Pipeline (`.github/workflows/ci.yml`)

Triggered on pushes to `main` and all pull requests.

1. **`test-and-build` job:**
   - Checks out the repository.
   - Installs `backend/requirements.txt` on Python 3.12 and runs `python -m pytest -q`.
   - Runs `npm ci` and `npm run build` in `frontend/` on Node.js 22.
   - Runs `docker compose config -q` and `docker compose build` using CI-only dummy environment variables.
2. **`publish-images` job:**
   - Runs only on pushes to `main` after `test-and-build` passes.
   - Checks for `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` GitHub Secrets.
   - When configured, builds and pushes `findit-backend` and `findit-frontend` tagged with both `latest` and the commit SHA.
   - When secrets are absent, logs a skip notice without failing or claiming publication.

## Status of External Verification

The following items require external tooling or a live GitHub/Docker environment and have **not** been executed in this restructuring session:

- Git branch/PR workflows and merge-conflict demonstrations
- Live GitHub Actions workflow execution
- Docker Hub image publication
- Running `docker compose up --build` on a host with Docker installed

To run these checks on a workstation with Docker Desktop and Git installed:

1. Copy `.env.example` to `.env` and populate strong random values.
2. Run `docker compose config` and `docker compose up --build`.
3. Verify `docker compose ps` shows all three services as `healthy`.
4. Push to a GitHub repository to trigger `.github/workflows/ci.yml`.
5. Optionally add `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets to enable image publishing on `main`.
