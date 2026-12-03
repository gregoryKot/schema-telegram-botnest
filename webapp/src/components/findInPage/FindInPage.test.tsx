// @vitest-environment jsdom
// Полоса найденного: ждёт лист после запроса, листает совпадения, уходит вместе с листом.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FindInPage } from './FindInPage';
import { requestFind } from './findRequest';
import { FIND_WAIT_MS } from './useFindRequest';

const openSheet = (html: string) => {
  const sheet = document.createElement('div');
  sheet.setAttribute('role', 'dialog');
  sheet.innerHTML = html;
  document.body.append(sheet);
  return sheet;
};

beforeEach(() => {
  vi.useFakeTimers();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('FindInPage', () => {
  it('лист открылся после запроса — «1 из 2», стрелки по кругу, закрытие листа убирает полосу', async () => {
    render(<FindInPage />);
    act(() => { requestFind('критик'); });
    const sheet = openSheet('<p>Карающий Критик</p><p>Критик молчит</p>');
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(screen.getByRole('status').textContent).toContain('1 из 2');
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Следующее совпадение' }));
    expect(screen.getByRole('status').textContent).toContain('2 из 2');
    fireEvent.click(screen.getByRole('button', { name: 'Следующее совпадение' }));
    expect(screen.getByRole('status').textContent).toContain('1 из 2');
    await act(async () => { sheet.remove(); });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('лист, открытый до запроса, не в счёт; в новом нет совпадений — полосы нет', async () => {
    openSheet('<p>Критик</p>');
    render(<FindInPage />);
    act(() => { requestFind('критик'); });
    openSheet('<p>Другой текст</p>');
    await act(async () => { vi.advanceTimersByTime(FIND_WAIT_MS + 500); });
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('одно совпадение — без стрелок, крестик убирает полосу', async () => {
    render(<FindInPage />);
    act(() => { requestFind('критик'); });
    openSheet('<p>Критик</p>');
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(screen.queryByRole('button', { name: 'Следующее совпадение' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Убрать подсветку' }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});
