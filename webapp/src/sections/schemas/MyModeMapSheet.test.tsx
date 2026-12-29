// @vitest-environment jsdom
// Лист «Карта режимов» (#906, срез F4): шапка — SheetHead.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MyModeMapSheet } from './ModeMapBanner';

vi.mock('../../hooks/useHistorySheet', () => ({
  useHistorySheet: (onClose: () => void) => onClose,
}));

afterEach(cleanup);

describe('MyModeMapSheet', () => {
  it('шапка: «Назад» закрывает лист, заголовок — h2', () => {
    const onClose = vi.fn();
    render(<MyModeMapSheet onClose={onClose} />);
    const back = screen.getByRole('button', { name: /Назад/ });
    expect(back.classList.contains('ds-back')).toBe(true);
    expect(back.closest('.cfs-head--page')).toBeTruthy();
    const h = screen.getByRole('heading', { level: 2, name: /Графические\sкарты/ });
    expect(h.classList.contains('cfs-title')).toBe(true);
    back.click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
