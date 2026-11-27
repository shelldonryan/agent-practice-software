import { lstatSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { databasePath } from './database.mjs';

const projectRoot = fileURLToPath(new URL('../../', import.meta.url));

function canonicalPath(path) {
  try {
    return realpathSync(path);
  } catch (error) {
    if (error.code !== 'ENOENT' || lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) throw error;
    return join(canonicalPath(dirname(path)), basename(path));
  }
}

function externalDatabase(path, root) {
  if (!path || !isAbsolute(path)) throw new Error('CATALOG_DB_PATH deve indicar um arquivo absoluto e externo ao repositório.');
  const target = canonicalPath(path);
  const inside = relative(realpathSync(root), target);
  const leavesRepository = inside === '..' || inside.startsWith('..' + sep) || isAbsolute(inside);
  if (!leavesRepository) throw new Error('CATALOG_DB_PATH deve indicar um arquivo fora do repositório.');
  return target;
}

export function readConfig(env = process.env, root = projectRoot) {
  const production = env.NODE_ENV === 'production';
  const port = Number(env.PORT ?? (production ? 8443 : 3001));
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535) throw new Error('PORT inválida.');

  const origin = URL.parse(env.APP_ORIGIN ?? (production ? '' : 'http://127.0.0.1:5173'));
  if (!origin || origin.pathname !== '/' || origin.search || origin.hash || origin.username || origin.password
    || !['https:', 'http:'].includes(origin.protocol) || (production && origin.protocol !== 'https:')) {
    throw new Error('APP_ORIGIN deve indicar uma origem válida, HTTPS em produção.');
  }

  const base = { host: env.HOST ?? '127.0.0.1', port, origin: origin.origin, production };
  if (!production) return { ...base, database: env.CATALOG_DB_PATH ?? databasePath() };

  if (!env.TLS_CERT_PATH || !env.TLS_KEY_PATH) throw new Error('Informe TLS_CERT_PATH e TLS_KEY_PATH.');
  const db = externalDatabase(env.CATALOG_DB_PATH, root);
  const dist = join(root, 'client', 'dist');
  if (!statSync(join(dist, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Gere o build do cliente para iniciar em produção.');
  }
  return {
    ...base, database: db, expectedHost: origin.host, dist,
    tls: { certificate: env.TLS_CERT_PATH, key: env.TLS_KEY_PATH },
  };
}
