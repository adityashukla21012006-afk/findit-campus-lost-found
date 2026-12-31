# Architecture

FindIt uses a three-tier architecture deployed as Docker containers connected over a private bridge network.

## System Overview

```mermaid
flowchart LR
    Browser["Web Browser"] -->|":3000 HTTP"| Frontend["Frontend (Nginx + React SPA)"]
    Frontend -->|"/api/* reverse proxy"| Backend["Backend (FastAPI :8000)"]
    Backend -->|"SQLAlchemy / psycopg"| DB[("PostgreSQL 16 :5432")]
    DB --- Volume[("postgres_data Volume")]
```

Only the Nginx container publishes a host port (`3000:80`). Both FastAPI (`8000`) and PostgreSQL (`5432`) stay internal to the `findit` Docker network.

## Backend Architecture (`backend/app/`)

| Package | Responsibility |
|---|---|
| `core/` | Environment configuration (`config.py`), Argon2 password hashing and HS256 JWT helpers (`security.py`) |
| `database/` | SQLAlchemy engine, session factory, SQLite foreign-key pragma (`session.py`), and explicit schema initializer (`init_db.py`) |
| `models/` | ORM entities for `users`, `items`, and `claims` (`entities.py`) |
| `schemas/` | Pydantic v2 validation and response serialization models (`schemas.py`) |
| `services/` | Deterministic potential-match scoring (`matching.py`) and explicit CLI admin creation (`create_admin.py`) |
| `api/` | Shared dependencies (`deps.py`) and routers for `auth`, `items`, `claims`, and `admin` |
| `main.py` | FastAPI application instance, CORS middleware, `/api/health`, and router registration |

### Security Boundaries

- **Password storage:** Argon2 hashes via `pwdlib[argon2]`; plaintext passwords are never stored or logged.
- **Sessions:** Expiring HS256 JWT tokens (`JWT_EXPIRE_HOURS`, default 2 hours) signed with `JWT_SECRET` (enforced minimum length of 32 characters). Tokens are kept strictly in React memory rather than `localStorage`.
- **Contact privacy:** The `contact` column exists on the `items` table for record integrity but is omitted from `ItemOut`, preventing exposure through public listing or detail endpoints.
- **Ownership and role checks:** Active report edits and deletions require either the owning user or an `admin` role. All `/api/admin/*` routes enforce `require_admin`.
- **Claim privacy and integrity:** Claimants see only their own claims via `/api/claims/my`. Self-claims, claims on lost/returned items, duplicate claims per `(item_id, claimant_id)`, and invalid status transitions are rejected server-side.
- **Kind mutation lock:** Changing an item between `lost` and `found` is blocked (`409`) once any claim exists for that item.
- **Container runtime:** The backend container runs as non-root user `appuser`. Nginx sets `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy` headers.

## Frontend Architecture (`frontend/src/`)

| Path | Responsibility |
|---|---|
| `main.jsx` | Mounts React inside `AuthProvider` |
| `App.jsx` | Coordinates application views, filters, selected item, claims, and admin data |
| `context/AuthContext.jsx` | Holds in-memory `user` and JWT `token` with `signIn`, `register`, and `signOut` |
| `services/api.js` | Axios client configured with base URL `/api` and typed endpoint helpers |
| `layouts/AppLayout.jsx` | Persistent sidebar navigation and top bar |
| `components/` | Reusable `FilterBar`, `ItemCard`, `ClaimCard`, and `StatusMessage` |
| `pages/` | `BrowsePage`, `AuthPage`, `ReportFormPage`, `ItemDetailPage`, `ClaimsPage`, `AdminPage` |
| `utils/constants.js` | Shared categories, campus locations, date and error extraction helpers |
| `styles.css` | Responsive layout and component styling |

## Deterministic Matching

`backend/app/services/matching.py` computes a similarity score between a `lost` item and each active `found` item without calling any external AI service:

1. **Name overlap (up to 40 points):** Tokenize lowercase alphanumeric words longer than 2 characters; `round((shared / max_count) * 40)`.
2. **Category match (30 points):** Case-insensitive equality after trimming.
3. **Location match (20 points):** Case-insensitive equality after trimming.
4. **Date proximity (10 points):** Absolute difference of `event_date` within 3 days.

Only candidates scoring at least `60` are returned, sorted highest-first with human-readable reasons. Matches are suggestions only; ownership verification happens through administrator review.

## Local Limitations

- Report image uploads are not part of the FastAPI/React stack.
- Keeping JWTs in memory means refreshing the browser clears the session.
- Schema setup uses `python -m app.database.init_db` (`create_all`) alongside a reference SQL script under `backend/migrations/001_initial_schema.sql`; incremental migration tooling such as Alembic is not configured.
