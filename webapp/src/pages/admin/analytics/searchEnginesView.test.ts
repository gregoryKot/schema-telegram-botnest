import { describe, it, expect } from 'vitest';
import type { AdminSearchEngines } from '../../../../../shared/src/analytics/searchEngines';
import { sourceView } from './searchEnginesView';

const base: AdminSearchEngines = { snapshot: null, missingKeys: [], probes: [], probesRanAt: null };
const withSources = (sources: NonNullable<AdminSearchEngines['snapshot']>['sources']): AdminSearchEngines =>
  ({ ...base, snapshot: { fetchedAt: '2026-12-04T04:40:00.000Z', sources } });

describe('sourceView', () => {
  it('нет ключа важнее снимка', () => {
    expect(sourceView({ ...base, missingKeys: ['GOOGLE_SEARCH_CONSOLE_KEY'] }, 'google'))
      .toEqual({ kind: 'note', text: '— не задана переменная GOOGLE_SEARCH_CONSOLE_KEY' });
  });
  it('ключ есть, снимка нет — ждём ночного обновления', () => {
    expect(sourceView(base, 'yandex').kind).toBe('note');
  });
  it('источника нет в снимке, снимок без ключа, ноль сайтов — пояснение вместо цифр', () => {
    expect(sourceView(withSources([]), 'bing')).toEqual({ kind: 'note', text: '— в снимке нет' });
    expect(sourceView(withSources([{ source: 'bing', status: 'no-key', sites: [] }]), 'bing'))
      .toEqual({ kind: 'note', text: '— ключа не было в момент снимка' });
    expect(sourceView(withSources([{ source: 'bing', status: 'ok', sites: [] }]), 'bing'))
      .toEqual({ kind: 'note', text: '— сайтов нет' });
  });
});
