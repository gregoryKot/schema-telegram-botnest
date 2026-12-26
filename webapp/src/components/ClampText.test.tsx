// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ClampText } from './ClampText';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const heights = (full: number, shown: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(full);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(shown);
};

describe('ClampText', () => {
  it('текст влез (хвосты букв ниже строки — не обрезка) — кнопки нет', () => {
    heights(46, 40);
    render(<ClampText className="t">Коротко</ClampText>);
    expect(screen.queryByRole('button')).toBeNull();
  });
  it('обрезан — «Читать целиком» раскрывает и сворачивает', () => {
    heights(90, 40);
    render(<ClampText className="t">Очень длинное название</ClampText>);
    fireEvent.click(screen.getByText('Читать целиком'));
    expect(screen.getByText('Очень длинное название').className).toContain('is-open');
    fireEvent.click(screen.getByText('Свернуть'));
    expect(screen.getByText('Читать целиком').getAttribute('aria-expanded')).toBe('false');
  });
});
