import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.mjs';
import { upsertAccount } from '../src/auth.mjs';
import { openDatabase } from '../src/database.mjs';

const origin = 'http://127.0.0.1:5173';
const input = { name: '  Luminária  ', description: '  Luz de leitura  ', priceCents: 0, imageUrl: '/images/vaso.svg' };

async function fixture(t, path = ':memory:') {
  const db = openDatabase(path);
  t.after(() => { if (db.isOpen) db.close(); });
  const app = createApp(db, { origin });
  const call = (route, { method = 'GET', body, cookie, from = origin, key, raw } = {}) => {
    const headers = { Origin: from };
    if (cookie) headers.Cookie = cookie;
    if (key) headers['Idempotency-Key'] = key;
    if (body !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
    return app(new Request(origin + '/api/v1' + route, {
      method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    }));
  };
  async function auth(role) {
    const email = role + '@example.com';
    const password = 'senha-exclusiva-dos-testes';
    await upsertAccount(db, { email, password, role });
    const response = await call('/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(response.status, 200);
    return response.headers.get('Set-Cookie').split(';')[0];
  }
  const admin = await auth('admin');
  return { db, call, auth, admin };
}

test('cria rascunho, retorna dados administrativos e protege a consulta individual', async (t) => {
  const { call, admin, auth } = await fixture(t);
  const response = await call('/admin/products', { method: 'POST', cookie: admin, body: input });
  assert.equal(response.status, 201);
  const product = await response.json();
  assert.equal(product.name, 'Luminária');
  assert.equal(product.description, 'Luz de leitura');
  assert.equal(product.priceCents, 0);
  assert.equal(product.imageUrl, '/images/vaso.svg');
  assert.equal(product.status, 'draft');
  assert.match(product.updatedAt, /Z$/);
  const path = '/admin/products/' + product.id;
  assert.deepEqual(await (await call(path, { cookie: admin })).json(), product);
  assert.equal((await call(path)).status, 401);
  assert.equal((await call(path, { cookie: await auth('viewer') })).status, 403);
  assert.equal((await call('/admin/products/xyz', { cookie: admin })).status, 400);
  assert.equal((await call('/admin/products/100', { cookie: admin })).status, 404);
  assert.deepEqual((await (await call('/products')).json()).items, []);
  const minimal = await call('/admin/products', { method: 'POST', cookie: admin, body: { name: 'Sem opcionais', description: 'Teste' } });
  assert.equal(minimal.status, 201);
  const optional = await minimal.json();
  assert.equal(optional.priceCents, null);
  assert.equal(optional.imageUrl, null);
});

test('rejeita escrita sem sessão, sem permissão, com origem incorreta ou dados inválidos sem gravar', async (t) => {
  const { db, call, auth, admin } = await fixture(t);
  const path = '/admin/products';
  const method = 'POST';
  assert.equal((await call(path, { method, body: input })).status, 401);
  assert.equal((await call(path, { method, cookie: await auth('viewer'), body: input })).status, 403);
  assert.equal((await call(path, { method, cookie: admin, body: input, from: 'https://outra.test' })).status, 403);
  for (const invalid of [
    { status: 'published' }, { name: '  ' }, { description: null }, { priceCents: -1 },
    { priceCents: 1.5 }, { priceCents: '100' }, { imageUrl: 'http://example.com/image.png' },
    { imageUrl: '/images/../outro.svg' }, { imageUrl: 'https://user:secret@example.com/image.png' },
  ]) {
    const response = await call(path, { method, cookie: admin, body: { ...input, ...invalid } });
    assert.equal(response.status, 400, JSON.stringify(invalid));
  }
  assert.equal((await call(path, { method, cookie: admin, raw: '{malformado' })).status, 400);
  assert.equal(db.prepare('SELECT count(*) AS total FROM products').get().total, 0);
});

test('reproduz a criação com chave e dados iguais e rejeita mudança de dados sem duplicar', async (t) => {
  const { db, call, admin } = await fixture(t);
  const options = { method: 'POST', cookie: admin, key: 'tentativa-deterministica-01', body: { ...input, imageUrl: 'https://example.com/vaso.jpg' } };
  const first = await call('/admin/products', options);
  const second = await call('/admin/products', options);
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  const product = await first.json();
  assert.equal(product.imageUrl, 'https://example.com/vaso.jpg');
  assert.deepEqual(await second.json(), product);
  const conflict = await call('/admin/products', { ...options, body: { ...options.body, description: 'Mudou' } });
  assert.equal(conflict.status, 409);
  assert.equal(db.prepare('SELECT count(*) AS total FROM products').get().total, 1);
});

test('edição parcial preserva campos omitidos, limpa opcionais e persiste dados', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'aurora-edit-'));
  const file = join(directory, 'catalog.sqlite');
  const { db, call, admin } = await fixture(t, file);
  try {
    const original = await (await call('/admin/products', { method: 'POST', cookie: admin, body: input })).json();
    const route = '/admin/products/' + original.id;
    const response = await call(route, { method: 'PATCH', cookie: admin, body: { description: ' Nova descrição ', priceCents: null, imageUrl: null } });
    assert.equal(response.status, 200);
    const edited = await response.json();
    assert.deepEqual(edited, {
      ...original, description: 'Nova descrição', priceCents: null, imageUrl: null, updatedAt: edited.updatedAt,
    });
    assert.match(edited.updatedAt, /Z$/);
    db.close();

    const reopened = openDatabase(file);
    try {
      assert.equal(reopened.prepare('SELECT description, price_cents FROM products WHERE id = ?').get(original.id).price_cents, null);
      assert.equal(reopened.prepare('SELECT description FROM products WHERE id = ?').get(original.id).description, 'Nova descrição');
    } finally {
      reopened.close();
    }
  } finally {
    if (db.isOpen) db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('edição inválida ou não autorizada conserva o registro, incluindo produto publicado legado', async (t) => {
  const { db, call, auth, admin } = await fixture(t);
  const original = await (await call('/admin/products', { method: 'POST', cookie: admin, body: input })).json();
  const path = '/admin/products/' + original.id;
  const method = 'PATCH';
  for (const invalid of [{}, { status: 'published' }, { priceCents: 599, name: ' \t' }, { priceCents: -1 }]) {
    assert.equal((await call(path, { method, cookie: admin, body: invalid })).status, 400);
  }
  assert.equal((await call(path, { method, cookie: admin, raw: '{' })).status, 400);
  assert.equal((await call(path, { method, body: { name: 'Mudança' } })).status, 401);
  assert.equal((await call(path, { method, cookie: await auth('viewer'), body: { name: 'Mudança' } })).status, 403);
  assert.equal((await call(path, { method, cookie: admin, from: 'https://outra.test', body: { name: 'Mudança' } })).status, 403);
  assert.deepEqual(await (await call(path, { cookie: admin })).json(), original);

  const published = db.prepare(`INSERT INTO products (name, description, status, image_url)
    VALUES ('Legado', 'Texto', 'published', 'https://loja:segredo@example.com/imagem.png') RETURNING id`).get();
  const legacyPath = '/admin/products/' + published.id;
  assert.equal((await call(legacyPath, { method, cookie: admin, body: { priceCents: 100 } })).status, 400);
  assert.equal((await (await call(legacyPath, { cookie: admin })).json()).priceCents, null);
  const repaired = await (await call(legacyPath, { method, cookie: admin, body: { imageUrl: null, priceCents: 100 } })).json();
  assert.equal(repaired.status, 'published');
  assert.equal(repaired.priceCents, 100);
  assert.equal(repaired.imageUrl, null);
});
