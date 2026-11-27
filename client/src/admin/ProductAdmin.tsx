import { useEffect, useState } from 'react';
import { ApiError, errorMessage, listProducts, type AdminPage, type AdminProduct } from '../services/adminClient';
import ProductDetail, { statusLabel } from './ProductDetail';
import ProductForm from './ProductForm';

type View = { type: 'list' } | { type: 'new' }
  | { type: 'detail'; id: number; notice: string } | { type: 'edit'; product: AdminProduct };

export default function ProductAdmin({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [request, setRequest] = useState({ page: 1 });
  const [products, setProducts] = useState<AdminPage | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<View>({ type: 'list' });
  const [listNotice, setListNotice] = useState('');

  useEffect(() => {
    if (view.type !== 'list') return;
    const controller = new AbortController();
    listProducts(request.page, controller.signal).then((data) => {
      if (!controller.signal.aborted) setProducts(data);
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else setError(errorMessage(failure));
    });
    return () => controller.abort();
  }, [request, view.type, onUnauthorized]);

  function load(page: number) {
    setProducts(null);
    setError('');
    setRequest({ page });
  }

  function goBack() {
    setListNotice('');
    load(request.page);
    setView({ type: 'list' });
  }

  if (view.type === 'new') {
    return <ProductForm onBack={goBack} onUnauthorized={onUnauthorized} onSaved={(product) => {
      setRequest({ page: 1 });
      setView({ type: 'detail', id: product.id, notice: 'Rascunho criado.' });
    }} />;
  }
  if (view.type === 'detail') {
    return <ProductDetail
      id={view.id} notice={view.notice} onBack={goBack} onUnauthorized={onUnauthorized}
      onEdit={(product) => setView({ type: 'edit', product })}
      onArchived={() => {
        setListNotice('Produto arquivado.');
        load(1);
        setView({ type: 'list' });
      }}
    />;
  }
  if (view.type === 'edit') {
    return <ProductForm
      initial={view.product}
      onBack={() => setView({ type: 'detail', id: view.product.id, notice: '' })}
      onUnauthorized={onUnauthorized}
      onSaved={(product) => setView({ type: 'detail', id: product.id, notice: 'Alterações salvas.' })}
    />;
  }

  return (
    <section aria-labelledby="admin-products-title">
      <h2 id="admin-products-title">Produtos</h2>
      {listNotice && <p role="status">{listNotice}</p>}
      <div className="admin-actions">
        <button className="cta-link" type="button" onClick={() => setView({ type: 'new' })}>Novo produto</button>
      </div>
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
              <button className="cta-link" type="button" onClick={() => setView({ type: 'detail', id: product.id, notice: '' })}>
                {product.name}
              </button>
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
