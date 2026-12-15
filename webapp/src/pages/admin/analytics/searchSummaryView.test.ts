import { describe, it, expect } from 'vitest';
import type { AdminSearchEngines, SiteStats, SourceSnapshot } from '../../../../../shared/src/analytics/searchEngines';
import { engineRows, indexView, mergeQueries, searchSummary, trend } from './searchSummaryView';

const site = (over: Partial<SiteStats>): SiteStats => ({
  site: 'schemehappens.ru', indexed: null, crawlErrors: null, shows7: null, clicks7: null, shows28: null, clicks28: null, top: [], ...over,
});
const EMPTY: AdminSearchEngines = { snapshot: null, missingKeys: [], probes: [], probesRanAt: null };
const withSources = (sources: SourceSnapshot[], extra: Partial<AdminSearchEngines> = {}): AdminSearchEngines =>
  ({ ...EMPTY, ...extra, snapshot: { fetchedAt: '2026-12-04T04:40:00.000Z', sources } });

describe('trend', () => {
  it('больше / меньше обычного: неделя против средней из трёх предыдущих', () => {
    expect(trend(77, 133 + 77)).toMatchObject({ kind: 'up', sign: '▲', text: 'на 74% больше обычного' });
    expect(trend(20, 20 + 90)).toMatchObject({ kind: 'down', sign: '▼', text: 'на 33% меньше обычного' });
  });
  it('границы 10%: ровно 10% уже тренд, 9% — «как обычно»', () => {
    expect(trend(33, 33 + 90).kind).toBe('up');
    expect(trend(32, 32 + 90)).toMatchObject({ kind: 'flat', text: 'как обычно' });
    expect(trend(27, 27 + 90).kind).toBe('down');
  });
  it('мало данных: обе недели меньше 5', () => {
    expect(trend(2, 5)).toMatchObject({ kind: 'flat', text: 'пока мало данных' });
    expect(trend(0, 0).text).toBe('пока мало данных');
  });
  it('прошлых недель нет, а переходы появились — рост без деления на ноль', () => {
    const t = trend(12, 12);
    expect(t.kind).toBe('up');
    expect(Number.isFinite(t.base)).toBe(true);
  });
});

const full = withSources([
  { source: 'yandex', status: 'ok', sites: [
    site({ clicks7: 41, shows7: 1840, clicks28: 133, indexed: 214, crawlErrors: 3, top: [{ query: 'Схема терапия', shows: 30, clicks: 9 }, { query: 'тест', shows: 5, clicks: 0 }] }),
    site({ site: 'kotlarewski.gr', clicks7: 9, shows7: 310, clicks28: 34, indexed: 12, crawlErrors: 0, top: [{ query: 'онлайн', shows: 14, clicks: 3 }] }),
  ] },
  { source: 'google', status: 'ok', sites: [
    site({ clicks7: 22, shows7: 960, clicks28: 71, indexed: 187, crawlErrors: 0, top: [{ query: 'схема терапия ', shows: 12, clicks: 3 }, { query: 'режимы', shows: 40, clicks: 1 }] }),
    site({ site: 'kotlarewski.gr', missing: true, note: 'сайт не подтверждён' }),
  ] },
  { source: 'bing', status: 'error', error: 'HTTP 401', sites: [] },
]);

describe('engineRows + searchSummary', () => {
  it('ячейки по сайтам, причины пустых одной строкой, итог и доли', () => {
    const { rows, reasons } = engineRows(full);
    expect(rows.map((r) => r.cells.map((c) => c.kind))).toEqual([['data', 'data'], ['data', 'none'], ['none', 'none']]);
    expect(reasons).toEqual(['Google, kotlarewski.gr: сайт не подтверждён.', 'Bing: HTTP 401.']);
    const s = searchSummary(rows);
    expect(s.clicks).toBe(72);
    expect(s.totals.map((t) => t.clicks)).toEqual([63, 9]);
    expect(s.shares.map((x) => [x.name, x.clicks, x.pct])).toEqual([['Яндекс', 50, 69], ['Google', 22, 31]]);
    expect(s.trend).not.toBeNull();
  });

  it('нет снимка: ничего не известно (не нули), причина одна', () => {
    const { rows, reasons } = engineRows(EMPTY);
    const s = searchSummary(rows);
    expect([s.clicks, s.trend, s.shares, s.totals.map((t) => t.clicks)]).toEqual([null, null, [], [null, null]]);
    expect(reasons).toEqual(['Снимок появится после ночного обновления.']);
  });

  it('все нули — это ноль переходов, а не «нет данных»', () => {
    const z = withSources([{ source: 'yandex', status: 'ok', sites: [site({ clicks7: 0, clicks28: 0, shows7: 0 })] }]);
    const s = searchSummary(engineRows(z).rows);
    expect(s.clicks).toBe(0);
    expect(s.shares).toEqual([]);
  });

  it('нет ключа — причина с именем переменной', () => {
    const r = engineRows(withSources([], { missingKeys: ['BING_WEBMASTER_API_KEY'] }));
    expect(r.reasons).toContain('Bing: не задана переменная BING_WEBMASTER_API_KEY.');
  });
});

describe('тренд по неполным данным', () => {
  it('у одного источника нет цифр за 28 дней — он не портит тренд другого', () => {
    const d = withSources([
      { source: 'yandex', status: 'ok', sites: [site({ clicks7: 40, clicks28: 280 })] },
      { source: 'google', status: 'ok', sites: [site({ clicks7: 30, clicks28: null })] },
    ]);
    const s = searchSummary(engineRows(d).rows);
    expect(s.clicks).toBe(70);
    expect(s.trend).toMatchObject({ kind: 'down' });
  });
});

describe('mergeQueries', () => {
  it('один запрос с разных поисковиков складывается; больше показов — выше', () => {
    const q = mergeQueries(full, 'schemehappens.ru');
    expect(q.map((x) => [x.query, x.shows, x.clicks])).toEqual([['Схема терапия', 42, 12], ['режимы', 40, 1], ['тест', 5, 0]]);
    expect(q[0].showsText).toBe('42 показа');
    expect(q[0].clicksText).toBe('12 перех.');
  });
  it('другой сайт, ошибка источника и пустой снимок', () => {
    expect(mergeQueries(full, 'kotlarewski.gr').map((x) => x.query)).toEqual(['онлайн']);
    expect(mergeQueries(EMPTY, 'schemehappens.ru')).toEqual([]);
  });
});

describe('indexView', () => {
  it('ошибки обхода — плашкой словами; null — «не отдаёт»', () => {
    const v = indexView(engineRows(full).rows);
    expect(v.alerts).toEqual(['Яндекс нашёл 3 ошибки обхода на schemehappens.ru. Подробности — в кабинете вебмастера.']);
    expect(v.rows[0].lines[0]).toMatchObject({ indexed: '214', errors: '3', bad: true });
    expect(v.rows[2].lines).toEqual([]);
    const nul = indexView(engineRows(withSources([{ source: 'bing', status: 'ok', sites: [site({ clicks7: 1 })] }])).rows);
    expect(nul.rows[2].lines[0]).toMatchObject({ indexed: 'не отдаёт', errors: 'не отдаёт', bad: false });
  });
  it('5 ошибок — «ошибок»', () => {
    const v = indexView(engineRows(withSources([{ source: 'yandex', status: 'ok', sites: [site({ crawlErrors: 5 })] }])).rows);
    expect(v.alerts[0]).toContain('5 ошибок обхода');
  });
});
