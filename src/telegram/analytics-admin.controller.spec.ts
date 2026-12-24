// Админ-аналитика сайта: ручки зовут нужный сервис.
import { NotFoundException } from '@nestjs/common';
import { AnalyticsAdminController } from './analytics-admin.controller';
import type { AdminAnalyticsService } from '../analytics/admin/admin-analytics.service';
import type { BotAdminStatsService } from '../stats/bot.admin-stats.service';
import type { HealthyAdultService } from '../bot/healthy-adult.service';
import type { SearchEnginesMetricsService } from '../stats/search-engines-metrics.service';
import type { CrawlerMetricsService } from '../stats/crawler-metrics.service';
import type { StatsReportService } from '../stats/stats-report.service';
import { STATS_SECTIONS } from '../stats/stats-sections';

jest.mock('./stats-screens', () => ({
  collectMainStats: jest.fn().mockResolvedValue('главные цифры'),
  collectStatsSection: jest.fn().mockResolvedValue('текст раздела'),
}));

function setup() {
  const analytics = {
    overview: jest.fn().mockResolvedValue({ o: 1 }),
    therapists: jest.fn().mockResolvedValue({ t: 1 }),
    people: jest.fn().mockResolvedValue({ p: 1 }),
  } as unknown as jest.Mocked<
    Pick<AdminAnalyticsService, 'overview' | 'therapists' | 'people'>
  >;
  const searchEngines = {
    data: jest.fn().mockResolvedValue({ s: 1 }),
  } as unknown as jest.Mocked<Pick<SearchEnginesMetricsService, 'data'>>;
  const crawlers = {
    adminData: jest.fn().mockResolvedValue({ c: 1 }),
  } as unknown as jest.Mocked<Pick<CrawlerMetricsService, 'adminData'>>;
  const controller = new AnalyticsAdminController(
    analytics,
    {} as BotAdminStatsService,
    {} as StatsReportService,
    {} as HealthyAdultService,
    searchEngines,
    crawlers,
  );
  return { controller, analytics, searchEngines, crawlers };
}

describe('AnalyticsAdminController', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each(['overview', 'therapists', 'people'] as const)(
    '%s: days из запроса, без days — 30',
    async (name) => {
      const { controller, analytics } = setup();
      await controller[name]({ days: 7 });
      expect(analytics[name]).toHaveBeenLastCalledWith(7);
      await controller[name]({});
      expect(analytics[name]).toHaveBeenLastCalledWith(30);
    },
  );

  it('search-engines: отдаёт data() сервиса', async () => {
    const { controller, searchEngines } = setup();
    await expect(controller.searchEngineStats()).resolves.toEqual({ s: 1 });
    expect(searchEngines.data).toHaveBeenCalledTimes(1);
  });

  it('crawlers: отдаёт adminData() сервиса', async () => {
    const { controller, crawlers } = setup();
    await expect(controller.crawlerStats()).resolves.toEqual({ c: 1 });
    expect(crawlers.adminData).toHaveBeenCalledTimes(1);
  });

  it('sections: сначала main, затем разделы только с id и title', () => {
    const { controller } = setup();
    const res = controller.sections();
    expect(res[0]).toEqual({ id: 'main', title: 'Главные цифры' });
    expect(res.slice(1)).toEqual(
      STATS_SECTIONS.map(({ id, title }) => ({ id, title })),
    );
  });

  it('section: main отдаёт главные цифры', async () => {
    const { controller } = setup();
    expect(await controller.section('main')).toEqual({
      id: 'main',
      title: 'Главные цифры',
      text: 'главные цифры',
    });
  });

  it('section: известный id — текст раздела, неизвестный — 404', async () => {
    const { controller } = setup();
    const known = STATS_SECTIONS[0];
    expect(await controller.section(known.id)).toEqual({
      id: known.id,
      title: known.title,
      text: 'текст раздела',
    });
    await expect(controller.section('nope')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
