import { backupCatalog, restoreCatalog } from './backups.mjs';
import { databasePath } from './database.mjs';

const [action, ...files] = process.argv.slice(2);
process.umask(process.umask() | 0o077);
try {
  let report;
  if (action === 'backup' && files.length === 1) report = await backupCatalog(databasePath(), files[0]);
  else if (action === 'restore' && files.length === 2) report = await restoreCatalog(files[0], files[1]);
  else throw new Error('Uso: backup <destino> ou restore <cópia> <destino>.');
  console.log(JSON.stringify(report));
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'O destino já existe ou possui arquivos auxiliares do SQLite.' : `A operação falhou: ${error.message}`);
  process.exitCode = 1;
}
