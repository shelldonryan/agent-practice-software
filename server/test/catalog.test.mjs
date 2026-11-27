import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.mjs';
import { openDatabase } from '../src/database.mjs';

const list = (app, query = '') => app(new Request(`http://localhost/api/v1/products${query}`));

function sample(db) {
  const insert = db.prepare('INSERT INTO products (name, description, status, price_cents, image_url) VALUES (?, ?, ?, ?, ?)');
  insert.run('Vaso', 'Terracota', 'published', 2490, '/images/vaso.svg');
  insert.run('Rascunho', 'Em preparação', 'draft', 500, null);
  insert.run('Manta', 'Textura macia', 'published', null, null);
}

test('listagem pública só conta publicados e retorna campos públicos na ordem de ID decrescente', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  sample(db);
  const response = await list(createApp(db));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    items: [
      { id: 3, name: 'Manta', description: 'Textura macia', priceCents: null, imageUrl: null },
      { id: 1, name: 'Vaso', description: 'Terracota', priceCents: 2490, imageUrl: '/images/vaso.svg' },
    ],
    page: 1, pageSize: 20, total: 2,
  });
});

test('limita páginas consultadas e responde 200 quando não há itens', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const app = createApp(db);
  assert.deepEqual(await (await list(app)).json(), { items: [], page: 1, pageSize: 20, total: 0 });
  sample(db);
  const secondPage = await (await list(app, '?page=2&pageSize=1')).json();
  assert.deepEqual(secondPage.items.map((product) => product.id), [1]);
  assert.deepEqual(await (await list(app, '?page=3&pageSize=1')).json(), {
    items: [], page: 3, pageSize: 1, total: 2,
  });
  assert.equal((await list(app, '?pageSize=100')).status, 200);
});

test('rejeita parâmetros ambíguos, fracionários ou fora dos limites', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const app = createApp(db);
  for (const query of ['?page=0', '?page=1.5', '?page=1&page=2', '?page=9007199254740991', '?pageSize=101', '?pageSize=']) {
    const response = await list(app, query);
    assert.equal(response.status, 400, query);
    assert.equal((await response.json()).error.code, 'VALIDATION_ERROR');
  }
});

test('migra banco novo e mantém produtos ao reabrir banco já migrado', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'casa-aurora-db-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, 'catalog.sqlite');
  const fresh = openDatabase(path);
  sample(fresh);
  const version = fresh.prepare('PRAGMA user_version').get().user_version;
  const before = await (await list(createApp(fresh))).json();
  fresh.close();
  const reopened = openDatabase(path);
  t.after(() => reopened.close());
  assert.equal(reopened.prepare('PRAGMA user_version').get().user_version, version);
  assert.deepEqual(await (await list(createApp(reopened))).json(), before);
});

test('reporta falha de banco sem expor detalhes internos', async () => {
  const db = openDatabase(':memory:');
  const app = createApp(db);
  db.close();
  const response = await list(app);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), {
    error: { code: 'INTERNAL_ERROR', message: 'Não foi possível atender à consulta.' },
  });
});
