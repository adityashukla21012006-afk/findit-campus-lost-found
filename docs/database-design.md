# Database Design

FindIt stores data in three relational tables managed by SQLAlchemy 2.0 (`backend/app/models/entities.py`). Production Docker deployments use PostgreSQL 16; local development and automated tests default to SQLite.

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ITEMS : "reports (owner_id)"
    USERS ||--o{ CLAIMS : "submits (claimant_id)"
    ITEMS ||--o{ CLAIMS : "receives (item_id)"

    USERS {
        int id PK
        varchar(100) display_name
        varchar(255) email UK
        varchar(255) password_hash
        varchar(20) role
        timestamptz created_at
    }

    ITEMS {
        int id PK
        int owner_id FK
        varchar(100) name
        varchar(100) category
        text description
        varchar(100) location
        date event_date
        varchar(10) kind
        varchar(255) contact
        varchar(20) status
        timestamptz created_at
        timestamptz updated_at
    }

    CLAIMS {
        int id PK
        int item_id FK
        int claimant_id FK
        text identifying_details
        varchar(20) status
        varchar(1000) review_note
        timestamptz created_at
        timestamptz updated_at
    }
```

## Tables and Constraints

### `users`

- `id`: Integer primary key.
- `display_name`: Required display name (`1–100` characters).
- `email`: Unique, indexed, stored lowercase.
- `password_hash`: Argon2 hash produced by `pwdlib`.
- `role`: `'user'` (default) or `'admin'`. Self-registration always assigns `'user'`.
- `created_at`: Timezone-aware creation timestamp (UTC).

### `items`

- `id`: Integer primary key.
- `owner_id`: Foreign key to `users.id` with `ON DELETE CASCADE`, indexed.
- `name`: Indexed report title (`3–100` characters).
- `category`: Indexed category restricted by API schema to the six campus categories.
- `description`: Public item description (`10–2000` characters).
- `location`: Indexed campus location (`2–100` characters).
- `event_date`: Incident date; API rejects future dates.
- `kind`: Indexed `'lost'` or `'found'`.
- `contact`: Private contact details (`3–255` characters), excluded from `ItemOut`.
- `status`: Indexed `'active'` (default) or `'returned'`.
- `created_at`, `updated_at`: Timezone-aware UTC timestamps.

### `claims`

- `id`: Integer primary key.
- `item_id`: Foreign key to `items.id` with `ON DELETE CASCADE`, indexed.
- `claimant_id`: Foreign key to `users.id` with `ON DELETE CASCADE`, indexed.
- `identifying_details`: Private proof-of-ownership notes (`20–2000` characters).
- `status`: Indexed `'pending'` (default), `'approved'`, `'rejected'`, or `'returned'`.
- `review_note`: Optional administrator note (`0–1000` characters).
- Unique constraint `uq_claims_item_claimant` on `(item_id, claimant_id)` prevents duplicate claims by the same user.
- In PostgreSQL (`backend/migrations/001_initial_schema.sql`), partial unique index `uq_claims_one_active_approval` additionally guarantees at most one `'approved'` or `'returned'` claim per item.

## Schema Initialization and Persistence

- Container startup runs `python -m app.database.init_db`, calling `Base.metadata.create_all(bind=engine)`.
- `backend/migrations/001_initial_schema.sql` documents the equivalent PostgreSQL DDL including `CHECK` constraints and the partial unique approval index.
- Docker Compose mounts the named volume `postgres_data` at `/var/lib/postgresql/data` so records persist across container restarts.
- SQLite connections enable `PRAGMA foreign_keys=ON` via a SQLAlchemy connect event listener so `ON DELETE CASCADE` behaves consistently in tests and local runs.
