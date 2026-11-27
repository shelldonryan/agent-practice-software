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
    expect(cards).toHaveLength(3);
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
