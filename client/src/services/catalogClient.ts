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

export async function fetchCatalog(page: number, signal: AbortSignal): Promise<CatalogPage> {
  const response = await fetch(`/api/v1/products?page=${page}`, { signal });
  if (!response.ok) throw new Error('Falha ao consultar produtos.');
  return response.json();
}
