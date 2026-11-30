// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ConceptUnreadableNote } from './ConceptUnreadableNote';

afterEach(cleanup);

describe('ConceptUnreadableNote', () => {
  it('нечитаемые поля → плашка «не читается», не «пусто»', () => {
    render(<ConceptUnreadableNote fields={['goals']} />);
    expect(screen.getByText(/не читается/)).toBeTruthy();
    expect(screen.getByText(/Это не «пусто»/)).toBeTruthy();
  });
  it('всё читается или поля не пришли — ничего не рисует', () => {
    const { container, rerender } = render(<ConceptUnreadableNote fields={[]} />);
    expect(container.firstChild).toBeNull();
    rerender(<ConceptUnreadableNote />);
    expect(container.firstChild).toBeNull();
  });
});
