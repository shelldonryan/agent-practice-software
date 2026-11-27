import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.mjs';
import { readConfig } from '../src/config.mjs';
import { openDatabase } from '../src/database.mjs';
import { requestListener } from '../src/http.mjs';
import { serveClient } from '../src/production.mjs';

const origin = 'https://casa.test:8443';
const host = 'casa.test:8443';

function workspace(t) {
  const directory = mkdtempSync(join(tmpdir(), 'aurora-production-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const project = join(directory, 'repo');
  const dist = join(project, 'client', 'dist');
  mkdirSync(join(dist, 'assets'), { recursive: true });
  writeFileSync(join(dist, 'index.html'), '<main>Casa Aurora</main>');
  writeFileSync(join(dist, 'assets', 'index-compiled.js'), 'google = "example";');
  mkdirSync(join(directory, 'storage'));
  const env = {
    NODE_ENV: 'production',
    APP_ORIGIN: origin,
    CATALOG_DB_PATH: join(directory, 'storage', 'catalog.sqlite'),
    TLS_CERT_PATH: 'certificate.pem',
    TLS_KEY_PATH: 'private.pem',
  };
  return { directory, project, dist, env };
}

test('produção exige endereço HTTPS, TLS, build e arquivo externo até após resolver links', (t) => {
  const { directory, project, dist, env } = workspace(t);
  const config = readConfig(env, project);
  assert.equal(config.database, env.CATALOG_DB_PATH);
  assert.equal(config.expectedHost, host);
  assert.equal(config.dist, dist);
  assert.equal(config.tls.key, 'private.pem');
  assert.throws(() => readConfig({ ...env, APP_ORIGIN: 'http://casa.test' }, project), /HTTPS/);
  assert.throws(() => readConfig({ ...env, APP_ORIGIN: origin + '/caminho' }, project), /origem/);
  assert.throws(() => readConfig({ ...env, TLS_CERT_PATH: undefined }, project), /TLS_CERT_PATH/);
  assert.throws(() => readConfig({ ...env, CATALOG_DB_PATH: undefined }, project), /CATALOG_DB_PATH/);
  assert.throws(() => readConfig({ ...env, CATALOG_DB_PATH: 'catalog.sqlite' }, project), /absoluto/);
  assert.throws(() => readConfig({ ...env, CATALOG_DB_PATH: join(project, 'catalog.sqlite') }, project), /fora do repositório/);
  const alias = join(directory, 'alias');
  symlinkSync(project, alias, 'dir');
  assert.throws(() => readConfig({ ...env, CATALOG_DB_PATH: join(alias, 'catalog.sqlite') }, project), /fora do repositório/);
  assert.throws(() => readConfig({ ...env, CATALOG_DB_PATH: join(alias, 'novo', 'catalog.sqlite') }, project), /fora do repositório/);
  rmSync(join(dist, 'index.html'));
  assert.throws(() => readConfig(env, project), /build/);
});

test('serve a landing, painel, assets e API na origem única; protege lista administrativa e rejeita Host divergente', async (t) => {
  const { project, env } = workspace(t);
  const config = readConfig(env, project);
  const db = openDatabase(config.database);
  t.after(() => db.close());
  const app = createApp(db, { origin: config.origin, expectedHost: config.expectedHost, serveClient: serveClient(config.dist) });
  const get = (path, givenHost = host, method = 'GET') => app(new Request(origin + path, { headers: { Host: givenHost }, method }));

  for (const path of ['/', '/admin', '/admin/']) {
    const response = await get(path);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '<main>Casa Aurora</main>');
    assert.match(response.headers.get('Content-Type'), /^text\/html/);
    assert.match(response.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  }
  const js = await get('/assets/index-compiled.js', host, 'HEAD');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('Content-Type'), /^text\/javascript/);
  assert.match(js.headers.get('Cache-Control'), /immutable/);
  assert.equal(await js.text(), '');

  assert.equal((await get('/assets/ausente.js')).status, 404);
  assert.equal((await get('/assets/../../README.md')).status, 404);
  assert.equal((await get('/api/v1/anything')).status, 404);
  assert.equal((await get('/api/v1/products')).status, 200);
  assert.equal((await get('/api/v1/admin/products')).status, 401);
  assert.equal((await get('/', 'other.test')).status, 421);
});

test('classifica falhas inesperadas e limites com campos fixos que não carregam dados do pedido', async () => {
  const db = openDatabase(':memory:');
  const events = [];
  const app = createApp(db, { origin, logFailure: (event) => events.push(event) });
  try {
    const timestamp = Date.now() + 100000;
    db.prepare('INSERT INTO login_limits VALUES (?, 20, ?)').run(
      createHash('sha256').update('ip:127.0.0.1').digest('hex'), timestamp,
    );
    const loginRequest = new Request(origin + '/api/v1/auth/login?segredo=query', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json', Cookie: 'aux=segredo' },
      body: JSON.stringify({ email: 'conta@example.com', password: 'copia-secreta' }),
    });
    const res = await app(loginRequest, { address: '127.0.0.1' });
    assert.equal(res.status, 429);
  } finally {
    db.close();
  }
  const failure = await app(new Request(origin + '/api/v1/products?segredo=query', { headers: { Cookie: 'aux=segredo' } }));
  assert.equal(failure.status, 500);
  assert.deepEqual(events, [
    { area: 'auth', status: 429, code: 'TOO_MANY_ATTEMPTS' },
    { area: 'catalog', status: 500, code: 'INTERNAL_ERROR' },
  ]);
});

test('o adaptador rejeita método desconhecido e registra falha inesperada sem dados do pedido', async () => {
  const events = [];
  let calls = 0;
  const listener = requestListener(async () => {
    calls += 1;
    throw new Error('segredo da falha');
  }, { secure: true, logFailure: (event) => events.push(event) });

  async function call(method) {
    const result = {};
    await listener({
      method, url: '/api/v1/products?token=segredo', complete: true,
      socket: { remoteAddress: '127.0.0.1' }, headers: { cookie: 'token=segredo' },
    }, {
      writeHead(status, headers) {
        result.status = status;
        result.headers = headers;
      },
      end(body) { result.json = JSON.parse(body.toString()); },
    });
    return result;
  }

  const unsupported = await call('TRACE');
  assert.equal(unsupported.status, 405);
  assert.match(unsupported.headers.allow, /GET/);
  assert.equal(unsupported.json.error.code, 'METHOD_NOT_ALLOWED');
  assert.equal(calls, 0);
  assert.deepEqual(events, []);

  const failure = await call('GET');
  assert.equal(failure.status, 500);
  assert.equal(failure.headers['strict-transport-security'], 'max-age=31536000');
  assert.deepEqual(failure.json, { error: { code: 'INTERNAL_ERROR', message: 'Não foi possível atender à consulta.' } });
  assert.deepEqual(events, [{ area: 'transport', status: 500, code: 'INTERNAL_ERROR' }]);
});
