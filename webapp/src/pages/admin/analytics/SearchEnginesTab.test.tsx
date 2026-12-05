// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { AdminSearchEngines, SiteStats } from '../../../../../shared/src/analytics/searchEngines';
import { SearchEnginesTab } from './SearchEnginesTab';

vi.mock('./analyticsApi', () => ({ analyticsApi: { searchEngines: vi.fn() } }));
import { analyticsApi } from './analyticsApi';
const load = analyticsApi.searchEngines as unknown as ReturnType<typeof vi.fn>;

const site = (over: Partial<SiteStats>): SiteStats => ({
  site: 'schemehappens.ru', indexed: null, crawlErrors: null, shows7: null, clicks7: null, shows28: null, clicks28: null, top: [], ...over,
});
const EMPTY: AdminSearchEngines = { snapshot: null, missingKeys: [], probes: [], probesRanAt: null };

beforeEach(() => load.mockReset());
afterEach(cleanup);

describe('SearchEnginesTab', () => {
  it('скелетон, затем цифры сайта, запросы, «—» на неизвестном и строка missing', async () => {
    load.mockResolvedValue({
      ...EMPTY,
      snapshot: {
        fetchedAt: '2026-12-04T04:40:00.000Z',
        sources: [
          { source: 'yandex', status: 'ok', sites: [
            site({ indexed: 1200, crawlErrors: 0, shows7: 50, clicks7: 3, top: [{ query: 'схема-терапия', shows: 40, clicks: 2 }] }),
            site({ site: 'kotlarewski.gr', missing: true, note: 'сайт не добавлен' }),
          ] },
          { source: 'google', status: 'error', error: 'HTTP 403', sites: [] },
        ],
      },
      missingKeys: ['BING_WEBMASTER_API_KEY'],
    });
    const { container } = render(<SearchEnginesTab adminKey="k" />);
    expect(container.querySelector('.skel')).toBeTruthy();
    expect(await screen.findByText('schemehappens.ru')).toBeTruthy();
    expect(load).toHaveBeenCalledWith('k');
    const text = container.textContent ?? '';
    expect(text).toContain('Снимок от 4 декабря, 07:40 (Мск)');
    expect(text).toContain('1 200');
    expect(text).toContain('50 / 3');
    expect(text).toContain('— / —');
    expect(text).toContain('«схема-терапия» 40 / 2');
    expect(text).toContain('kotlarewski.gr — сайт не добавлен');
    expect(text).toContain('— HTTP 403');
    expect(text).toContain('— не задана переменная BING_WEBMASTER_API_KEY');
  });

  it('нет снимка и проб: подсказка про ночное обновление, четыре пробы с «—»', async () => {
    load.mockResolvedValue(EMPTY);
    const { container } = render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByText('Проверки подключения')).toBeTruthy();
    expect(container.textContent).toContain('— снимок появится после ночного обновления.');
    expect(screen.getAllByLabelText('ещё не проверялось')).toHaveLength(4);
  });

  it('пробы: ✓ и ✕ с подробностью, время последней проверки', async () => {
    load.mockResolvedValue({
      ...EMPTY,
      probes: [
        { id: 'indexNow', title: 'x', ok: true, detail: 'файл ключа на месте' },
        { id: 'bing-webmaster', title: 'x', ok: false, detail: 'HTTP 401' },
      ],
      probesRanAt: Date.parse('2026-12-05T06:15:00Z'),
    });
    render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByText('Проверки подключения · последняя в 09:15')).toBeTruthy();
    expect(screen.getByLabelText('работает')).toBeTruthy();
    expect(screen.getByLabelText('сбой')).toBeTruthy();
    expect(screen.getByText('HTTP 401')).toBeTruthy();
    expect(screen.getAllByLabelText('ещё не проверялось')).toHaveLength(2);
  });

  it('ошибка загрузки — «Повторить»', async () => {
    load.mockRejectedValueOnce(new Error('Не удалось загрузить данные'));
    render(<SearchEnginesTab adminKey="k" />);
    expect(await screen.findByRole('button', { name: 'Повторить' })).toBeTruthy();
  });
});
