import { publishedProducts } from './catalog.mjs';
import { errorResponse, HttpError, json, pagination } from './http.mjs';

export function createApp(db) {
  return (request) => {
    try {
      const url = new URL(request.url);
      if (request.method === 'GET' && url.pathname === '/api/v1/products') {
        return json(publishedProducts(db, pagination(url.searchParams)));
      }
      return errorResponse(404, 'NOT_FOUND', 'Rota não encontrada.');
    } catch (error) {
      if (error instanceof HttpError) return errorResponse(error.status, error.code, error.message);
      return errorResponse(500, 'INTERNAL_ERROR', 'Não foi possível atender à consulta.');
    }
  };
}
