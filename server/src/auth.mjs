import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { transaction } from './database.mjs';
import { HttpError, json, readJson, validationError } from './http.mjs';

const deriveKey = promisify(scrypt);
const sessionDuration = 8 * 60 * 60 * 1000;
const loginWindow = 15 * 60 * 1000;
const digest = (token) => createHash('sha256').update(token).digest('hex');
const dummyHash = '0'.repeat(32) + ':' + '0'.repeat(128);
const unauthenticated = () => new HttpError(401, 'AUTHENTICATION_REQUIRED', 'Sessão inválida ou expirada.');

function normalizeEmail(email) {
  if (typeof email !== 'string') throw validationError('Informe um e-mail válido.');
  const value = email.trim().toLowerCase();
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    throw validationError('Informe um e-mail válido.');
  }
  return value;
}

async function encodePassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt, 64);
  return salt.toString('hex') + ':' + key.toString('hex');
}

async function matchesPassword(password, passwordHash) {
  const [salt, expected] = passwordHash.split(':');
  const key = await deriveKey(password, Buffer.from(salt, 'hex'), 64);
  return timingSafeEqual(key, Buffer.from(expected, 'hex'));
}

export async function upsertAccount(db, { email, password, role }) {
  const normalized = normalizeEmail(email);
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw validationError('A senha deve ter entre 12 e 256 caracteres.');
  }
  if (role !== 'admin' && role !== 'viewer') throw validationError('Papel deve ser admin ou viewer.');
  const passwordHash = await encodePassword(password);
  return transaction(db, 'write', () => {
    const account = db.prepare(`
      INSERT INTO accounts (email, password_hash, role) VALUES (?, ?, ?)
      ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash, role = excluded.role
      RETURNING id, email, role
    `).get(normalized, passwordHash, role);
    db.prepare('DELETE FROM sessions WHERE account_id = ?').run(account.id);
    return account;
  });
}

function reserveLoginAttempt(db, email, address, timestamp) {
  const identity = address ?? 'local';
  const buckets = [
    { key: digest('ip:' + identity), maximum: 20 },
    { key: digest('user:' + JSON.stringify([identity, email])), maximum: 5 },
  ];
  transaction(db, 'write', () => {
    db.prepare('DELETE FROM login_limits WHERE expires_at <= ?').run(timestamp);
    const get = db.prepare('SELECT attempts, expires_at FROM login_limits WHERE bucket = ?');
    const increment = db.prepare(`
      INSERT INTO login_limits VALUES (?, 1, ?)
      ON CONFLICT (bucket) DO UPDATE SET attempts = attempts + 1
    `);
    for (const { key, maximum } of buckets) {
      const entry = get.get(key);
      if (entry && entry.attempts >= maximum) {
        throw new HttpError(429, 'TOO_MANY_ATTEMPTS', 'Muitas tentativas. Tente novamente mais tarde.', {
          'Retry-After': String(Math.ceil((entry.expires_at - timestamp) / 1000)),
        });
      }
      increment.run(key, timestamp + loginWindow);
    }
  });
}

function readToken(request, cookieName) {
  const cookie = request.headers.get('Cookie') ?? '';
  const tokens = cookie.split(';').map((entry) => entry.trim())
    .filter((entry) => entry.startsWith(cookieName + '='));
  if (tokens.length !== 1) throw unauthenticated();
  const token = tokens[0].slice(cookieName.length + 1);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw unauthenticated();
  return token;
}

export function requireAdmin(account) {
  if (account.role !== 'admin') throw new HttpError(403, 'ADMIN_REQUIRED', 'Acesso administrativo necessário.');
}

export function createAuth(db, { now, secureCookies }) {
  const name = secureCookies ? '__Host-aurora_session' : 'aurora_session';
  const cookie = (token, age) => {
    const flags = secureCookies ? '; Secure' : '';
    return `${name}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${flags}`;
  };

  return {
    async login(request, address) {
      const { email, password } = await readJson(request);
      const normalized = normalizeEmail(email);
      if (typeof password !== 'string' || password.length === 0 || password.length > 256) {
        throw validationError('Informe uma senha válida.');
      }
      reserveLoginAttempt(db, normalized, address, now());
      const account = db.prepare('SELECT id, email, role, password_hash FROM accounts WHERE email = ?').get(normalized);
      const valid = await matchesPassword(password, account?.password_hash ?? dummyHash);
      if (!valid || !account) throw new HttpError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos.');

      const token = randomBytes(32).toString('base64url');
      const timestamp = now();
      transaction(db, 'write', () => {
        db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(timestamp);
        const inserted = db.prepare(`
          INSERT INTO sessions (token_hash, account_id, expires_at)
          SELECT ?, id, ? FROM accounts WHERE id = ? AND password_hash = ?
        `).run(digest(token), timestamp + sessionDuration, account.id, account.password_hash);
        if (inserted.changes !== 1) throw unauthenticated();
      });
      const { id, role } = account;
      return json({ id, email: normalized, role }, 200, { 'Set-Cookie': cookie(token, sessionDuration / 1000) });
    },
    session(request) {
      const hash = digest(readToken(request, name));
      const account = db.prepare(`
        SELECT accounts.id, accounts.email, accounts.role
        FROM sessions JOIN accounts ON accounts.id = sessions.account_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ?
      `).get(hash, now());
      if (!account) throw unauthenticated();
      return { account, hash };
    },
    logout({ hash }) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash);
      return new Response(null, {
        status: 204, headers: { 'Set-Cookie': cookie('', 0), 'Cache-Control': 'no-store' },
      });
    },
  };
}
