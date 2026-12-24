// Статистика /stats: читает данные приложения, сама никому в bot/ не нужна.
import { Module } from '@nestjs/common';
import { BotModule } from '../bot/bot.module';
import { BotAdminStatsService } from './bot.admin-stats.service';
import { ProductMetricsService } from './bot.product-metrics.service';
import { CrawlerMetricsService } from './crawler-metrics.service';
import { SearchEnginesMetricsService } from './search-engines-metrics.service';
import { INTERNAL_PROVIDERS } from './stats.internal-providers';
import { StatsReportService } from './stats-report.service';

const EXPORTED_PROVIDERS = [
  BotAdminStatsService,
  ProductMetricsService,
  StatsReportService,
  SearchEnginesMetricsService,
  CrawlerMetricsService,
];

@Module({
  imports: [BotModule],
  providers: [...EXPORTED_PROVIDERS, ...INTERNAL_PROVIDERS],
  exports: EXPORTED_PROVIDERS,
})
export class StatsModule {}
