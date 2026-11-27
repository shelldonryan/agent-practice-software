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
