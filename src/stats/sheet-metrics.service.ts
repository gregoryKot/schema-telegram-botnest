import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { formatSheetMetrics, SheetMetrics } from './sheet-metrics.format';

// Скачанные печатные листы для /stats: событие sheet_download из AnalyticsEvent.
@Injectable()
export class SheetMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Готовый текстовый блок для /stats. */
  async render(): Promise<string> {
    return formatSheetMetrics(await this.getMetrics());
  }

  async getMetrics(): Promise<SheetMetrics> {
    const base = {
      name: 'sheet_download',
      createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) },
    };
    const count = (path: string, equals: string | boolean) =>
      this.prisma.analyticsEvent.count({
        where: { ...base, meta: { path: [path], equals } },
      });
    const [blank30, filled30, task, assign] = await Promise.all([
      count('filled', false),
      count('filled', true),
      count('place', 'task'),
      count('place', 'assign'),
    ]);
    return { blank30, filled30, forClient30: task + assign };
  }
}
