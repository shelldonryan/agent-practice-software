import { transaction } from './database.mjs';

export const publicFields = `id, name, description, price_cents AS priceCents, image_url AS imageUrl`;
export const adminFields = `${publicFields}, status, created_at AS createdAt, updated_at AS updatedAt`;

export function publishedProducts(db, { page, pageSize, offset }) {
  return transaction(db, 'read', () => {
    const items = db.prepare(`
      SELECT ${publicFields} FROM products
      WHERE status = 'published' AND archived_at IS NULL ORDER BY id DESC LIMIT ? OFFSET ?
    `).all(pageSize, offset);
    const { total } = db.prepare("SELECT count(*) AS total FROM products WHERE status = 'published' AND archived_at IS NULL").get();
    return { items, page, pageSize, total };
  });
}

export function adminProducts(db, { page, pageSize, offset }) {
  return transaction(db, 'read', () => {
    const items = db.prepare(`
      SELECT ${adminFields} FROM products WHERE archived_at IS NULL ORDER BY id DESC LIMIT ? OFFSET ?
    `).all(pageSize, offset);
    const { total } = db.prepare('SELECT count(*) AS total FROM products WHERE archived_at IS NULL').get();
    return { items, page, pageSize, total };
  });
}
