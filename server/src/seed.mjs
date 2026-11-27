import { openDatabase, transaction } from './database.mjs';

const db = openDatabase();
try {
  const seeded = transaction(db, 'write', () => {
    if (db.prepare('SELECT 1 FROM products LIMIT 1').get()) return false;

    const insert = db.prepare(
      'INSERT INTO products (name, description, image_url, status) VALUES (?, ?, ?, ?)',
    );
    insert.run('Caneca Manhã', 'Uma companhia tranquila para os pequenos rituais do dia.', '/images/caneca.svg', 'published');
    insert.run('Manta Aconchego', 'Textura macia para tornar qualquer pausa mais especial.', '/images/manta.svg', 'published');
    insert.run('Vaso Horizonte', 'Formas orgânicas para flores, folhagens e novos começos.', '/images/vaso.svg', 'published');
    insert.run('Produto em preparação', 'Exemplo de rascunho para teste local.', null, 'draft');
    return true;
  });
  console.log(seeded ? 'Catálogo demonstrativo criado.' : 'O catálogo já contém produtos.');
} finally {
  db.close();
}
