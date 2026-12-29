// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { AdminSearchEngines, SiteStats } from '../../../../../shared/src/analytics/searchEngines';
import { SearchEnginesTab } from './SearchEnginesTab';

vi.mock('./analyticsApi', () => ({ analyticsApi: { searchEngines: vi.fn(), crawlers: vi.fn() } }));
import { analyticsApi } from './analyticsApi';
const load = analyticsApi.searchEngines as unknown as ReturnType<typeof vi.fn>;
const loadBots = analyticsApi.crawlers as unknown as ReturnType<typeof vi.fn>;

const site = (over: Partial<SiteStats>): SiteStats => ({
  site: 'schemehappens.ru', indexed: null, crawlErrors: null, shows7: null, clicks7: null, shows28: null, clicks28: null, top: [], ...over,
});
const EMPTY: AdminSearchEngines = { snapshot: null, missingKeys: [], probes: [], probesRanAt: null };

beforeEach(() => {
  load.mockReset();
  loadBots.mockReset().mockResolvedValue({ days: 7, bots: [] });
});
afterEach(cleanup);

describe('SearchEnginesTab', () => {
  it('скелетон, затем сводка, таблица, запросы, индекс и причины пустых ячеек', async () => {
    load.mockResolvedValue({
      ...EMPTY,
      snapshot: {
        fetchedAt: '2026-12-04T04:40:00.000Z',
        sources: [
          { source: 'yandex', status: 'ok', sites: [
            site({ indexed: 1200, crawlErrors: 3, shows7: 50, clicks7: 30, shows28: 200, clicks28: 120, top: [{ query: 'схема-терапия', shows: 40, clicks: 2 }] }),
            site({ site: 'kotlarewski.gr', missing: true, note: 'сайт не добавлен' }),
          ] },
          { source: 'google', status: 'ok', sites: [
            site({ indexed: null, crawlErrors: null, shows7: 10, clicks7: 10, shows28: 40, clicks28: 40, top: [{ query: 'Схема-терапия', shows: 5, clicks: 1 }] }),
          ] },
          { source: 'bing', status: 'error', error: 'HTTP 403', sites: [] },
        ],
      },
    });
    const { container } = render(<SearchEnginesTab adminKey="k" />);
    expect(container.querySelector('.skel')).toBeTruthy();
    expect(await screen.findByText('Из поиска за 7 дней')).toBeTruthy();
    expect(load).toHaveBeenCalledWith('k');
    const text = (container.textContent ?? '').replace(/\u00a0/g, ' ');
    expect(text).toContain('Снимок от 4 декабря, 07:40 (Мск)');
    expect(text).toContain('40переходов на сайты');
    expect(text).toContain('Яндекс 30 · 75%');
    expect(text).toContain('50 показов');
    expect(text).toContain('Яндекс нашёл 3 ошибки обхода на schemehappens.ru');
    expect(text).toContain('не отдаёт');
    expect(text).toContain('схема-терапия45 показов · 3 перех.');
    expect(text).toContain('Google, kotlarewski.gr: сайта нет в аккаунте.');
    expect(text).toContain('Bing: HTTP 403.');
    expect(text).toContain('Яндекс, kotlarewski.gr: сайт не добавлен.');
  });

  it('нет снимка и проб: честные слова вместо плиток «—», подключения «ещё не проверялось»', async () => {
    load.mockResolvedValue(EMPTY);
    const { container } = render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByText('Из поиска за 7 дней')).toBeTruthy();
    const text = container.textContent ?? '';
    expect(text).toContain('— снимок появится после ночного обновления.');
    expect(text).toContain('Данных из поиска пока нет');
    expect(text).toContain('Снимок появится после ночного обновления.');
    expect(text).not.toContain('— / —');
    expect(text).toContain('ещё не проверялось');
  });

  it('сбой подключения — красная плашка с подробностью, остальное строкой', async () => {
    load.mockResolvedValue({
      ...EMPTY,
      probes: [
        { id: 'indexNow', title: 'x', ok: true, detail: 'файл ключа на месте' },
        { id: 'bing-webmaster', title: 'x', ok: false, detail: 'HTTP 401' },
      ],
      probesRanAt: Date.parse('2026-12-05T06:15:00Z'),
    });
    render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByText('Bing Webmaster не отвечает.')).toBeTruthy();
    expect(screen.getByText('HTTP 401')).toBeTruthy();
    expect(screen.getByText(/Подключения к IndexNow работают\..*проверено в 09:15/)).toBeTruthy();
  });

  it('роботы: пусто — честная фраза; есть — фраза-итог, страницы отдельно от файлов, лишнее в свёртке', async () => {
    load.mockResolvedValue(EMPTY);
    const { unmount } = render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByText(/ни один робот не заходил/)).toBeTruthy();
    expect(loadBots).toHaveBeenCalledWith('k');
    unmount();
    loadBots.mockResolvedValue({ days: 7, bots: [{
      bot: 'YandexBot', label: 'Яндекс: поиск и Алиса', hits: 1300, practice: 0, redirect: 0, limited: 0, missing: 17, error: 0,
      pages: { home: 105, articles: 18, tests: 0, other: 0, render: 1000, service: 177 },
    }] });
    const again = render(<SearchEnginesTab adminKey="k" />);
    expect(await again.findByText('123 страницы прочитал 1 робот. Больше всех — Яндекс.')).toBeTruthy();
    const text = again.container.textContent ?? '';
    expect(text).toContain('Яндекс · поиск и Алиса');
    expect(text).toContain('главная 105 · статьи 18');
    expect(text).toContain('Служебные файлы и ошибки');
    expect(text).toContain('Всего догрузили 1\u00a0177 файлов');
    expect(text).toContain('Яндекс — не найдено 17');
  });

  it('ошибка загрузки — «Повторить»', async () => {
    load.mockRejectedValueOnce(new Error('Не удалось загрузить данные'));
    render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByRole('button', { name: 'Повторить' })).toBeTruthy();
  });
});
