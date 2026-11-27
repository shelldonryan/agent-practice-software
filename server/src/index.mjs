import { createServer } from 'node:http';
import { createApp } from './app.mjs';
import { openDatabase } from './database.mjs';
import { requestListener } from './http.mjs';

const db = openDatabase();
const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 3001);
const server = createServer(requestListener(createApp(db)));

server.listen(port, host, () => console.log(`API disponível em http://${host}:${server.address().port}`));

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => server.close(() => db.close()));
}
