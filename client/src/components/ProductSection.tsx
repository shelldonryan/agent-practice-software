import { useEffect, useState } from 'react';
import { fetchCatalog, type Product } from '../services/catalogClient';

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
  const [items, setItems] = useState<Product[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    fetchCatalog(1, controller.signal).then(({ items: products }) => {
      if (controller.signal.aborted) return;
      setItems(products);
      setStatus('ready');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('error');
    });
    return () => controller.abort();
  }, []);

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
      {status === 'ready' && items.length === 0 && <p role="status">Ainda não há produtos publicados.</p>}
      {status === 'error' && <p role="alert">Não foi possível carregar os produtos.</p>}
      {items.length > 0 && <div className="product-grid">
        {items.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>}
    </section>
  );
}
