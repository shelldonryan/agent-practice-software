import { render, screen, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import App from './App';
afterEach(cleanup);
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

describe('produtos de exemplo', () => {
  it('mostra três produtos com imagem, nome e descrição, sem preços', () => {
    render(<App />);
    const section = screen.getByRole('region', { name: /peças para viver/i });
    const cards = section.querySelectorAll('article');
    expect(cards.length).toBeGreaterThanOrEqual(3);
    for (const card of cards) {
      expect(card.querySelector('h3')?.textContent).toBeTruthy();
      expect(card.querySelector('p')?.textContent).toBeTruthy();
      expect(card.querySelector('img')?.getAttribute('alt')).toBeTruthy();
    }
    expect(section.textContent).not.toMatch(/R\$|\d+[,.]\d{2}/);
    expect(screen.getByRole('link', { name: 'Produtos' }).getAttribute('href')).toBe('#produtos');
    expect(section.id).toBe('produtos');
  });
});

describe('navegação e informações da loja', () => {
  it('aponta cada controle para uma seção existente e apresenta as informações finais', () => {
    render(<App />);
    for (const [name, id] of [['Produtos', 'produtos'], ['Sobre', 'sobre'], ['Contato', 'contato'], ['Conhecer os produtos', 'produtos']] as const) {
      const link = screen.getByRole('link', { name });
      expect(link.getAttribute('href')).toBe(`#${id}`);
      expect(document.getElementById(id)).toBeTruthy();
    }
    expect(screen.getByRole('region', { name: /mais afeto/i }).textContent).toMatch(/Beleza no simples/);
    expect(screen.getByRole('contentinfo').textContent).toContain('Conteúdo ilustrativo');
  });
});
