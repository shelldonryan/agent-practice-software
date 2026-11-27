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

it('anuncia carregamento e lista vazia ao consultar produtos', async () => {
  let finish: (response: Response) => void = () => {};
  const pendingList = new Promise<Response>((resolve) => { finish = resolve; });
  vi.stubGlobal('fetch', vi.fn((path: string) => path.endsWith('/session') ? respond(account) : pendingList));
  render(<AdminPanel />);
  expect(await screen.findByText('Carregando produtos…')).toBeTruthy();
  finish(Response.json({ ...pager, total: 0, items: [] }));
  expect(await screen.findByText('Ainda não há produtos cadastrados.')).toBeTruthy();
});

it('cadastra um rascunho, repete a mesma chave se a resposta falhar e mostra seus dados', async () => {
  const product = { ...draft, id: 8, name: 'Luminária', description: 'Luz de leitura', priceCents: 1250 };
  const postKeys: Array<string | null> = [];
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    if (path.endsWith('/session')) return respond(account);
    if (path.endsWith('/products/8')) return respond(product);
    if (init?.method === 'POST') {
      postKeys.push(new Headers(init.headers).get('Idempotency-Key'));
      expect(JSON.parse(String(init.body))).toEqual({
        name: 'Luminária', description: 'Luz de leitura', priceCents: 1250, imageUrl: null,
      });
      if (postKeys.length === 1) return Promise.reject(new Error('conexão perdida'));
      return respond(product);
    }
    return respond(pager);
  }));
  render(<AdminPanel />);
  fireEvent.click(await screen.findByRole('button', { name: 'Novo produto' }));
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Luminária' } });
  fireEvent.change(screen.getByLabelText('Descrição'), { target: { value: 'Luz de leitura' } });
  fireEvent.change(screen.getByLabelText(/Preço em reais/), { target: { value: '12,50' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByRole('heading', { name: 'Luminária' })).toBeTruthy();
  expect(screen.getByText('Rascunho criado.')).toBeTruthy();
  expect(screen.getByText(/R\$\s?12,50/)).toBeTruthy();
  expect(postKeys[0]).toBeTruthy();
  expect(postKeys).toEqual([postKeys[0], postKeys[0]]);
});

it('edita somente os campos modificados e oferece retentativa quando falha', async () => {
  let product = { ...draft, imageUrl: 'https://example.com/vaso.jpg' as string | null };
  const patches: unknown[] = [];
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    if (path.endsWith('/session')) return respond(account);
    if (init?.method === 'PATCH') {
      const patch = JSON.parse(String(init.body));
      patches.push(patch);
      if (patches.length === 1) return Promise.resolve(new Response(null, { status: 500 }));
      product = { ...product, ...patch };
      return respond(product);
    }
    if (path.endsWith('/products/1')) return respond(product);
    return respond(pager);
  }));
  render(<AdminPanel />);
  fireEvent.click(await screen.findByRole('button', { name: 'Manta' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Editar' }));
  expect(screen.getByLabelText('Nome')).toHaveProperty('value', 'Manta');
  fireEvent.change(screen.getByLabelText('Descrição'), { target: { value: 'Descrição atualizada' } });
  fireEvent.change(screen.getByLabelText(/Imagem/), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByText('Descrição atualizada')).toBeTruthy();
  expect(screen.getByText('Alterações salvas.')).toBeTruthy();
  expect(screen.getByText('Sem imagem')).toBeTruthy();
  expect(patches).toEqual([
    { description: 'Descrição atualizada', imageUrl: null },
    { description: 'Descrição atualizada', imageUrl: null },
  ]);
});

it('publica e volta a rascunho, repetindo o mesmo status após falha de resposta', async () => {
  let product = { ...draft };
  const statuses: string[] = [];
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    if (path.endsWith('/session')) return respond(account);
    if (init?.method === 'PATCH') {
      const { status } = JSON.parse(String(init.body));
      statuses.push(status);
      product = { ...product, status };
      if (statuses.length === 1) return Promise.reject(new Error('resposta perdida'));
      return respond(product);
    }
    if (path.endsWith('/products/1')) return respond(product);
    return respond(pager);
  }));
  render(<AdminPanel />);
  fireEvent.click(await screen.findByRole('button', { name: 'Manta' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Publicar produto' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByText('Produto publicado.')).toBeTruthy();
  expect(screen.getByText('Publicado')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Voltar a rascunho' }));
  expect(await screen.findByText('Produto voltou a rascunho.')).toBeTruthy();
  expect(screen.getByText('Rascunho')).toBeTruthy();
  expect(statuses).toEqual(['published', 'published', 'draft']);
});

it('pede confirmação para arquivar e permite cancelar e repetir uma falha', async () => {
  let attempts = 0;
  const fetchMock = vi.fn((path: string, init?: RequestInit) => {
    if (path.endsWith('/session')) return respond(account);
    if (init?.method === 'DELETE') {
      attempts += 1;
      expect(path).toBe('/api/v1/admin/products/1');
      if (attempts === 1) return Promise.reject(new Error('offline'));
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (path.endsWith('/products/1')) return respond(draft);
    return respond(attempts > 1 ? { ...pager, total: 0, items: [] } : pager);
  });
  vi.stubGlobal('fetch', fetchMock);
  render(<AdminPanel />);
  fireEvent.click(await screen.findByRole('button', { name: 'Manta' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Arquivar produto' }));
  expect(screen.getByRole('heading', { name: 'Arquivar Manta?' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  expect(attempts).toBe(0);
  expect(screen.queryByRole('button', { name: 'Confirmar arquivamento' })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Arquivar produto' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar arquivamento' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Arquivar Manta?' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Tentar arquivar novamente' }));
  expect(await screen.findByText('Produto arquivado.')).toBeTruthy();
  expect(await screen.findByText('Ainda não há produtos cadastrados.')).toBeTruthy();
  expect(attempts).toBe(2);
});
