import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  sanitizeCrawlerMeta,
  type CrawlerVisitMeta,
} from '../analytics/crawler-visit.meta';
import { CRAWLER_EVENT } from '../analytics/crawler-hits.service';
import { crawlerLabel } from '../analytics/crawler-bots';
import {
  CRAWLER_WINDOW_DAYS,
  aggregateCrawlerVisits,
  formatCrawlerMetrics,
  type CrawlerBotSummary,
  type CrawlerMetrics,
} from '../bot/crawler-metrics.format';

/** Ответ GET /api/analytics/admin/crawlers; копия — shared/src/analytics/crawlers.ts
 *  (сверка — crawler-metrics.parity.spec.ts). */
export interface AdminCrawlers {
  days: number;
  bots: (CrawlerBotSummary & { label: string })[];
}

const DAY_MS = 86_400_000;

// Счётчики для /stats: событие crawler_visits (заходы роботов нейросетей, раз
// в час с каждого инстанса — src/analytics/crawler-hits.ts). Свой домен — свой
// файл (правило №10).
//
// Без сырого SQL (правило №18): строк не больше «робот × раздел × сайт» в час
// на инстанс, за неделю — сотни; сложить их в коде дешевле, чем заводить
// $queryRaw с живым спеком. Индекс (name, createdAt) отбирает их сразу.
@Injectable()
export class CrawlerMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Готовый текстовый блок для /stats. */
  async render(): Promise<string> {
    return formatCrawlerMetrics(await this.getMetrics());
  }

  /** Для вкладки «Поиск и роботы» админки: те же цифры, что в /stats. */
  async adminData(): Promise<AdminCrawlers> {
    const { bots } = await this.getMetrics();
    return {
      days: CRAWLER_WINDOW_DAYS,
      bots: bots.map((b) => ({ ...b, label: crawlerLabel(b.bot) })),
    };
  }

  async getMetrics(): Promise<CrawlerMetrics> {
    // userId: null — строки пишет только сервер. POST /api/event пишет с
    // userId клиента, такие в отчёт не берём; meta сверяется теми же
    // закрытыми списками, что и при записи.
    const rows = await this.prisma.analyticsEvent.findMany({
      where: {
        name: CRAWLER_EVENT,
        userId: null,
        createdAt: { gte: new Date(Date.now() - CRAWLER_WINDOW_DAYS * DAY_MS) },
      },
      select: { meta: true },
    });
    const visits = rows
      .map((r) => sanitizeCrawlerMeta(r.meta))
      .filter((m): m is CrawlerVisitMeta => m !== undefined);
    return aggregateCrawlerVisits(visits);
  }
}
