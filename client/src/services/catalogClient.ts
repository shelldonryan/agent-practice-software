export type Product = {
  id: number;
  name: string;
  description: string;
  priceCents: number | null;
  imageUrl: string | null;
};

export type CatalogPage = {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
};

function isProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) return false;
  const product = value as Partial<Product>;
  return typeof product.id === 'number' && Number.isSafeInteger(product.id)
    && typeof product.name === 'string' && typeof product.description === 'string'
    && (product.priceCents === null || (typeof product.priceCents === 'number' && Number.isSafeInteger(product.priceCents) && product.priceCents >= 0))
    && (product.imageUrl === null || typeof product.imageUrl === 'string');
}

export async function fetchCatalog(page: number, signal: AbortSignal): Promise<CatalogPage> {
  const response = await fetch(`/api/v1/products?page=${page}`, { signal });
  if (!response.ok) throw new Error('Falha ao consultar produtos.');
  const data = await response.json() as Partial<CatalogPage> | null;
  if (!data || data.page !== page || !Number.isSafeInteger(data.pageSize) || (data.pageSize ?? 0) < 1
    || !Number.isSafeInteger(data.total) || (data.total ?? -1) < 0
    || !Array.isArray(data.items) || !data.items.every(isProduct)) {
    throw new Error('Resposta do catálogo inválida.');
  }
  return data as CatalogPage;
}
