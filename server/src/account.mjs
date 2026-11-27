import { readFileSync } from 'node:fs';
import { upsertAccount } from './auth.mjs';
import { openDatabase } from './database.mjs';
import { HttpError } from './http.mjs';

const [, , email, role = 'admin', ...extra] = process.argv;
if (!email || extra.length) {
  console.error('Uso: forneça a senha pela entrada padrão e passe um e-mail e, opcionalmente, admin ou viewer.');
  process.exitCode = 1;
} else {
  let db;
  try {
    const password = readFileSync(0, 'utf8').replace(/\r?\n$/, '');
    db = openDatabase();
    const account = await upsertAccount(db, { email, password, role });
    console.log(`Conta ${account.email} atualizada (${account.role}).`);
  } catch (error) {
    console.error(error instanceof HttpError ? error.message : 'Não foi possível atualizar a conta.');
    process.exitCode = 1;
  } finally {
    db?.close();
  }
}
