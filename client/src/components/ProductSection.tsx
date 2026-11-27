import { useEffect, useState } from 'react';
import { fetchCatalog, type CatalogPage, type Product } from '../services/catalogClient';

const priceFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatPrice(priceCents: number) {
  const cents = BigInt(priceCents);
  return priceFormat.formatToParts(cents / 100n)
    .map((part) => part.type === 'fraction' ? String(cents % 100n).padStart(2, '0') : part.value)
    .join('');
}

function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <div className="product-image">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name} />
          : <p className="product-placeholder">Imagem indisponível</p>}
      </div>
      <h3>{product.name}</h3>
      <p>{product.description}</p>
      {product.priceCents !== null && <p className="product-price">{formatPrice(product.priceCents)}</p>}
    </article>
  );
}

export default function ProductSection() {
  const [request, setRequest] = useState({ page: 1 });
  const [catalog, setCatalog] = useState<CatalogPage>({ items: [], page: 0, pageSize: 20, total: 0 });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog(request.page, controller.signal).then((response) => {
      if (controller.signal.aborted) return;
      setCatalog((previous) => {
        if (response.page === 1) return response;
        const products = new Map(previous.items.map((item) => [item.id, item]));
        for (const item of response.items) products.set(item.id, item);
        return { ...response, items: [...products.values()] };
      });
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, [request]);

  function load(page: number) {
    setStatus('loading');
    setRequest({ page });
  }

  const hasMore = catalog.page * catalog.pageSize < catalog.total;

  return (
    <section id="produtos" className="products shell" aria-labelledby="products-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow"><span /> ESCOLHAS COM CARINHO</p>
          <h2 id="products-title">Peças para viver <em>com calma.</em></h2>
        </div>
        <p>Uma pequena seleção de objetos pensados para fazer parte das suas histórias.</p>
      </div>
      {status === 'loading' && <p role="status">Carregando produtos…</p>}
      {status === 'ready' && catalog.items.length === 0 && <p role="status">Ainda não há produtos publicados.</p>}
      {catalog.items.length > 0 && <div className="product-grid">
        {catalog.items.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>}
      {status === 'error' && (
        <div className="catalog-action">
          <p role="alert">Não foi possível carregar os produtos.</p>
          <button className="cta-link" type="button" onClick={() => load(request.page)}>Tentar novamente</button>
        </div>
      )}
      {status !== 'error' && hasMore && (
        <div className="catalog-action">
          <button className="cta-link" type="button" disabled={status === 'loading'} onClick={() => load(catalog.page + 1)}>
            Mostrar mais produtos
          </button>
        </div>
      )}
    </section>
  );
}
