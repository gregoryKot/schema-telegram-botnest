import { loadRecordedFixture } from '../test-support/recorded-fixture';
import { fakeFetch } from '../test-support/fake-fetch.spec-helper';
import { SearchConsoleService } from './search-console.service';
import { SNAPSHOT_KEY } from './search-console.types';

const fx = (n: string) => JSON.parse(loadRecordedFixture(`${n}.json`));
const now = () => new Date('2026-12-04T04:40:00Z');

function make(claim = true) {
  const upsert = jest.fn(async () => undefined);
  const claimRun = jest.fn(async () => claim);
  const svc = new SearchConsoleService(
    { bookingSetting: { upsert } } as never,
    { claimRun } as never,
  );
  return { svc, upsert, claimRun };
}
const saved = (upsert: jest.Mock) =>
  JSON.parse(
    (upsert.mock.calls[0][0] as { create: { value: string } }).create.value,
  );

describe('SearchConsoleService', () => {
  const OLD = { ...process.env };
  afterEach(() => {
    process.env = { ...OLD };
    jest.restoreAllMocks();
  });

  it('нет ни одного ключа — ни аренды, ни запросов', async () => {
    delete process.env.YANDEX_WEBMASTER_TOKEN;
    delete process.env.GOOGLE_SEARCH_CONSOLE_KEY;
    delete process.env.BING_WEBMASTER_API_KEY;
    const spy = jest.spyOn(globalThis, 'fetch');
    const { svc, claimRun, upsert } = make();
    await svc.run();
    expect(claimRun.mock.calls).toEqual([]);
    expect(spy.mock.calls).toEqual([]);
    expect(upsert.mock.calls).toEqual([]);
  });

  it('аренду взял другой инстанс — fetch не зовётся', async () => {
    process.env.BING_WEBMASTER_API_KEY = 'k';
    const spy = jest.spyOn(globalThis, 'fetch');
    const { svc, upsert } = make(false);
    await svc.run();
    expect(spy.mock.calls).toEqual([]);
    expect(upsert.mock.calls).toEqual([]);
  });

  it('один источник упал — остальные в снимке', async () => {
    const { svc, upsert } = make();
    const fetchImpl = fakeFetch([
      ['api.webmaster.yandex.net', 401, {}],
      ['GetUserSites', 200, fx('bing-webmaster-user-sites')],
      ['GetRankAndTrafficStats', 200, fx('bing-webmaster-traffic')],
      ['GetQueryStats', 200, fx('bing-webmaster-query-stats')],
      ['GetCrawlStats', 200, fx('bing-webmaster-crawl-stats')],
    ]);
    const snap = await svc.refresh(
      { YANDEX_WEBMASTER_TOKEN: 'y', BING_WEBMASTER_API_KEY: 'b' },
      { fetchImpl, now },
    );
    expect(snap?.sources.map((s) => `${s.source}:${s.status}`)).toEqual([
      'yandex:error',
      'bing:ok',
    ]);
    expect(upsert.mock.calls).toHaveLength(1);
    expect(upsert.mock.calls[0][0]).toMatchObject({
      where: { key: SNAPSHOT_KEY },
    });
    expect(saved(upsert).fetchedAt).toBe('2026-12-04T04:40:00.000Z');
  });
});
