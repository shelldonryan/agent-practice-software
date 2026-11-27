import { useEffect, useRef, useState } from 'react';
import { ApiError, archiveProduct, canRetry, editProduct, errorMessage, getProduct, type AdminProduct } from '../services/adminClient';
import { formatPrice } from '../services/money';

export const statusLabel = { draft: 'Rascunho', published: 'Publicado' };
const formatDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' });
type Visibility = AdminProduct['status'];

type Props = {
  id: number;
  notice: string;
  onBack: () => void;
  onEdit: (product: AdminProduct) => void;
  onArchived: () => void;
  onUnauthorized: () => void;
};

export default function ProductDetail({ id, notice, onBack, onEdit, onArchived, onUnauthorized }: Props) {
  const [attempt, setAttempt] = useState(0);
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [changeNotice, setChangeNotice] = useState('');
  const [changeError, setChangeError] = useState('');
  const [retryStatus, setRetryStatus] = useState<Visibility | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState('');
  const archiveTrigger = useRef<HTMLButtonElement>(null);
  const archiveHeading = useRef<HTMLHeadingElement>(null);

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

  useEffect(() => {
    if (confirming) archiveHeading.current?.focus();
  }, [confirming]);

  async function updateVisibility(status: Visibility) {
    if (pending) return;
    setPending(true);
    setChangeNotice('');
    setChangeError('');
    setRetryStatus(null);
    try {
      setProduct(await editProduct(id, { status }));
      setChangeNotice(status === 'published' ? 'Produto publicado.' : 'Produto voltou a rascunho.');
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else {
        setChangeError(errorMessage(failure));
        if (canRetry(failure)) setRetryStatus(status);
      }
    } finally {
      setPending(false);
    }
  }

  async function confirmArchive() {
    if (archiving) return;
    setArchiving(true);
    setArchiveError('');
    try {
      await archiveProduct(id);
      onArchived();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else setArchiveError(errorMessage(failure));
    } finally {
      setArchiving(false);
    }
  }

  return (
    <section aria-labelledby="product-detail-title">
      <button className="cta-link" type="button" onClick={onBack} disabled={archiving}>Voltar aos produtos</button>
      <h2 id="product-detail-title">{product?.name ?? 'Dados do produto'}</h2>
      {(changeNotice || notice) && <p role="status">{changeNotice || notice}</p>}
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
      {changeError && <p role="alert">{changeError}</p>}
      {product && (
        <div className="admin-actions">
          <button className="cta-link" type="button" onClick={() => onEdit(product)} disabled={pending || confirming}>Editar</button>
          <button className="cta-link" type="button" disabled={pending || confirming} onClick={() => {
            const next = product.status === 'draft' ? 'published' : 'draft';
            void updateVisibility(retryStatus ?? next);
          }}>
            {pending ? 'Alterando status…' : retryStatus ? 'Tentar novamente' : product.status === 'draft'
              ? 'Publicar produto' : 'Voltar a rascunho'}
          </button>
          <button className="cta-link" type="button" ref={archiveTrigger} aria-expanded={confirming}
            onClick={() => setConfirming(true)} disabled={pending || archiving}>Arquivar produto</button>
        </div>
      )}
      {confirming && product && (
        <section className="admin-confirmation" aria-labelledby="archive-title">
          <h3 id="archive-title" ref={archiveHeading} tabIndex={-1}>Arquivar {product.name}?</h3>
          <p>O produto sairá do catálogo e da lista ativa.</p>
          {archiveError && <p role="alert">{archiveError}</p>}
          <div className="admin-actions">
            <button className="cta-link" type="button" onClick={confirmArchive} disabled={archiving}>
              {archiving ? 'Arquivando…' : archiveError ? 'Tentar arquivar novamente' : 'Confirmar arquivamento'}
            </button>
            <button className="cta-link" type="button" disabled={archiving} onClick={() => {
              setConfirming(false);
              setArchiveError('');
              archiveTrigger.current?.focus();
            }}>Cancelar</button>
          </div>
        </section>
      )}
    </section>
  );
}
