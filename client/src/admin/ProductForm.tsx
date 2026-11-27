import { useRef, useState, type FormEvent } from 'react';
import { ApiError, editProduct, errorMessage, saveDraft, type AdminProduct, type ProductInput } from '../services/adminClient';
import { parsePrice, priceFieldValue } from '../services/money';

type Props = {
  initial?: AdminProduct;
  onSaved: (product: AdminProduct) => void;
  onBack: () => void;
  onUnauthorized: () => void;
};

export default function ProductForm({ initial, onSaved, onBack, onUnauthorized }: Props) {
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(false);
  const [pending, setPending] = useState(false);
  const attempt = useRef<{ key: string; payload: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    setRetry(false);
    const fields = new FormData(event.currentTarget);
    const text = (field: string) => String(fields.get(field)).trim();
    let input: ProductInput;
    try {
      input = {
        name: text('name'),
        description: text('description'),
        priceCents: parsePrice(text('price')),
        imageUrl: text('image') || null,
      };
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Confira os campos do produto.');
      return;
    }

    setPending(true);
    try {
      if (initial) {
        const fields = Object.keys(input) as Array<keyof ProductInput>;
        const changes = Object.fromEntries(
          fields.filter((field) => input[field] !== initial[field]).map((field) => [field, input[field]]),
        );
        if (Object.keys(changes).length === 0) {
          setError('Altere pelo menos um campo para salvar.');
          return;
        }
        onSaved(await editProduct(initial.id, changes));
      } else {
        const payload = JSON.stringify(input);
        if (attempt.current?.payload !== payload) attempt.current = { key: crypto.randomUUID(), payload };
        onSaved(await saveDraft(input, attempt.current.key));
      }
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) onUnauthorized();
      else {
        setError(errorMessage(failure));
        setRetry(!(failure instanceof ApiError) || failure.status === 0 || failure.status >= 500);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-labelledby="form-title">
      <h2 id="form-title">{initial ? 'Editar produto' : 'Novo produto'}</h2>
      <form className="admin-form" aria-labelledby="form-title" onSubmit={submit}>
        <fieldset disabled={pending}>
          <label>Nome<input name="name" defaultValue={initial?.name} required /></label>
          <label>Descrição<textarea name="description" defaultValue={initial?.description} rows={4} required /></label>
          <label>Preço em reais (opcional)<input name="price" inputMode="decimal" defaultValue={priceFieldValue(initial?.priceCents ?? null)} /></label>
          <label>Imagem (opcional)<input name="image" inputMode="url" defaultValue={initial?.imageUrl ?? ''} /></label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="admin-actions">
          <button className="cta-link" type="submit" disabled={pending}>
            {pending ? 'Salvando…' : retry ? 'Tentar novamente' : initial ? 'Salvar alterações' : 'Salvar rascunho'}
          </button>
          <button className="cta-link" type="button" onClick={onBack} disabled={pending}>Voltar</button>
        </div>
      </form>
    </section>
  );
}
