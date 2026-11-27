import type { Product } from './catalogClient';

export type Account = { id: number; email: string; role: 'admin' | 'viewer' };
export type AdminProduct = Product & {
  status: 'draft' | 'published';
  createdAt: string;
  updatedAt: string;
};
export type AdminPage = { items: AdminProduct[]; page: number; pageSize: number; total: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/v1' + path, options);
  } catch {
    throw new ApiError(0, 'Falha de comunicação com o servidor.');
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const message = payload?.error?.message;
    throw new ApiError(response.status, typeof message === 'string' ? message : 'Não foi possível concluir a operação.');
  }
  return response.status === 204 ? undefined as T : response.json();
}

export const getSession = (signal: AbortSignal) => api<Account>('/auth/session', { signal });
export const login = (email: string, password: string) => api<Account>('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
});
export const logout = () => api<void>('/auth/logout', { method: 'POST' });
export const listProducts = (page: number, signal: AbortSignal) =>
  api<AdminPage>(`/admin/products?page=${page}`, { signal });

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Não foi possível concluir a operação.';
}

export function canRetry(error: unknown) {
  return !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
}

export type ProductInput = Pick<Product, 'name' | 'description' | 'priceCents' | 'imageUrl'>;

export const getProduct = (id: number, signal: AbortSignal) =>
  api<AdminProduct>(`/admin/products/${id}`, { signal });
export const saveDraft = (input: ProductInput, key: string) => api<AdminProduct>('/admin/products', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
  body: JSON.stringify(input),
});
export const editProduct = (id: number, input: Partial<ProductInput & Pick<AdminProduct, 'status'>>) => api<AdminProduct>(`/admin/products/${id}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(input),
});
export const archiveProduct = (id: number) => api<void>(`/admin/products/${id}`, { method: 'DELETE' });
