// @vitest-environment jsdom
// Полоса найденного: ждёт лист после запроса, оставляет его сверху до кнопки, листает совпадения, уходит вместе с листом.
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
  it('лист остаётся сверху; «К совпадению» — «1 из 2», стрелки по кругу, закрытие листа убирает полосу', async () => {
    render(<FindInPage />);
    act(() => { requestFind('критик'); });
    const sheet = openSheet('<p>Карающий Критик</p><p>Критик молчит</p>');
    await act(async () => { vi.advanceTimersByTime(300); });
    expect(screen.getByRole('status').textContent).toContain('найдено: 2');
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Следующее совпадение' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'К совпадению' }));
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('1 из 2');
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

  it('«К совпадению» минует заголовок: он и так перед глазами', async () => {
    render(<FindInPage />);
    act(() => { requestFind('стыд'); });
    openSheet('<h2>Стыд</h2><p>Главное чувство — стыд</p>');
    await act(async () => { vi.advanceTimersByTime(300); });
    fireEvent.click(screen.getByRole('button', { name: 'К совпадению' }));
    expect(screen.getByRole('status').textContent).toContain('2 из 2');
  });

  it('статья прокручивается к совпадению сразу', async () => {
    render(<FindInPage />);
    act(() => { requestFind('критик'); });
    const article = document.createElement('article');
    article.className = 'art-page--read';
    article.innerHTML = '<p>Карающий Критик</p>';
    document.body.append(article);
    await act(async () => { vi.advanceTimersByTime(300); });
    await act(async () => { vi.advanceTimersByTime(100); });
    expect(screen.getByRole('status').textContent).toContain('1 из 1');
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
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
