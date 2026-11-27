import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const migrations = [
  `
  CREATE TABLE products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT NOT NULL CHECK (length(trim(description)) > 0),
    price_cents INTEGER CHECK (price_cents >= 0 AND price_cents <= 9007199254740991),
    image_url TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ) STRICT;
  CREATE INDEX products_status_id ON products (status, id DESC);
  `,
  `
  CREATE TABLE accounts (
    id INTEGER PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'viewer'))
  ) STRICT;
  CREATE TABLE sessions (
    token_hash TEXT PRIMARY KEY,
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX sessions_account_id ON sessions (account_id);
  CREATE TABLE login_limits (
    bucket TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  ) STRICT;
  `,
  `
  CREATE TABLE product_creations (
    account_id INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    request_key TEXT NOT NULL,
    request_hash TEXT NOT NULL,
    response TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    PRIMARY KEY (account_id, request_key)
  ) STRICT;
  CREATE INDEX product_creations_expiry ON product_creations(expires_at);
  `,
  `
  ALTER TABLE products ADD COLUMN archived_at TEXT;
  DROP INDEX products_status_id;
  CREATE INDEX products_active_status_id ON products (status, id DESC) WHERE archived_at IS NULL;
  CREATE INDEX products_active_id ON products (id DESC) WHERE archived_at IS NULL;
  `,
];

export const databasePath = () => process.env.CATALOG_DB_PATH
  ?? fileURLToPath(new URL('../data/catalog.sqlite', import.meta.url));

export function transaction(db, mode, action) {
  db.exec(mode === 'write' ? 'BEGIN IMMEDIATE' : 'BEGIN');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(path = databasePath()) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON');
    transaction(db, 'write', () => {
      const version = db.prepare('PRAGMA user_version').get().user_version;
      if (version > migrations.length) throw new Error('Versão do catálogo incompatível.');
      for (let index = version; index < migrations.length; index += 1) {
        db.exec(migrations[index]);
        db.exec(`PRAGMA user_version = ${index + 1}`);
      }
    });
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
