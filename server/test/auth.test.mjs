import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { createApp } from '../src/app.mjs';
import { upsertAccount } from '../src/auth.mjs';
import { openDatabase } from '../src/database.mjs';

const origin = 'https://casa.test';
const password = 'uma-senha-somente-de-teste';

function call(app, path, { method = 'GET', body, cookie, from = origin, address = '127.0.0.1' } = {}) {
  const headers = { Origin: from };
  if (cookie) headers.Cookie = cookie;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return app(new Request(origin + '/api/v1' + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
  }), { address });
}

const signIn = (app, email, options = {}) => call(app, '/auth/login', {
  method: 'POST', body: { email, password }, ...options,
});
const sessionCookie = (response) => response.headers.get('Set-Cookie').split(';')[0];

test('cria sessão protegida, guarda apenas hash e expira após oito horas', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  let clock = Date.now();
  const app = createApp(db, { origin, secureCookies: true, now: () => clock });
  await upsertAccount(db, { email: 'admin@example.com', password, role: 'admin' });

  assert.equal((await call(app, '/auth/session')).status, 401);
  assert.equal((await call(app, '/admin/products')).status, 401);
  const response = await signIn(app, 'Admin@Example.com');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { id: 1, email: 'admin@example.com', role: 'admin' });
  assert.match(response.headers.get('Set-Cookie'),
    /^__Host-aurora_session=[\w-]{43}; Path=\/; HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/);
  const cookie = sessionCookie(response);
  const token = cookie.slice(cookie.indexOf('=') + 1);
  const stored = db.prepare('SELECT token_hash, expires_at FROM sessions').get();
  assert.equal(stored.token_hash, createHash('sha256').update(token).digest('hex'));
  assert.notEqual(db.prepare('SELECT password_hash FROM accounts').get().password_hash, password);
  assert.equal((await call(app, '/auth/session', { cookie })).status, 200);

  clock = stored.expires_at;
  assert.equal((await call(app, '/admin/products', { cookie })).status, 401);
});

test('verifica origem e função, invalida sessão no logout e no reset de senha', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const app = createApp(db, { origin });
  await upsertAccount(db, { email: 'admin@example.com', password, role: 'admin' });
  await upsertAccount(db, { email: 'viewer@example.com', password, role: 'viewer' });

  assert.equal((await signIn(app, 'admin@example.com', { from: 'https://outra.test' })).status, 403);
  const viewer = sessionCookie(await signIn(app, 'viewer@example.com'));
  assert.equal((await call(app, '/auth/session', { cookie: viewer })).status, 200);
  assert.equal((await call(app, '/admin/products', { cookie: viewer })).status, 403);

  const admin = sessionCookie(await signIn(app, 'admin@example.com'));
  assert.equal((await call(app, '/auth/logout', { method: 'POST', cookie: admin, from: 'https://outra.test' })).status, 403);
  assert.equal((await call(app, '/admin/products', { cookie: admin })).status, 200);
  const loggedOut = await call(app, '/auth/logout', { method: 'POST', cookie: admin });
  assert.equal(loggedOut.status, 204);
  assert.match(loggedOut.headers.get('Set-Cookie'), /Max-Age=0/);
  assert.equal((await call(app, '/auth/session', { cookie: admin })).status, 401);

  const beforeReset = sessionCookie(await signIn(app, 'admin@example.com'));
  const newPassword = password + '-nova';
  await upsertAccount(db, { email: 'admin@example.com', password: newPassword, role: 'admin' });
  assert.equal((await call(app, '/auth/session', { cookie: beforeReset })).status, 401);
  assert.equal((await call(app, '/auth/session', { cookie: viewer })).status, 200);
  assert.equal((await signIn(app, 'admin@example.com')).status, 401);
  assert.equal((await signIn(app, 'admin@example.com', { body: { email: 'admin@example.com', password: newPassword } })).status, 200);
});

test('limita tentativas por endereço e combinação de e-mail, liberando após a janela', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  let clock = 0;
  const app = createApp(db, { origin, now: () => clock });
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    assert.equal((await signIn(app, 'inexistente@example.com')).status, 401);
  }
  const blocked = await signIn(app, 'inexistente@example.com');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('Retry-After'), '900');
  assert.equal((await signIn(app, 'inexistente@example.com', { address: '127.0.0.2' })).status, 401);
  for (let attempt = 0; attempt < 15; attempt += 1) {
    assert.equal((await signIn(app, `outra-${attempt}@example.com`)).status, 401);
  }
  assert.equal((await signIn(app, 'outra@example.com')).status, 429);
  clock = 900000;
  assert.equal((await signIn(app, 'inexistente@example.com')).status, 401);
});

test('admin lista rascunhos e publicados com paginação e datas administrativas', async (t) => {
  const db = openDatabase(':memory:');
  t.after(() => db.close());
  const app = createApp(db, { origin });
  await upsertAccount(db, { email: 'admin@example.com', password, role: 'admin' });
  const insert = db.prepare("INSERT INTO products (name, description, status) VALUES (?, 'Teste', ?)");
  insert.run('Rascunho', 'draft');
  insert.run('Publicado', 'published');
  const cookie = sessionCookie(await signIn(app, 'admin@example.com'));
  const first = await (await call(app, '/admin/products?pageSize=1', { cookie })).json();
  const second = await (await call(app, '/admin/products?page=2&pageSize=1', { cookie })).json();
  assert.equal(first.total, 2);
  assert.equal(first.items[0].status, 'published');
  assert.equal(second.items[0].status, 'draft');
  assert.match(second.items[0].createdAt, /Z$/);
  assert.match(second.items[0].updatedAt, /Z$/);
});
