import { linkSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { databasePath, openDatabase } from './database.mjs';

function inspectCatalog(db) {
  const integrity = db.prepare('PRAGMA quick_check').all();
  if (integrity.length !== 1 || integrity[0].quick_check !== 'ok') {
    throw new Error('A verificação de integridade do SQLite falhou.');
  }
  db.prepare('SELECT id, name, description, status FROM products LIMIT 1').get();
  return { products: db.prepare('SELECT count(*) AS total FROM products').get().total };
}

async function copyCatalog(source, destination, restore) {
  if (!statSync(source, { throwIfNoEntry: false })?.isFile()) {
    throw new Error('O arquivo de origem não existe ou não é um arquivo SQLite.');
  }

  const target = resolve(destination);
  const parent = dirname(target);
  mkdirSync(parent, { recursive: true });
  const temporary = mkdtempSync(join(parent, '.casa-aurora-'));
  const snapshot = join(temporary, 'catalog.sqlite');
  try {
    const original = new DatabaseSync(source, { readOnly: true });
    try {
      original.exec('PRAGMA busy_timeout = 5000');
      await backup(original, snapshot);
    } finally {
      original.close();
    }

    const copy = restore ? openDatabase(snapshot) : new DatabaseSync(snapshot, { readOnly: true });
    let report;
    try {
      report = inspectCatalog(copy);
      if (restore) copy.exec('DELETE FROM sessions');
    } finally {
      copy.close();
    }

    linkSync(snapshot, target);
    return report;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

export const backupCatalog = (source, destination) => copyCatalog(source, destination, false);
export const restoreCatalog = (source, destination) => copyCatalog(source, destination, true);

if (import.meta.main) {
  const [action, ...files] = process.argv.slice(2);
  process.umask(process.umask() | 0o077);
  try {
    let report;
    if (action === 'backup' && files.length === 1) report = await backupCatalog(databasePath(), files[0]);
    else if (action === 'restore' && files.length === 2) report = await restoreCatalog(files[0], files[1]);
    else throw new Error('Uso: backup <destino> ou restore <cópia> <destino>.');
    console.log(JSON.stringify(report));
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'O arquivo de destino já existe.' : `A operação falhou: ${error.message}`);
    process.exitCode = 1;
  }
}
