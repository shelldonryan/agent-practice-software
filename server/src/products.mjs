import { createHash } from 'node:crypto';
import { adminFields } from './catalog.mjs';
import { transaction } from './database.mjs';
import { HttpError, validationError } from './http.mjs';

const fieldNames = new Set(['name', 'description', 'priceCents', 'imageUrl']);
const creationWindow = 24 * 60 * 60 * 1000;
const productNotFound = () => new HttpError(404, 'PRODUCT_NOT_FOUND', 'Produto não encontrado.');

export function parseProductId(raw) {
  const id = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(id) || id < 1) {
    throw validationError('Identificador de produto inválido.');
  }
  return id;
}

export function findProduct(db, id) {
  const product = db.prepare(`SELECT ${adminFields} FROM products WHERE id = ? AND archived_at IS NULL`).get(id);
  if (!product) throw productNotFound();
  return product;
}

export function archiveProduct(db, id) {
  return transaction(db, 'write', () => {
    const current = db.prepare('SELECT archived_at FROM products WHERE id = ?').get(id);
    if (!current) throw productNotFound();
    if (current.archived_at !== null) return;
    db.prepare(`
      UPDATE products
      SET archived_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?
    `).run(id);
  });
}

function assertFields(input, allowStatus = false) {
  if (Object.keys(input).some((field) => !fieldNames.has(field) && !(allowStatus && field === 'status'))) {
    throw validationError('A requisição contém campos de produto desconhecidos.');
  }
}

function requiredText(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    throw validationError(`Informe ${label} do produto.`);
  }
  return value.trim();
}

function imageReference(value) {
  if (value === null) return null;
  if (typeof value === 'string') {
    const reference = value.trim();
    if (/^\/images\/(?:[\w-]+\/)*[\w-]+\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(reference)) return reference;
    const url = URL.parse(reference);
    if (url?.protocol === 'https:' && !url.username && !url.password) return url.href;
  }
  throw validationError('Informe uma URL HTTPS ou uma imagem local do catálogo.');
}

function normalizeProduct(input) {
  const name = requiredText(input.name, 'o nome');
  const description = requiredText(input.description, 'a descrição');
  const priceCents = input.priceCents ?? null;
  if (priceCents !== null && (!Number.isSafeInteger(priceCents) || priceCents < 0)) {
    throw validationError('Informe um preço inteiro não negativo em centavos.');
  }
  return { name, description, priceCents, imageUrl: imageReference(input.imageUrl ?? null) };
}

export function createProduct(db, input, { accountId, key, now }) {
  assertFields(input);
  const values = normalizeProduct(input);
  if (key !== null && !/^[\w-]{16,100}$/.test(key)) {
    throw validationError('Chave de cadastro inválida.');
  }

  return transaction(db, 'write', () => {
    let requestHash;
    if (key !== null) {
      db.prepare('DELETE FROM product_creations WHERE expires_at <= ?').run(now);
      requestHash = createHash('sha256').update(JSON.stringify(values)).digest('hex');
      const previous = db.prepare(`
        SELECT request_hash, response FROM product_creations WHERE account_id = ? AND request_key = ?
      `).get(accountId, key);
      if (previous) {
        if (previous.request_hash !== requestHash) {
          throw new HttpError(409, 'REQUEST_CONFLICT', 'Este cadastro já foi enviado com outros dados.');
        }
        return JSON.parse(previous.response);
      }
    }

    const product = db.prepare(`
      INSERT INTO products (name, description, price_cents, image_url)
      VALUES (?, ?, ?, ?) RETURNING ${adminFields}
    `).get(values.name, values.description, values.priceCents, values.imageUrl);
    if (key !== null) {
      db.prepare(`
        INSERT INTO product_creations (account_id, request_key, request_hash, response, expires_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(accountId, key, requestHash, JSON.stringify(product), now + creationWindow);
    }
    return product;
  });
}

export function updateProduct(db, id, input) {
  assertFields(input, true);
  const fields = Object.keys(input);
  if (fields.length === 0) throw validationError('Informe pelo menos um campo para editar.');
  if (Object.hasOwn(input, 'status') && input.status !== 'draft' && input.status !== 'published') {
    throw validationError('Use draft ou published como status do produto.');
  }

  return transaction(db, 'write', () => {
    const current = findProduct(db, id);
    const productFields = fields.filter((field) => field !== 'status');
    const values = { ...current, status: input.status ?? current.status };
    if (productFields.length > 0 || values.status === 'published') {
      const normalized = normalizeProduct({ ...current, ...input });
      for (const field of productFields) values[field] = normalized[field];
    }
    if (fields.every((field) => values[field] === current[field])) return current;

    return db.prepare(`
      UPDATE products SET name = ?, description = ?, price_cents = ?, image_url = ?, status = ?,
        updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ? RETURNING ${adminFields}
    `).get(values.name, values.description, values.priceCents, values.imageUrl, values.status, id);
  });
}
