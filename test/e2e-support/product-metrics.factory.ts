// Сборка ProductMetricsService без DI: вынесена из stats-report.factory.ts (потолок размера, №10).
import { PrismaService } from '../../src/prisma/prisma.service';
import { ProductMetricsService } from '../../src/bot/bot.product-metrics.service';
import { QuizMetricsService } from '../../src/bot/quiz-metrics.service';
import { PracticeLinkMetricsService } from '../../src/bot/practice-link-metrics.service';
import { PracticeMetricsService } from '../../src/bot/practice-metrics.service';
import { CaseMetricsService } from '../../src/bot/case-metrics.service';
import { LinksPageMetricsService } from '../../src/bot/links-page-metrics.service';

export function buildProductMetrics(prisma: PrismaService): ProductMetricsService {
  return new ProductMetricsService(
    prisma,
    new QuizMetricsService(prisma),
    new PracticeLinkMetricsService(prisma),
    new PracticeMetricsService(prisma),
    new CaseMetricsService(prisma),
    new LinksPageMetricsService(prisma),
  );
}
