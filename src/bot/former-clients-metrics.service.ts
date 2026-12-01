import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AnalyticsEventName } from '../analytics/analytics.constants';
import { formatFormerClientsMetrics } from './former-clients-metrics.format';
import type { FormerClientsMetrics } from './former-clients-metrics.types';

const OPEN_EVENT: AnalyticsEventName = 'cabinet_former_clients_open';

// Счётчики вида «Бывшие клиенты» терапевта для /stats (событие cabinet_former_clients_open
// из AnalyticsEvent, смысл — src/analytics/cabinet-events.constants.ts). Имя типизировано
// AnalyticsEventName: опечатка не даст молча пустой отчёт. Без сырого SQL — count/groupBy через
// Prisma. Образец — screen-share-metrics.service.ts.
@Injectable()
export class FormerClientsMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Готовый текстовый блок для /stats. */
  async render(): Promise<string> {
    return formatFormerClientsMetrics(await this.getMetrics());
  }

  async getMetrics(): Promise<FormerClientsMetrics> {
    const createdAt = { gte: new Date(Date.now() - 30 * 86_400_000) };
    const [on, therapists] = await Promise.all([
      this.prisma.analyticsEvent.count({
        where: { name: OPEN_EVENT, createdAt },
      }),
      // Одна группа на терапевта; анонимная строка (userId null) терапевтом не считается.
      this.prisma.analyticsEvent.groupBy({
        by: ['userId'],
        where: { name: OPEN_EVENT, createdAt, userId: { not: null } },
      }),
    ]);
    return { open30: on, therapists30: therapists.length };
  }
}
