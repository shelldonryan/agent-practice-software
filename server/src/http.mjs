import { Readable } from 'node:stream';

export function json(data, status = 200, headers) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

export function errorResponse(status, code, message, headers) {
  return json({ error: { code, message } }, status, headers);
}

export class HttpError extends Error {
  constructor(status, code, message, headers) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

export const validationError = (message) => new HttpError(400, 'VALIDATION_ERROR', message);

export function requireOrigin(request, origin) {
  if (request.headers.get('Origin') !== origin) {
    throw new HttpError(403, 'ORIGIN_FORBIDDEN', 'Origem da requisição não autorizada.');
  }
}

export async function readJson(request) {
  const limit = 16384;
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') ?? '') || !request.body) {
    throw validationError('Envie um objeto JSON.');
  }
  if (Number(request.headers.get('Content-Length')) > limit) {
    throw validationError('O corpo da requisição excede o limite.');
  }

  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) throw validationError('O corpo da requisição excede o limite.');
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
    if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw validationError('O corpo deve ser um objeto JSON válido.');
  }
}

function pageNumber(query, key, fallback) {
  const values = query.getAll(key);
  if (values.length === 0) return fallback;
  const [raw] = values;
  const number = Number(raw);
  if (values.length !== 1 || !/^\d+$/.test(raw) || !Number.isSafeInteger(number) || number < 1) {
    throw validationError(`${key} deve ser um inteiro positivo.`);
  }
  return number;
}

export function pagination(query) {
  const page = pageNumber(query, 'page', 1);
  const pageSize = pageNumber(query, 'pageSize', 20);
  const offset = (page - 1) * pageSize;
  if (pageSize > 100 || !Number.isSafeInteger(offset)) {
    throw validationError('A página ou o tamanho da página está fora do limite.');
  }
  return { page, pageSize, offset };
}

export function requestListener(app, { secure = false } = {}) {
  return async (incoming, outgoing) => {
    try {
      if (!incoming.url?.startsWith('/')) {
        outgoing.writeHead(400).end();
        return;
      }
      const hasBody = incoming.method !== 'GET' && incoming.method !== 'HEAD';
      const request = new Request(`http://localhost${incoming.url}`, {
        method: incoming.method,
        headers: incoming.headers,
        ...(hasBody ? { body: Readable.toWeb(incoming), duplex: 'half' } : {}),
      });
      const response = await app(request, { address: incoming.socket.remoteAddress });
      if (!incoming.complete) incoming.resume();
      const headers = Object.fromEntries(response.headers);
      if (secure) {
        headers['strict-transport-security'] = 'max-age=31536000';
        headers['x-content-type-options'] = 'nosniff';
      }
      const cookies = response.headers.getSetCookie();
      if (cookies.length) headers['set-cookie'] = cookies;
      outgoing.writeHead(response.status, headers);
      outgoing.end(request.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
    } catch {
      if (!outgoing.headersSent) outgoing.writeHead(500);
      outgoing.end();
    }
  };
}
