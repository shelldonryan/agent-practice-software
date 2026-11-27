import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
const samplePage = {
  page: 1, pageSize: 20, total: 2,
  items: [
    { id: 3, name: 'Vaso', description: 'Terracota', priceCents: 2490, imageUrl: '/images/vaso.svg' },
    { id: 1, name: 'Manta', description: 'Textura macia', priceCents: null, imageUrl: null },
  ],
};

const pageResponse = (data: unknown) => Promise.resolve(Response.json(data));

beforeEach(() => vi.stubGlobal('fetch', vi.fn(() => pageResponse(samplePage))));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe('apresentação da loja', () => {
  it('apresenta a identidade, a proposta e uma imagem com descrição', () => {
    render(<App />);
    expect(screen.getByRole('banner').textContent).toContain('aurora');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('beleza');
    expect(screen.getByText(/Objetos para casa/)).toBeTruthy();
    expect(screen.getByRole('img', { name: /canto acolhedor/ })).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
  });
});

describe('catálogo público', () => {
  it('carrega produtos da API e acomoda preço e imagem ausentes', async () => {
    render(<App />);
    const section = screen.getByRole('region', { name: /peças para viver/i });
    expect(within(section).getByRole('status').textContent).toMatch(/Carregando/);

    const cards = await within(section).findAllByRole('article');
    expect(cards.map((card) => within(card).getByRole('heading', { level: 3 }).textContent))
      .toEqual(['Vaso', 'Manta']);
    expect(within(cards[0]).getByRole('img', { name: 'Vaso' }).getAttribute('src')).toBe('/images/vaso.svg');
    expect(within(cards[0]).getByText('Terracota')).toBeTruthy();
    expect(within(cards[0]).getByText(/R\$\s?24,90/)).toBeTruthy();
    expect(within(cards[1]).getByText('Imagem indisponível')).toBeTruthy();
    expect(within(cards[1]).queryByText(/R\$/)).toBeNull();
    expect(fetch).toHaveBeenCalledWith('/api/v1/products?page=1', expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });

  it('comunica uma primeira página vazia', async () => {
    vi.mocked(fetch).mockImplementation(() => pageResponse({ ...samplePage, items: [], total: 0 }));
    render(<App />);
    expect(await screen.findByText('Ainda não há produtos publicados.')).toBeTruthy();
    expect(screen.queryByRole('article')).toBeNull();
  });

  it('mantém produtos visíveis, repete uma página que falhou e remove a ação no fim', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValueOnce(Response.json({ ...samplePage, items: [samplePage.items[0]], pageSize: 1 }));
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 500 }));
    fetchMock.mockResolvedValueOnce(Response.json({ ...samplePage, items: [samplePage.items[1]], page: 2, pageSize: 1 }));
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Mostrar mais produtos' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Vaso' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await screen.findByRole('heading', { name: 'Manta' });
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Mostrar mais produtos' })).toBeNull();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/products?page=1', '/api/v1/products?page=2', '/api/v1/products?page=2',
    ]);
  });

  it('permite recuperar uma resposta inicial malformada', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json({ items: null }));
    render(<App />);
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('heading', { name: 'Vaso' })).toBeTruthy();
  });
});

describe('navegação e informações da loja', () => {
  it('leva à seção de produtos a partir das chamadas inicial e final', () => {
    render(<App />);
    const hero = screen.getByRole('region', { name: /a beleza mora/i });
    const closing = screen.getByRole('region', { name: /seu cantinho/i });
    const products = screen.getByRole('region', { name: /peças para viver/i });

    expect(products.id).toBe('produtos');
    expect(within(hero).getByRole('link', { name: 'Ver produtos' }).getAttribute('href')).toBe('#produtos');
    expect(within(closing).getByRole('link', { name: 'Conhecer os produtos' }).getAttribute('href')).toBe('#produtos');
  });

  it('aponta cada controle para uma seção existente e apresenta as informações finais', () => {
    render(<App />);
    const destinations = [
      ['Produtos', 'produtos'],
      ['Sobre', 'sobre'],
      ['Contato', 'contato'],
      ['Casa Aurora, início', 'inicio'],
      ['Casa Aurora, voltar ao início', 'inicio'],
    ] as const;
    for (const [name, id] of destinations) {
      const link = screen.getByRole('link', { name });
      expect(link.getAttribute('href')).toBe(`#${id}`);
      expect(document.getElementById(id)).toBeTruthy();
    }
    expect(screen.getByRole('region', { name: /mais afeto/i }).textContent).toMatch(/Beleza no simples/);
    expect(screen.getByRole('contentinfo').textContent).toContain('Conteúdo ilustrativo');
  });
});
