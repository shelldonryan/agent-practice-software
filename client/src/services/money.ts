const priceFormat = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatPrice(priceCents: number) {
  const cents = BigInt(priceCents);
  return priceFormat.formatToParts(cents / 100n)
    .map((part) => part.type === 'fraction' ? String(cents % 100n).padStart(2, '0') : part.value)
    .join('');
}

export function parsePrice(value: string) {
  if (value === '') return null;
  const parts = /^(\d+)(?:[,.](\d{1,2}))?$/.exec(value);
  if (!parts) throw new Error('Informe um preço válido, com até duas casas decimais.');
  const cents = BigInt(parts[1]) * 100n + BigInt((parts[2] ?? '').padEnd(2, '0'));
  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Informe um preço menor.');
  return Number(cents);
}
