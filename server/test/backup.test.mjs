import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { closeSync, copyFileSync, existsSync, lstatSync, mkdtempSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { createApp } from '../src/app.mjs';
import { backupCatalog, restoreCatalog } from '../src/backups.mjs';
import { openDatabase } from '../src/database.mjs';

function workspace(t) {
  const directory = mkdtempSync(join(tmpdir(), 'aurora-backup-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return (name) => join(directory, name);
}

const publicRequest = new Request('http://localhost/api/v1/products');

test('gera backup consistente com origem WAL aberta e restaura em outro ambiente sem sessões ativas', async (t) => {
  const path = workspace(t);
  const source = openDatabase(path('catalog.sqlite'));
  try {
    source.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA wal_autocheckpoint = 0;
      INSERT INTO accounts (email, password_hash, role) VALUES ('operador@example.com', 'referência de teste', 'admin');
      INSERT INTO sessions VALUES ('sessao-antiga', 1, 9000000000000);
      INSERT INTO products (name, description, status, archived_at) VALUES
        ('Vaso', 'Publicado', 'published', NULL),
        ('Manta', 'Rascunho', 'draft', NULL),
        ('Caneca', 'Arquivada', 'published', '2026-11-27T00:00:00Z');
    `);
    assert.ok(existsSync(path('catalog.sqlite-wal')));
    assert.deepEqual(await backupCatalog(path('catalog.sqlite'), path('snapshot.sqlite')), { products: 3 });
    source.exec("UPDATE products SET name = 'Alterado após backup' WHERE id = 1");
    assert.deepEqual(await restoreCatalog(path('snapshot.sqlite'), path('restored.sqlite')), { products: 3 });

    const restored = openDatabase(path('restored.sqlite'));
    try {
      const response = await createApp(restored)(publicRequest);
      assert.deepEqual((await response.json()).items.map((product) => product.name), ['Vaso']);
      assert.equal(restored.prepare('SELECT count(*) AS total FROM sessions').get().total, 0);
      assert.equal(restored.prepare('SELECT count(*) AS total FROM accounts').get().total, 1);
      assert.deepEqual(restored.prepare('SELECT name FROM products ORDER BY id').all().map((row) => row.name), ['Vaso', 'Manta', 'Caneca']);
    } finally {
      restored.close();
    }
    assert.equal(source.prepare('SELECT count(*) AS total FROM sessions').get().total, 1);
  } finally {
    source.close();
  }
});

test('restaura catálogo de versão anterior e aplica migrações preservando o produto', async (t) => {
  const path = workspace(t);
  const old = new DatabaseSync(path('old.sqlite'));
  old.exec(`
    CREATE TABLE products (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL, price_cents INTEGER,
      image_url TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    ) STRICT;
    CREATE INDEX products_status_id ON products(status, id DESC);
    INSERT INTO products VALUES (42, 'Catálogo legado', 'Texto', 150, NULL, 'published', '2026-11-01T00:00:00Z', '2026-11-01T00:00:00Z');
    PRAGMA user_version = 1;
  `);
  old.close();
  await restoreCatalog(path('old.sqlite'), path('restored.sqlite'));
  const restored = openDatabase(path('restored.sqlite'));
  try {
    assert.equal(restored.prepare('PRAGMA user_version').get().user_version, 4);
    const response = await createApp(restored)(publicRequest);
    assert.deepEqual((await response.json()).items, [
      { id: 42, name: 'Catálogo legado', description: 'Texto', priceCents: 150, imageUrl: null },
    ]);
  } finally {
    restored.close();
  }
});

test('rejeita origem ausente ou inválida e nunca sobrescreve destino existente', async (t) => {
  const path = workspace(t);
  writeFileSync(path('invalid.sqlite'), 'texto');
  writeFileSync(path('existing.sqlite'), 'preservar');
  const db = openDatabase(path('catalog.sqlite'));
  db.close();

  await assert.rejects(backupCatalog(path('missing.sqlite'), path('new.sqlite')), /origem não existe/);
  await assert.rejects(restoreCatalog(path('invalid.sqlite'), path('new.sqlite')));
  assert.equal(existsSync(path('new.sqlite')), false);
  await assert.rejects(backupCatalog(path('catalog.sqlite'), path('existing.sqlite')), { code: 'EEXIST' });
  assert.equal(readFileSync(path('existing.sqlite'), 'utf8'), 'preservar');
  await assert.rejects(restoreCatalog(path('catalog.sqlite'), path('catalog.sqlite')), { code: 'EEXIST' });
});

test('comandos relatam sucesso em JSON e erro ao tentar reusar um destino', (t) => {
  const path = workspace(t);
  openDatabase(path('catalog.sqlite')).close();
  const command = new URL('../src/backupCommand.mjs', import.meta.url);
  function run(...args) {
    const output = openSync(path('stdout'), 'w');
    const errors = openSync(path('stderr'), 'w');
    try {
      const { status, error } = spawnSync(process.execPath, [command.pathname, ...args], {
        env: { ...process.env, CATALOG_DB_PATH: path('catalog.sqlite') },
        stdio: ['ignore', output, errors],
      });
      if (error) throw error;
      return { status, stdout: readFileSync(path('stdout'), 'utf8'), stderr: readFileSync(path('stderr'), 'utf8') };
    } finally {
      closeSync(output);
      closeSync(errors);
    }
  }

  const backup = run('backup', path('copy.sqlite'));
  assert.equal(backup.status, 0, backup.stderr);
  assert.deepEqual(JSON.parse(backup.stdout), { products: 0 });
  const restore = run('restore', path('copy.sqlite'), path('restore.sqlite'));
  assert.equal(restore.status, 0, restore.stderr);
  assert.deepEqual(JSON.parse(restore.stdout), { products: 0 });

  const collision = run('backup', path('copy.sqlite'));
  assert.equal(collision.status, 1);
  assert.match(collision.stderr, /destino já existe/);
  assert.equal(collision.stdout, '');
});

test('recusa WAL órfão e outros arquivos auxiliares preexistentes, inclusive links', async (t) => {
  const path = workspace(t);
  const source = openDatabase(path('source.sqlite'));
  const previous = openDatabase(path('previous.sqlite'));
  try {
    for (const [db, name] of [[source, 'Do snapshot'], [previous, 'Do WAL anterior']]) {
      db.exec('PRAGMA journal_mode = WAL; PRAGMA wal_autocheckpoint = 0;');
      db.prepare("INSERT INTO products (name, description) VALUES (?, 'Teste')").run(name);
    }
    await backupCatalog(path('source.sqlite'), path('snapshot.sqlite'));

    copyFileSync(path('previous.sqlite-wal'), path('restored.sqlite-wal'));
    const oldWal = readFileSync(path('restored.sqlite-wal'));
    await assert.rejects(restoreCatalog(path('snapshot.sqlite'), path('restored.sqlite')), { code: 'EEXIST' });
    assert.equal(existsSync(path('restored.sqlite')), false);
    assert.deepEqual(readFileSync(path('restored.sqlite-wal')), oldWal);

    writeFileSync(path('backup.sqlite-shm'), 'preservar');
    await assert.rejects(backupCatalog(path('source.sqlite'), path('backup.sqlite')), { code: 'EEXIST' });
    assert.equal(existsSync(path('backup.sqlite')), false);
    assert.equal(readFileSync(path('backup.sqlite-shm'), 'utf8'), 'preservar');

    symlinkSync(path('ausente'), path('linked.sqlite-journal'));
    await assert.rejects(restoreCatalog(path('snapshot.sqlite'), path('linked.sqlite')), { code: 'EEXIST' });
    assert.equal(existsSync(path('linked.sqlite')), false);
    assert.equal(lstatSync(path('linked.sqlite-journal')).isSymbolicLink(), true);
  } finally {
    previous.close();
    source.close();
  }
});
