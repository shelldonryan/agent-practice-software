import { useEffect, useState } from 'react';
import { ApiError, errorMessage, listProducts, type AdminPage } from '../services/adminClient';

export const statusLabel = { draft: 'Rascunho', published: 'Publicado' };

export default function ProductAdmin({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [request, setRequest] = useState({ page: 1 });
  const [products, setProducts] = useState<AdminPage | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    listProducts(request.page, controller.signal).then((data) => {
      if (!controller.signal.aborted) setProducts(data);
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else setError(errorMessage(failure));
    });
    return () => controller.abort();
  }, [request, onUnauthorized]);

  function load(page: number) {
    setProducts(null);
    setError('');
    setRequest({ page });
  }

  return (
    <section aria-labelledby="admin-products-title">
      <h2 id="admin-products-title">Produtos</h2>
      {error && (
        <div className="admin-message">
          <p role="alert">{error}</p>
          <button type="button" className="cta-link" onClick={() => load(request.page)}>Tentar novamente</button>
        </div>
      )}
      {!products && !error && <p role="status">Carregando produtos…</p>}
      {products && products.total === 0 && <p role="status">Ainda não há produtos cadastrados.</p>}
      {products && products.items.length > 0 && (
        <ul className="admin-products">
          {products.items.map((product) => (
            <li key={product.id}>
              <strong>{product.name}</strong>
              <span>{statusLabel[product.status]}</span>
            </li>
          ))}
        </ul>
      )}
      {products && products.total > products.pageSize && (
        <div className="admin-actions" aria-label="Paginação dos produtos">
          <button className="cta-link" type="button" disabled={products.page <= 1} onClick={() => load(products.page - 1)}>Anterior</button>
          <span>Página {products.page} de {Math.ceil(products.total / products.pageSize)}</span>
          <button className="cta-link" type="button" disabled={products.page * products.pageSize >= products.total} onClick={() => load(products.page + 1)}>Próxima</button>
        </div>
      )}
    </section>
  );
}
