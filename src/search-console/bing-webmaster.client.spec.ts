import { loadRecordedFixture } from '../test-support/recorded-fixture';
import { calls, fakeFetch } from '../test-support/fake-fetch.spec-helper';
import {
  bingUrl,
  fetchBingSnapshot,
  parseBingDate,
  parseCrawl,
  parseTopQueries,
  parseUserSites,
  sumTraffic,
} from './bing-webmaster.client';

const fx = (n: string) => JSON.parse(loadRecordedFixture(n));
const userSites = fx('bing-webmaster-user-sites.json');
const traffic = fx('bing-webmaster-traffic.json');
const queries = fx('bing-webmaster-query-stats.json');
const crawl = fx('bing-webmaster-crawl-stats.json');
const now = () => new Date('2026-12-04T12:00:00Z');
const ms = (d: string) => new Date(d).getTime();

describe('парсеры Bing Webmaster (фикстуры из документации)', () => {
  it('дата /Date(мс-зона)/ и неверный вход', () => {
    expect(parseBingDate('/Date(1316156400000-0700)/')).toBe(1316156400000);
    expect(parseBingDate('2026-12-01')).toBeNull();
  });

  it('сайт аккаунта по хосту', () => {
    expect(parseUserSites(userSites, 'kotlarewski.gr')).toBe(
      'https://kotlarewski.gr/',
    );
    expect(parseUserSites(userSites, 'nope.ru')).toBeNull();
  });

  it('суммы по дням за окно', () => {
    expect(sumTraffic(traffic, ms('2026-11-27T12:00:00Z'))).toEqual({
      shows: 140,
      clicks: 18,
    });
    expect(sumTraffic(traffic, ms('2026-11-06T12:00:00Z'))).toEqual({
      shows: 1040,
      clicks: 19,
    });
  });

  it('запросы: недельные строки сворачиваются, старые отброшены, топ по показам', () => {
    expect(parseTopQueries(queries, ms('2026-11-06T12:00:00Z'))).toEqual([
      { query: 'режимы <схем>', shows: 300, clicks: 0 },
      { query: 'схема терапия', shows: 160, clicks: 20 },
    ]);
  });

  it('обход: последняя по дате строка, ошибки = CrawlErrors + 4xx + 5xx', () => {
    expect(parseCrawl(crawl)).toEqual({ indexed: 1000, crawlErrors: 4 });
    expect(parseCrawl({ d: [] })).toEqual({ indexed: null, crawlErrors: null });
  });
});

describe('fetchBingSnapshot', () => {
  it('собирает снимок; ключ только в запросе, не в ошибке', async () => {
    const f = fakeFetch([
      ['GetUserSites', 200, userSites],
      ['GetRankAndTrafficStats', 200, traffic],
      ['GetQueryStats', 200, queries],
      ['GetCrawlStats', 200, crawl],
    ]);
    const snap = await fetchBingSnapshot('k3y-secret', { fetchImpl: f, now });
    expect(snap.status).toBe('ok');
    expect(snap.sites[1]).toMatchObject({
      indexed: 1000,
      shows7: 140,
      clicks28: 19,
    });
    expect(calls(f)[0]).toBe(bingUrl('GetUserSites', 'k3y-secret'));

    const bad = fakeFetch([['GetUserSites', 403, { Message: 'x' }]]);
    const err = await fetchBingSnapshot('k3y-secret', { fetchImpl: bad, now });
    expect(err.status).toBe('error');
    expect(JSON.stringify(err)).not.toContain('k3y-secret');
  });

  it('сайта нет в аккаунте — пометка у сайта', async () => {
    const f = fakeFetch([['GetUserSites', 200, { d: [] }]]);
    const snap = await fetchBingSnapshot('k', { fetchImpl: f, now });
    expect(snap.sites.every((s) => s.missing)).toBe(true);
  });
});
