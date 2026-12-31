# Testing Report

This report records only checks actually executed after restructuring on 30 December 2026.

## Environment

- OS: Windows
- Python: `3.12.10` (`backend/.venv`)
- Pytest: `8.3.5`
- Node.js: `v22.24.0`
- Vite: `6.4.6`
- Docker / Git: Not installed on this machine

## Backend Automated Tests (`pytest`)

Command executed inside `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```

Result: **14 passed, 1 warning in 8.04s** (isolated in-memory SQLite with `PRAGMA foreign_keys=ON`).

| Test Case | Verified Behavior | Result |
|---|---|---|
| `test_health_endpoint` | `GET /api/health` returns `200 {"status": "healthy"}` | Passed |
| `test_registration_and_duplicate` | Registration returns `201`; duplicate email returns `409` | Passed |
| `test_invalid_login_and_invalid_token` | Wrong password and invalid JWT return `401`; valid token returns `200` on `/api/auth/me` | Passed |
| `test_item_creation_and_private_contact` | Created item persists; `contact` is excluded from public responses | Passed |
| `test_search_and_case_insensitive_filters` | Name search, category, and case-insensitive location filtering work | Passed |
| `test_claim_cannot_own_or_duplicate` | Self-claim returns `403`; first claim `201`; duplicate `409`; owner does not see claimant's claim | Passed |
| `test_cannot_change_kind_after_claim_submitted` | Switching `kind` after a claim exists returns `409` | Passed |
| `test_delete_item_cascades_claims` | Deleting an item removes associated claims via cascade | Passed |
| `test_admin_access_and_endpoints` | Unauthenticated `401`, student `403`, admin `200` on dashboard/users/items | Passed |
| `test_matching_and_punctuation_handling` | Punctuation-normalized matching scores `100` with reasons and label | Passed |
| `test_other_user_cannot_edit_or_delete` | Non-owner edit and delete return `403` | Passed |
| `test_review_then_return_and_invalid_transition` | `pending` → `returned` rejected (`409`); `pending` → `approved` → `returned` updates item status | Passed |
| `test_competing_claim_approval_blocked` | Approving a second claim for the same item returns `409` | Passed |
| `test_future_date_and_blank_fields_rejected` | Future `event_date` and blank `name`/`location` return `422` | Passed |

Warning observed: Starlette `0.46.2` emits a `DeprecationWarning` about `anyio.abc.BlockingPortal`. No test failed.

## Live API Smoke Check

Initialized a temporary SQLite database via `python -m app.database.init_db`, started `uvicorn app.main:app` on `127.0.0.1:8765`, verified responses, then stopped the server and removed the temporary database:

- `GET /api/health` → `200 OK` (`{"status":"healthy"}`)
- `GET /api/items` → `200 OK` (`[]`)
- `POST /api/auth/register` → `201 Created` (`role: user`)
- `POST /api/auth/login` → `200 OK` (issued JWT)
- `GET /api/auth/me` → `200 OK` (`Smoke User`)

## Frontend Dependency Install and Production Build

Commands executed inside `frontend/`:

```powershell
npm.cmd install --no-audit --no-fund
npm.cmd run build
```

Result:
- `npm install`: added `93` packages (`0` errors) and generated `frontend/package-lock.json`.
- `vite build`: transformed `1800` modules and built cleanly in `10.98s`:
  - `dist/index.html` (`0.49 kB`)
  - `dist/assets/index-CCkqE-8j.css` (`6.00 kB`)
  - `dist/assets/index-eYnc_p_D.js` (`314.74 kB`)

## Configuration Syntax Validation

Parsed `docker-compose.yml` and `.github/workflows/ci.yml` with PyYAML `yaml.safe_load`: both parsed without syntax errors.

## Not Verified in This Environment

Because Docker, Git, and a live PostgreSQL instance are not installed on this workstation, the following were **not** executed:

- `docker compose up --build` and PostgreSQL container health checks
- End-to-end PostgreSQL migration execution (`backend/migrations/001_initial_schema.sql`)
- Row-level locking concurrency tests (`SELECT ... FOR UPDATE`) on PostgreSQL
- Interactive browser UI checks against the running React + FastAPI stack
- GitHub Actions workflow execution and Docker Hub publishing
