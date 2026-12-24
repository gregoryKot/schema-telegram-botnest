// Шов «событие в БД → ответ ручки админки»: строки crawler_visits складываются
// по роботу, робот получает подпись словами, чужая meta отбрасывается.
import type { PrismaService } from '../prisma/prisma.service';
import { CrawlerMetricsService } from './crawler-metrics.service';

const meta = (bot: string, page: string, hits: number) => ({
  meta: {
    bot,
    page,
    site: 'main',
    hits,
    ok: hits,
    redirect: 0,
    limited: 0,
    missing: 0,
    error: 0,
  },
});

describe('CrawlerMetricsService.adminData', () => {
  it('складывает строки робота и подписывает его словами', async () => {
    const findMany = jest
      .fn()
      .mockResolvedValue([
        meta('YandexBot', 'home', 2),
        meta('YandexBot', 'render', 5),
        meta('EvilBot', 'home', 9),
      ]);
    const prisma = { analyticsEvent: { findMany } } as unknown as PrismaService;
    const res = await new CrawlerMetricsService(prisma).adminData();
    expect(res.days).toBe(7);
    expect(res.bots).toHaveLength(1);
    expect(res.bots[0]).toMatchObject({
      bot: 'YandexBot',
      label: 'Яндекс: поиск и Алиса',
      hits: 7,
      pages: { home: 2, render: 5 },
    });
    expect(findMany.mock.calls[0][0].where).toMatchObject({
      name: 'crawler_visits',
      userId: null,
    });
  });

  it('пустая БД — пустой список', async () => {
    const prisma = {
      analyticsEvent: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;
    expect(await new CrawlerMetricsService(prisma).adminData()).toEqual({
      days: 7,
      bots: [],
    });
  });
});
