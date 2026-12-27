// @vitest-environment jsdom
// Потомок с автофокусом (поле записи) ставит фокус раньше трапа: трап его не перебивает,
// а открыватель всё равно получает фокус обратно при закрытии.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { useEffect, useRef } from 'react';
import { useDialogA11y } from './dialogA11y';

afterEach(cleanup);

function Field() {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return <textarea ref={ref} data-testid="field" />;
}

function Sheet() {
  const a11y = useDialogA11y();
  return (
    <div {...a11y}>
      <button type="button">Закрыть</button>
      <Field />
    </div>
  );
}

describe('useDialogA11y — фокус, поставленный потомком', () => {
  it('остаётся на поле, а закрытие возвращает его открывателю', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { getByTestId, unmount } = render(<Sheet />);
    expect(document.activeElement).toBe(getByTestId('field'));
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('первая кнопка получает фокус без прокрутки: длинный лист открывается с начала', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const Long = () => (
      <div {...useDialogA11y()}>
        <p>Длинный текст</p>
        <button type="button">Понятно</button>
      </div>
    );
    const { getByText } = render(<Long />);
    expect(document.activeElement).toBe(getByText('Понятно'));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });
});
