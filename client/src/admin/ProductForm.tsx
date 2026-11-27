import { useRef, useState, type FormEvent } from 'react';
import { ApiError, errorMessage, saveDraft, type AdminProduct, type ProductInput } from '../services/adminClient';
import { parsePrice } from '../services/money';

type Props = {
  onSaved: (product: AdminProduct) => void;
  onBack: () => void;
  onUnauthorized: () => void;
};

export default function ProductForm({ onSaved, onBack, onUnauthorized }: Props) {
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
      const payload = JSON.stringify(input);
      if (attempt.current?.payload !== payload) attempt.current = { key: crypto.randomUUID(), payload };
      onSaved(await saveDraft(input, attempt.current.key));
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
      <h2 id="form-title">Novo produto</h2>
      <form className="admin-form" aria-labelledby="form-title" onSubmit={submit}>
        <fieldset disabled={pending}>
          <label>Nome<input name="name" required /></label>
          <label>Descrição<textarea name="description" rows={4} required /></label>
          <label>Preço em reais (opcional)<input name="price" inputMode="decimal" /></label>
          <label>Imagem (opcional)<input name="image" inputMode="url" /></label>
        </fieldset>
        {error && <p role="alert">{error}</p>}
        <div className="admin-actions">
          <button className="cta-link" type="submit" disabled={pending}>
            {pending ? 'Salvando…' : retry ? 'Tentar novamente' : 'Salvar rascunho'}
          </button>
          <button className="cta-link" type="button" onClick={onBack} disabled={pending}>Voltar</button>
        </div>
      </form>
    </section>
  );
}
