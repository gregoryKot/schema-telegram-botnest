import { loadRecordedFixture } from '../test-support/recorded-fixture';
import { calls, fakeFetch } from '../test-support/fake-fetch.spec-helper';
import {
  fetchYandexSnapshot,
  parsePopular,
  parseSummary,
  parseUserId,
  pickHostId,
  sumHistory,
} from './yandex-webmaster.client';
import { yandexErrorText } from './yandex-errors';
import { SearchApiError } from './http';

const fx = (n: string) => JSON.parse(loadRecordedFixture(n));
const user = fx('yandex-webmaster-user.json');
const hosts = fx('yandex-webmaster-hosts.json');
const summary = fx('yandex-webmaster-summary.json');
const popular = fx('yandex-webmaster-popular.json');
const history = fx('yandex-webmaster-history.json');
const now = () => new Date('2026-12-04T12:00:00Z');

describe('парсеры Яндекс.Вебмастера (фикстуры из документации)', () => {
  it('user_id и выбор хоста: подтверждённый https вместо http', () => {
    expect(parseUserId(user)).toBe(1);
    expect(pickHostId(hosts, 'schemehappens.ru')).toBe(
      'https:schemehappens.ru:443',
    );
    expect(pickHostId(hosts, 'nope.ru')).toBeNull();
  });

  it('сводка: страницы в поиске, проблемы FATAL + CRITICAL', () => {
    expect(parseSummary(summary)).toEqual({ indexed: 120, crawlErrors: 1 });
    expect(parseSummary({})).toEqual({ indexed: null, crawlErrors: null });
  });

  it('популярные запросы: нет индикатора — 0, дробные округляются', () => {
    expect(parsePopular(popular)).toEqual([
      { query: 'схема-терапия', shows: 120, clicks: 7 },
      { query: 'режимы <схем>', shows: 41, clicks: 0 },
    ]);
  });

  it('история: суммы с даты; нет ряда — null', () => {
    expect(sumHistory(history, 'TOTAL_SHOWS', '2026-11-27')).toBe(50);
    expect(sumHistory(history, 'TOTAL_CLICKS', '2026-11-06')).toBe(7);
    expect(sumHistory({}, 'TOTAL_SHOWS', '2026-11-06')).toBeNull();
  });
});

describe('fetchYandexSnapshot', () => {
  const routes = (extra: [string, number, unknown][] = []) =>
    fakeFetch([
      ...extra,
      ['/v4/user/1/hosts', 200, hosts],
      ['/v4/user', 200, user],
    ]);
  const full = () =>
    fakeFetch([
      ['/summary', 200, summary],
      ['/popular', 200, popular],
      ['/history', 200, history],
      ['/v4/user/1/hosts', 200, hosts],
      ['/v4/user', 200, user],
    ]);

  it('собирает сайт целиком, host_id в пути закодирован', async () => {
    const f = full();
    const snap = await fetchYandexSnapshot('tok', { fetchImpl: f, now });
    expect(snap.status).toBe('ok');
    expect(snap.sites[0]).toMatchObject({
      site: 'schemehappens.ru',
      indexed: 120,
      shows7: 50,
      clicks28: 7,
    });
    expect(
      calls(f).some((u) =>
        u.includes('https%3Aschemehappens.ru%3A443/summary'),
      ),
    ).toBe(true);
    expect(calls(f).find((u) => u.includes('/history'))).toContain(
      'date_from=2026-11-06&date_to=2026-12-03',
    );
  });

  it('сайт не проиндексирован (404) — пометка у сайта, не падение источника', async () => {
    const f = routes([
      ['/summary', 404, { error_code: 'HOST_NOT_INDEXED' }],
      ['/popular', 404, { error_code: 'HOST_NOT_INDEXED' }],
      ['/history', 404, { error_code: 'HOST_NOT_INDEXED' }],
    ]);
    const snap = await fetchYandexSnapshot('tok', { fetchImpl: f, now });
    expect(snap.status).toBe('ok');
    expect(snap.sites[0]).toMatchObject({ missing: true, indexed: null });
    expect(snap.sites[0].note).toContain('не проиндексировал');
  });

  it('401 — понятная ошибка источника без токена', async () => {
    const f = fakeFetch([
      ['/v4/user', 401, { error_code: 'INVALID_OAUTH_TOKEN' }],
    ]);
    const snap = await fetchYandexSnapshot('secret-token', {
      fetchImpl: f,
      now,
    });
    expect(snap).toMatchObject({ status: 'error', sites: [] });
    expect(snap.error).toContain('токен отклонён');
    expect(snap.error).toContain('шаг «проверка токена»');
    expect(snap.error).not.toContain('secret-token');
  });

  it('403 ACCESS_FORBIDDEN на списке сайтов — словами и с шагом', async () => {
    const f = fakeFetch([
      ['/v4/user/1/hosts', 403, { error_code: 'ACCESS_FORBIDDEN' }],
      ['/v4/user', 200, user],
    ]);
    const snap = await fetchYandexSnapshot('tok', { fetchImpl: f, now });
    expect(snap.status).toBe('error');
    expect(snap.error).toMatch(/^шаг «список сайтов»: Яндекс не пускает/);
    expect(snap.error).toContain('«Получение информации о сайтах»');
  });

  it('HOST_NOT_VERIFIED с 403 у сайта — пометка у сайта, источник жив', async () => {
    const f = routes([['/summary', 403, { error_code: 'HOST_NOT_VERIFIED' }]]);
    const snap = await fetchYandexSnapshot('tok', { fetchImpl: f, now });
    expect(snap.status).toBe('ok');
    expect(snap.sites[0]).toMatchObject({
      missing: true,
      note: 'сайт не подтверждён в Вебмастере',
    });
  });
});

describe('yandexErrorText', () => {
  it.each([
    [
      new SearchApiError(401, 'INVALID_OAUTH_TOKEN'),
      'user',
      /^шаг «проверка токена»: токен отклонён/,
    ],
    [
      new SearchApiError(403, 'ACCESS_FORBIDDEN'),
      'user',
      /^шаг «проверка токена»: Яндекс не пускает \(HTTP 403 ACCESS_FORBIDDEN\)/,
    ],
    [
      new SearchApiError(404, 'HOST_NOT_INDEXED'),
      'site',
      /^Яндекс ещё не проиндексировал сайт$/,
    ],
    [new SearchApiError(500), 'hosts', /^шаг «список сайтов»: HTTP 500$/],
    [new Error('сбой tok-123'), 'site', /^шаг «данные сайта»: сбой \*\*\*$/],
  ] as const)('%s на шаге %s', (e, step, re) => {
    const text = yandexErrorText(e, step, 'tok-123');
    expect(text).toMatch(re);
    expect(text.length).toBeLessThanOrEqual(200);
  });
});
