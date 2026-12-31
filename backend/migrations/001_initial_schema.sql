-- Reference PostgreSQL schema matching backend/app/models/entities.py.
-- Local/container startup creates tables via `python -m app.database.init_db`.

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_users_role CHECK (role IN ('user', 'admin'))
);

CREATE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    owner_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    location VARCHAR(100) NOT NULL,
    event_date DATE NOT NULL,
    kind VARCHAR(10) NOT NULL,
    contact VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ck_items_kind CHECK (kind IN ('lost', 'found')),
    CONSTRAINT ck_items_status CHECK (status IN ('active', 'returned'))
);

CREATE INDEX IF NOT EXISTS ix_items_owner_id ON items (owner_id);
CREATE INDEX IF NOT EXISTS ix_items_name ON items (name);
CREATE INDEX IF NOT EXISTS ix_items_category ON items (category);
CREATE INDEX IF NOT EXISTS ix_items_location ON items (location);
CREATE INDEX IF NOT EXISTS ix_items_kind ON items (kind);
CREATE INDEX IF NOT EXISTS ix_items_status ON items (status);

CREATE TABLE IF NOT EXISTS claims (
    id SERIAL PRIMARY KEY,
    item_id INTEGER NOT NULL REFERENCES items (id) ON DELETE CASCADE,
    claimant_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    identifying_details TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    review_note VARCHAR(1000) NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_claims_item_claimant UNIQUE (item_id, claimant_id),
    CONSTRAINT ck_claims_status CHECK (status IN ('pending', 'approved', 'rejected', 'returned'))
);

CREATE INDEX IF NOT EXISTS ix_claims_item_id ON claims (item_id);
CREATE INDEX IF NOT EXISTS ix_claims_claimant_id ON claims (claimant_id);
CREATE INDEX IF NOT EXISTS ix_claims_status ON claims (status);

-- Enforce at most one approved or returned claim per item at the database level.
CREATE UNIQUE INDEX IF NOT EXISTS uq_claims_one_active_approval
    ON claims (item_id)
    WHERE status IN ('approved', 'returned');
