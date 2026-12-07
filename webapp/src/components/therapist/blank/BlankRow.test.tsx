// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { BlankRow } from './BlankRow';

afterEach(cleanup);

describe('BlankRow', () => {
  it('с onClick строка — кнопка, клик зовёт обработчик', () => {
    const onClick = vi.fn();
    render(<BlankRow title="Схемы" onClick={onClick} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('без onClick кнопки нет', () => {
    render(<BlankRow title="План" />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('right, sub и lead рисуются только когда заданы', () => {
    const { container, rerender } = render(<BlankRow title="Т" />);
    expect(container.querySelector('.tcp-row-r, .tcp-row-sub, .tcp-row-lead')).toBeNull();
    expect(container.querySelector('.tcp-row--nolead')).not.toBeNull();
    rerender(<BlankRow title="Т" sub="подпись" right="5" lead={<i>знак</i>} />);
    expect(screen.getByText('подпись').className).toBe('tcp-row-sub');
    expect(screen.getByText('5').className).toContain('tcp-row-r');
    expect(container.querySelector('.tcp-row-lead')).not.toBeNull();
    expect(container.querySelector('.tcp-row--nolead')).toBeNull();
  });

  it('att красит правое значение, done бледнит строку', () => {
    const { container } = render(<BlankRow title="Т" right="вчера" att done />);
    expect(screen.getByText('вчера').className).toContain('is-att');
    expect(container.querySelector('.tcp-row')?.className).toContain('is-done');
  });

  it('actions — отдельная ячейка после правого значения', () => {
    const { container } = render(<BlankRow title="Т" right="до 8 дек" actions={<button type="button">Готово</button>} />);
    expect(container.querySelector('.tcp-row--acts > .tcp-row-r + .tcp-row-acts button')?.textContent).toBe('Готово');
  });
});
