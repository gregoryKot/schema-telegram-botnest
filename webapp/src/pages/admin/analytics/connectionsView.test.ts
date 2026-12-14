import { describe, it, expect } from 'vitest';
import type { AdminSearchEngines } from '../../../../../shared/src/analytics/searchEngines';
import { connectionsView } from './connectionsView';

const EMPTY: AdminSearchEngines = { snapshot: null, missingKeys: [], probes: [], probesRanAt: null };

describe('connectionsView', () => {
  const probe = (id: string, ok: boolean, detail = '') => ({ id, title: id, ok, detail });
  it('всё работает — одна тихая строка со временем', () => {
    const v = connectionsView({ ...EMPTY, probesRanAt: Date.parse('2026-12-05T04:40:00Z'), probes: [
      probe('indexNow', true), probe('yandex-webmaster', true), probe('google-search-console', true), probe('bing-webmaster', true),
    ] });
    expect(v.fails).toEqual([]);
    expect(v.line).toBe('Подключения к Яндексу, Google, Bing и IndexNow работают · проверено в 07:40 · данные обновляются раз в сутки');
  });
  it('сбой — отдельно, остальные работают', () => {
    const v = connectionsView({ ...EMPTY, probesRanAt: Date.parse('2026-12-05T04:40:00Z'), probes: [
      probe('indexNow', true), probe('yandex-webmaster', true), probe('google-search-console', true), probe('bing-webmaster', false, 'HTTP 401'),
    ] });
    expect(v.fails).toEqual([{ label: 'Bing Webmaster', detail: 'HTTP 401' }]);
    expect(v.line).toContain('Подключения к Яндексу, Google и IndexNow работают');
  });
  it('не проверялось', () => {
    const v = connectionsView(EMPTY);
    expect(v.line).toBe('Яндекс.Вебмастер, Google Search Console, Bing Webmaster и IndexNow: ещё не проверялось · данные обновляются раз в сутки');
  });
});
