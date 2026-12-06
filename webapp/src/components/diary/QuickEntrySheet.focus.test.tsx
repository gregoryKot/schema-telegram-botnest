// @vitest-environment jsdom
// Лист записи дневника держит фокус: Tab с последней кнопки не уходит в фон,
// закрытие возвращает фокус на «Записать», открывшую лист.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useState } from 'react';
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QuickEntrySheet } from './QuickEntrySheet';

vi.mock('../../sections/schemas/usePatternLayer', () => ({
  usePatternLayer: () => ({ layer: null, openPattern: vi.fn() }),
}));
vi.mock('../../api', () => ({
  api: {
    trackEvent: vi.fn(),
    getProfile: vi.fn().mockResolvedValue({ ysq: { activeSchemaIds: [] } }),
  },
}));

afterEach(cleanup);

function Page() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Записать
      </button>
      <button type="button">Фон</button>
      {open && <QuickEntrySheet onClose={() => setOpen(false)} />}
    </>
  );
}

function openSheet() {
  render(
    <MemoryRouter initialEntries={['/diary']}>
      <Page />
    </MemoryRouter>,
  );
  const opener = screen.getByRole('button', { name: 'Записать' });
  opener.focus();
  fireEvent.click(opener);
  return { opener, sheet: screen.getByRole('dialog', { name: 'Дневник' }) };
}

const tab = (shiftKey = false) =>
  fireEvent.keyDown(document, { key: 'Tab', shiftKey });

describe('QuickEntrySheet — фокус', () => {
  it('при открытии фокус в поле записи', () => {
    openSheet();
    expect(document.activeElement).toBe(
      screen.getByPlaceholderText(/Можно одним предложением/),
    );
  });

  it('Tab с последнего элемента листа возвращает на первый, Shift+Tab с первого — на последний', () => {
    const { sheet } = openSheet();
    const items = Array.from(
      sheet.querySelectorAll<HTMLElement>(
        'button:not([disabled]), textarea, input:not([disabled]), a[href]',
      ),
    );
    const first = items[0];
    const last = items[items.length - 1];
    last.focus();
    tab();
    expect(document.activeElement).toBe(first);
    tab(true);
    expect(document.activeElement).toBe(last);
    expect(sheet.contains(document.activeElement)).toBe(true);
  });

  it('«Закрыть» возвращает фокус на открыватель', () => {
    const { opener } = openSheet();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    });
    expect(screen.queryByRole('dialog', { name: 'Дневник' })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('Escape закрывает лист и возвращает фокус на открыватель', () => {
    const { opener } = openSheet();
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });
    expect(screen.queryByRole('dialog', { name: 'Дневник' })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });
});
