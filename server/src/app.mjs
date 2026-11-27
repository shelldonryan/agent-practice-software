import { adminProducts, publishedProducts } from './catalog.mjs';
import { createAuth, requireAdmin } from './auth.mjs';
import { errorResponse, HttpError, json, pagination, readJson, requireOrigin } from './http.mjs';
import { archiveProduct, createProduct, findProduct, parseProductId, updateProduct } from './products.mjs';

export function createApp(db, {
  origin = 'http://127.0.0.1:5173',
  secureCookies = false,
  now = Date.now,
  expectedHost,
  serveClient,
  logFailure = () => {},
} = {}) {
  const auth = createAuth(db, { now, secureCookies });
  return async (request, context = {}) => {
    const url = new URL(request.url);
    if (expectedHost && request.headers.get('Host') !== expectedHost) {
      return errorResponse(421, 'HOST_MISMATCH', 'Host da requisição diferente da origem configurada.');
    }
    try {
      switch (`${request.method} ${url.pathname}`) {
        case 'GET /api/v1/products':
          return json(publishedProducts(db, pagination(url.searchParams)));
        case 'POST /api/v1/auth/login':
          requireOrigin(request, origin);
          return await auth.login(request, context.address);
        case 'GET /api/v1/auth/session':
          return json(auth.session(request).account);
        case 'POST /api/v1/auth/logout': {
          const session = auth.session(request);
          requireOrigin(request, origin);
          return auth.logout(session);
        }
        case 'GET /api/v1/admin/products':
          requireAdmin(auth.session(request).account);
          return json(adminProducts(db, pagination(url.searchParams)));
        case 'POST /api/v1/admin/products': {
          const { account } = auth.session(request);
          requireAdmin(account);
          requireOrigin(request, origin);
          const input = await readJson(request);
          requireAdmin(auth.session(request).account);
          const key = request.headers.get('Idempotency-Key');
          return json(createProduct(db, input, { accountId: account.id, key, now: now() }), 201);
        }
        default: {
          const productRoute = /^\/api\/v1\/admin\/products\/([^/]+)$/.exec(url.pathname);
          if (productRoute && request.method === 'GET') {
            requireAdmin(auth.session(request).account);
            return json(findProduct(db, parseProductId(productRoute[1])));
          }
          if (productRoute && request.method === 'PATCH') {
            requireAdmin(auth.session(request).account);
            requireOrigin(request, origin);
            const id = parseProductId(productRoute[1]);
            const input = await readJson(request);
            requireAdmin(auth.session(request).account);
            return json(updateProduct(db, id, input));
          }
          if (productRoute && request.method === 'DELETE') {
            requireAdmin(auth.session(request).account);
            requireOrigin(request, origin);
            archiveProduct(db, parseProductId(productRoute[1]));
            return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
          }
          return (await serveClient?.(request, url.pathname)) ?? errorResponse(404, 'NOT_FOUND', 'Rota não encontrada.');
        }
      }
    } catch (error) {
      if (error instanceof HttpError) {
        if (error.status === 429) logFailure({ area: 'auth', status: 429, code: 'TOO_MANY_ATTEMPTS' });
        return errorResponse(error.status, error.code, error.message, error.headers);
      }
      const area = url.pathname.startsWith('/api/v1/auth/') ? 'auth'
        : url.pathname.startsWith('/api/v1/admin/') ? 'admin'
        : url.pathname === '/api/v1/products' ? 'catalog' : 'web';
      logFailure({ area, status: 500, code: 'INTERNAL_ERROR' });
      return errorResponse(500, 'INTERNAL_ERROR', 'Não foi possível atender à consulta.');
    }
  };
}
