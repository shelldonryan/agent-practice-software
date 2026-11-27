import { readFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { createApp } from './app.mjs';
import { readConfig } from './config.mjs';
import { openDatabase } from './database.mjs';
import { requestListener } from './http.mjs';
import { serveClient } from './production.mjs';

const config = readConfig();
const https = config.tls && {
  cert: readFileSync(config.tls.certificate),
  key: readFileSync(config.tls.key),
  minVersion: 'TLSv1.2',
};
if (config.production) process.umask(process.umask() | 0o077);
const db = openDatabase(config.database);

const logFailure = ({ area, status, code }) => console.error(JSON.stringify({
  at: new Date().toISOString(), area, status, code,
}));
const app = createApp(db, {
  origin: config.origin,
  secureCookies: config.production,
  expectedHost: config.expectedHost,
  serveClient: config.dist ? serveClient(config.dist) : undefined,
  logFailure,
});
const handler = requestListener(app, { secure: config.production, logFailure });
const server = https ? createHttpsServer(https, handler) : createHttpServer(handler);

server.listen(config.port, config.host, () => console.log(
  `Aplicação disponível em ${https ? config.origin : `http://${config.host}:${server.address().port}`}`,
));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => server.close(() => db.close()));
}
