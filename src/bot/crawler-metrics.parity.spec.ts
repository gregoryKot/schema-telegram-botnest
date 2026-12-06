// Сверка (правило №4): ответ GET /api/analytics/admin/crawlers и его описание
// в shared/ (вкладка «Поиск и роботы») — одни и те же поля и разделы.
import { readFileSync } from 'fs';
import { join } from 'path';
import { CRAWLER_PAGES } from '../analytics/crawler-visit.meta';
import { interfaceBodies } from '../test-support/interface-bodies';
import type { PrismaService } from '../prisma/prisma.service';
import { CrawlerMetricsService } from './crawler-metrics.service';

const shared = readFileSync(
  join(__dirname, '..', '..', 'shared', 'src', 'analytics', 'crawlers.ts'),
  'utf8',
);
const bodies = interfaceBodies(shared);
/** Поля верхнего уровня интерфейса: «имя:» вне вложенных скобок. */
const fields = (name: string) => {
  const body = (bodies.get(name) ?? '').replace(/^[^{]*\{|\}$/g, '');
  return body
    .replace(/<[^>]*>/g, '')
    .split(';')
    .map((f) => f.split(':')[0])
    .filter(Boolean)
    .sort();
};

describe('контракт роботов в админке: сервер и shared совпадают', () => {
  it('поля ответа сервера = поля интерфейсов shared', async () => {
    const meta = {
      bot: 'GPTBot',
      page: 'home',
      site: 'main',
      hits: 1,
      ok: 1,
      redirect: 0,
      limited: 0,
      missing: 0,
      error: 0,
    };
    const prisma = {
      analyticsEvent: { findMany: jest.fn().mockResolvedValue([{ meta }]) },
    } as unknown as PrismaService;
    const res = await new CrawlerMetricsService(prisma).adminData();
    expect(Object.keys(res).sort()).toEqual(fields('AdminCrawlers'));
    expect(Object.keys(res.bots[0]).sort()).toEqual(fields('AdminCrawlerBot'));
    expect(Object.keys(res.bots[0].pages)).toEqual([...CRAWLER_PAGES]);
  });

  it('разделы в shared — те же, что пишет счётчик', () => {
    const union = shared.match(/export type AdminCrawlerPage =([^;]+);/)?.[1];
    const pages = [...(union ?? '').matchAll(/'(\w+)'/g)].map((m) => m[1]);
    expect(pages).toEqual([...CRAWLER_PAGES]);
  });
});
