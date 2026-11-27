import { useEffect, useState } from 'react';
import { ApiError, errorMessage, getProduct, type AdminProduct } from '../services/adminClient';
import { formatPrice } from '../services/money';

export const statusLabel = { draft: 'Rascunho', published: 'Publicado' };
const formatDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' });

type Props = {
  id: number;
  notice: string;
  onBack: () => void;
  onEdit: (product: AdminProduct) => void;
  onUnauthorized: () => void;
};

export default function ProductDetail({ id, notice, onBack, onEdit, onUnauthorized }: Props) {
  const [attempt, setAttempt] = useState(0);
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getProduct(id, controller.signal).then((data) => {
      if (!controller.signal.aborted) setProduct(data);
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else setError(errorMessage(failure));
    });
    return () => controller.abort();
  }, [id, attempt, onUnauthorized]);

  return (
    <section aria-labelledby="product-detail-title">
      <button className="cta-link" type="button" onClick={onBack}>Voltar aos produtos</button>
      <h2 id="product-detail-title">{product?.name ?? 'Dados do produto'}</h2>
      {notice && <p role="status">{notice}</p>}
      {!product && !error && <p role="status">Carregando dados…</p>}
      {error && (
        <div className="admin-message">
          <p role="alert">{error}</p>
          <button className="cta-link" type="button" onClick={() => {
            setError('');
            setAttempt((value) => value + 1);
          }}>Tentar novamente</button>
        </div>
      )}
      {product && <dl className="admin-product-details">
        <dt>Status</dt>
        <dd>{statusLabel[product.status]}</dd>
        <dt>Descrição</dt>
        <dd>{product.description}</dd>
        <dt>Preço</dt>
        <dd>{product.priceCents === null ? 'Sem preço' : formatPrice(product.priceCents)}</dd>
        <dt>Imagem</dt>
        <dd>{product.imageUrl ?? 'Sem imagem'}</dd>
        <dt>Criado em (UTC)</dt>
        <dd><time dateTime={product.createdAt}>{formatDate.format(new Date(product.createdAt))}</time></dd>
        <dt>Atualizado em (UTC)</dt>
        <dd><time dateTime={product.updatedAt}>{formatDate.format(new Date(product.updatedAt))}</time></dd>
      </dl>}
      {product && <button className="cta-link" type="button" onClick={() => onEdit(product)}>Editar</button>}
    </section>
  );
}
