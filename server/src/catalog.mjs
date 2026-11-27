import { transaction } from './database.mjs';

export const publicFields = `id, name, description, price_cents AS priceCents, image_url AS imageUrl`;

export function publishedProducts(db, { page, pageSize, offset }) {
  return transaction(db, 'read', () => {
    const items = db.prepare(`
      SELECT ${publicFields} FROM products
      WHERE status = 'published' ORDER BY id DESC LIMIT ? OFFSET ?
    `).all(pageSize, offset);
    const { total } = db.prepare("SELECT count(*) AS total FROM products WHERE status = 'published'").get();
    return { items, page, pageSize, total };
  });
}
