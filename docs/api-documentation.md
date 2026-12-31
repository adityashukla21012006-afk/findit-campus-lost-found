# API Documentation

Base URL: `/api` (proxied by Nginx on port `3000` in Docker, or served directly on `http://localhost:8000/api` in local development).

Interactive OpenAPI documentation is served by FastAPI at `/docs` when running the backend directly.

## Authentication Header

Protected endpoints require a Bearer token returned by `POST /api/auth/login`:

```http
Authorization: Bearer <access_token>
```

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Executes `SELECT 1` against the database and returns `{"status": "healthy"}`. |

## Authentication (`/api/auth`)

| Method | Path | Auth | Request Body | Responses |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | Public | `{ display_name, email, password (min 8) }` | `201` `UserOut`; `409` duplicate email; `422` validation error |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200` `{ access_token, token_type, user }`; `401` invalid credentials |
| `GET` | `/api/auth/me` | User | — | `200` `UserOut`; `401` missing/invalid/expired token |

`UserOut` returns `{ id, display_name, role }` (email and password hash are excluded).

## Items (`/api/items`)

| Method | Path | Auth | Parameters / Body | Responses |
|---|---|---|---|---|
| `GET` | `/api/items` | Public | Query: `q`, `category`, `location` (case-insensitive), `kind` (`lost` \| `found`), `offset` (≥0), `limit` (1–100) | `200` `ItemOut[]` |
| `GET` | `/api/items/{item_id}` | Public | Path: `item_id` | `200` `ItemOut`; `404` not found |
| `POST` | `/api/items` | User | `ItemIn` | `201` `ItemOut`; `401`; `422` validation error (incl. future date or blank text) |
| `PUT` | `/api/items/{item_id}` | Owner (active) or Admin | `ItemIn` | `200` `ItemOut`; `403` unauthorized; `404`; `409` changing `kind` after claims exist; `422` |
| `DELETE` | `/api/items/{item_id}` | Owner (active) or Admin | Path: `item_id` | `204` no content (cascades claims); `403`; `404` |
| `GET` | `/api/items/{item_id}/matches` | Public | Path: `item_id` | `200` `MatchOut[]` (empty for `found` items); `404` |

`ItemIn` fields:
- `name` (`3–100` chars, non-blank)
- `category` (`Electronics`, `Bags & Accessories`, `Bottles & Containers`, `Keys & ID Cards`, `Books & Stationery`, `Other`)
- `description` (`10–2000` chars, non-blank)
- `location` (`2–100` chars, non-blank)
- `event_date` (`YYYY-MM-DD`, not in the future)
- `kind` (`lost` or `found`)
- `contact` (`3–255` chars, non-blank)

`ItemOut` omits `contact` to protect reporter privacy.

## Claims (`/api/claims`)

| Method | Path | Auth | Request Body | Responses |
|---|---|---|---|---|
| `POST` | `/api/claims` | User | `{ item_id, identifying_details (20–2000 chars) }` | `201` `ClaimOut`; `403` claiming own item; `404`; `409` duplicate, lost, or returned item |
| `GET` | `/api/claims/my` | User | — | `200` `ClaimOut[]` belonging only to the authenticated user |

## Administration (`/api/admin`)

Every endpoint below requires `role == "admin"` (`401` unauthenticated, `403` non-admin).

| Method | Path | Parameters / Body | Responses |
|---|---|---|---|
| `GET` | `/api/admin/dashboard` | — | `200` `{ lost, found, returned, pending_claims }` |
| `GET` | `/api/admin/users` | `offset`, `limit` (1–200) | `200` `UserOut[]` |
| `GET` | `/api/admin/items` | `offset`, `limit` (1–200) | `200` `ItemOut[]` |
| `GET` | `/api/admin/claims` | `offset`, `limit` (1–200) | `200` `ClaimOut[]` |
| `PUT` | `/api/admin/claims/{claim_id}` | `{ status: "approved" \| "rejected" \| "returned", review_note }` | `200` `ClaimOut`; `404`; `409` invalid transition or competing approval |

Valid claim transitions:
- `pending` → `approved` (only if no other claim on the same item is `approved` or `returned`)
- `pending` → `rejected`
- `approved` → `returned` (also updates the item's `status` to `returned`)
