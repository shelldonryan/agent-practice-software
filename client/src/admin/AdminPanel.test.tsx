import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import AdminPanel from './AdminPanel';

const account = { id: 1, email: 'admin@example.com', role: 'admin' };
const draft = {
  id: 1, name: 'Manta', description: 'Texto', status: 'draft', priceCents: null,
  imageUrl: null, createdAt: '2026-11-27T15:00:00Z', updatedAt: '2026-11-27T15:00:00Z',
};
const pager = { page: 1, pageSize: 20, total: 1, items: [draft] };
const unauthorized = () => Response.json({ error: { message: 'Sessão inválida' } }, { status: 401 });
const respond = (value: unknown) => Promise.resolve(Response.json(value));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('entra no painel, pagina a lista de produtos e encerra a sessão', async () => {
  const fetchMock = vi.fn((path: string) => {
    if (path.endsWith('/session')) return Promise.resolve(unauthorized());
    if (path.endsWith('/login')) return respond(account);
    if (path.endsWith('/logout')) return Promise.resolve(new Response(null, { status: 204 }));
    if (path.endsWith('page=2')) return respond({ ...pager, page: 2, total: 21, items: [draft] });
    return respond({ ...pager, total: 21, items: [{ ...draft, name: 'Vaso', status: 'published' }] });
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<AdminPanel />);
  fireEvent.change(await screen.findByLabelText('E-mail'), { target: { value: account.email } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'senha-de-teste' } });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
  expect(await screen.findByText('Publicado')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));
  expect(await screen.findByText('Rascunho')).toBeTruthy();
  expect(screen.getByText('Página 2 de 2')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
  expect(await screen.findByRole('form', { name: 'Entrar no painel' })).toBeTruthy();
  expect(screen.queryByText('Manta')).toBeNull();
});

it('mostra acesso negado sem consultar produtos para uma conta sem permissão', async () => {
  const fetchMock = vi.fn(() => respond({ ...account, role: 'viewer' }));
  vi.stubGlobal('fetch', fetchMock);
  render(<AdminPanel />);
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Sua conta não tem acesso administrativo.');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('oferece retentativa na consulta e solicita login se a sessão expirou', async () => {
  const fetchMock = vi.fn()
    .mockImplementationOnce(() => respond(account))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(unauthorized());
  vi.stubGlobal('fetch', fetchMock);
  render(<AdminPanel />);
  expect(await screen.findByText('Falha de comunicação com o servidor.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByRole('form', { name: 'Entrar no painel' })).toBeTruthy();
  expect(screen.getByRole('alert').textContent).toMatch(/sessão expirou/i);
});
