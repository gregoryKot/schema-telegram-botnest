import { selfCheckState } from '../infra/self-check/state';
import { indexNowProbe } from '../infra/self-check/probe-indexnow';
import { searchConsoleProbes } from '../infra/self-check/probe-search-console';
import type { PrismaService } from '../prisma/prisma.service';
import {
  SEARCH_PROBE_IDS,
  SNAPSHOT_KEY,
  emptySite,
  type SearchSnapshot,
} from '../search-console/search-console.types';
import { SearchEnginesMetricsService } from './search-engines-metrics.service';

const ENV = [
  'YANDEX_WEBMASTER_TOKEN',
  'GOOGLE_SEARCH_CONSOLE_KEY',
  'BING_WEBMASTER_API_KEY',
];
const snap: SearchSnapshot = {
  fetchedAt: '2026-12-04T04:40:00.000Z',
  sources: [
    { source: 'yandex', status: 'ok', sites: [emptySite('schemehappens.ru')] },
  ],
};

function service(value: string | null) {
  const findUnique = jest.fn().mockResolvedValue(value ? { value } : null);
  const prisma = { bookingSetting: { findUnique } } as unknown as PrismaService;
  return { svc: new SearchEnginesMetricsService(prisma), findUnique };
}

const probe = (id: string, ok = true) => ({
  id,
  title: `t-${id}`,
  ok,
  detail: `d-${id}`,
  reportInHealth: false,
});

describe('SearchEnginesMetricsService.data', () => {
  const saved = ENV.map((k) => process.env[k]);
  afterEach(() => {
    ENV.forEach((k, i) => {
      if (saved[i] === undefined) delete process.env[k];
      else process.env[k] = saved[i];
    });
    selfCheckState.reset();
  });

  it('пустая база и ни одной пробы: снимка нет, все ключи названы, проб нет', async () => {
    ENV.forEach((k) => delete process.env[k]);
    const { svc, findUnique } = service(null);
    expect(await svc.data()).toEqual({
      snapshot: null,
      missingKeys: ENV,
      probes: [],
      probesRanAt: null,
    });
    expect(findUnique).toHaveBeenCalledWith({ where: { key: SNAPSHOT_KEY } });
  });

  it('снимок читается, отбираются только пробы поисковиков', async () => {
    ENV.forEach((k) => (process.env[k] = 'x'));
    process.env.BING_WEBMASTER_API_KEY = ' ';
    selfCheckState.set(
      [probe('db'), probe('indexNow'), probe('bing-webmaster', false)],
      123,
    );
    const { svc } = service(JSON.stringify(snap));
    const d = await svc.data();
    expect(d.snapshot).toEqual(snap);
    expect(d.missingKeys).toEqual(['BING_WEBMASTER_API_KEY']);
    expect(d.probesRanAt).toBe(123);
    expect(d.probes).toEqual([
      { id: 'indexNow', title: 't-indexNow', ok: true, detail: 'd-indexNow' },
      {
        id: 'bing-webmaster',
        title: 't-bing-webmaster',
        ok: false,
        detail: 'd-bing-webmaster',
      },
    ]);
  });

  it('битый JSON снимка — как будто снимка нет', async () => {
    const { svc } = service('{oops');
    expect((await svc.data()).snapshot).toBeNull();
  });

  it('id проб совпадают с реальными пробами самопроверки', () => {
    const ids = [indexNowProbe(), ...searchConsoleProbes()].map((p) => p.id);
    expect([...ids].sort()).toEqual([...SEARCH_PROBE_IDS].sort());
  });
});
