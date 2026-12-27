// @vitest-environment jsdom
// Длинный текст терапевта свёрнут: короткий — без кнопки, длинный раскрывается и сворачивается на месте.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { FoldText, FOLD_FROM } from './FoldText';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('FoldText', () => {
  it('до порога — текст как есть, кнопки нет', () => {
    render(<FoldText length={FOLD_FROM} what="задание">коротко</FoldText>);
    expect(screen.getByText('коротко')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('длиннее порога — свёрнут; «Показать целиком» раскрывает, «Свернуть» возвращает', () => {
    const { container } = render(<FoldText length={FOLD_FROM + 1} what="задание">длинно</FoldText>);
    expect(container.querySelector('.ft--closed')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Показать целиком: задание' }));
    expect(container.querySelector('.ft--closed')).toBeNull();
    const less = screen.getByRole('button', { name: 'Свернуть: задание' });
    expect(less.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(less);
    expect(container.querySelector('.ft--closed')).toBeTruthy();
  });

  it.each([[300, 100, true], [100, 100, false]])('высота текста %i в окне %i: кнопка нужна — %s', (full, box, needed) => {
    vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(full);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(box);
    render(<FoldText length={FOLD_FROM + 1} what="задание">длинно</FoldText>);
    expect(screen.queryByRole('button') !== null).toBe(needed);
  });
});
