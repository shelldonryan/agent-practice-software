import { linkSync, lstatSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { openDatabase } from './database.mjs';

function inspectCatalog(db) {
  const integrity = db.prepare('PRAGMA quick_check').all();
  if (integrity.length !== 1 || integrity[0].quick_check !== 'ok') {
    throw new Error('A verificação de integridade do SQLite falhou.');
  }
  db.prepare('SELECT id, name, description, status FROM products LIMIT 1').get();
  return { products: db.prepare('SELECT count(*) AS total FROM products').get().total };
}

function requireNewDestination(target) {
  const files = [target, target + '-wal', target + '-shm', target + '-journal'];
  if (files.some((file) => lstatSync(file, { throwIfNoEntry: false }))) {
    const error = new Error('O destino já existe ou possui arquivos auxiliares do SQLite.');
    error.code = 'EEXIST';
    throw error;
  }
}

async function copyCatalog(source, destination, restore) {
  if (!statSync(source, { throwIfNoEntry: false })?.isFile()) {
    throw new Error('O arquivo de origem não existe ou não é um arquivo SQLite.');
  }

  const target = resolve(destination);
  requireNewDestination(target);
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

    requireNewDestination(target);
    linkSync(snapshot, target);
    return report;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

export const backupCatalog = (source, destination) => copyCatalog(source, destination, false);
export const restoreCatalog = (source, destination) => copyCatalog(source, destination, true);
