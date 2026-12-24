import { Module } from '@nestjs/common';
import { TelegramService } from './telegram.service';
import { TelegramAdminService } from './telegram.admin.service';
import { TelegramScheduleService } from './telegram.schedule.service';
import { CHANNEL_PROVIDERS } from '../channel/channel.providers';
import { TELEGRAM_ADMIN_CONTROLLERS } from './admin.controllers';
import { TelegramSettingsService } from './telegram.settings.service';
import { TelegramNotifyActionsService } from './telegram.notify-actions.service';
import { TelegramNotifySettingsService } from './telegram.notify-settings.service';
import { TelegramSummaryToggleService } from './telegram.summary-toggle.service';
import { TelegramAdsConsentService } from './telegram.ads-consent';
import { AdsConsentService } from '../bot/ads-consent.service';
import { TelegramQuizService } from './telegram.quiz.service';
import { TelegramLinkService } from './telegram.link.service';
import { TELEGRAM_PROVIDERS } from './telegram.providers';
import { TELEGRAF_BOT } from './telegram.constants';
import { BotModule } from '../bot/bot.module';
import { StatsModule } from '../stats/stats.module';
import { NotificationModule } from '../notification/notification.module';
import { TherapyModule } from '../therapy/therapy.module';
import { AnalyticsModule } from '../analytics/analytics.module';
import { AuthModule } from '../auth/auth.module';
import { WeeklyRepeatScheduler } from '../notification/weekly-repeat.scheduler';
import { PushModule } from '../push/push.module';
import { BroadcastReaperService } from './telegram.broadcast-reaper';

@Module({
  imports: [
    BotModule,
    StatsModule,
    NotificationModule,
    TherapyModule,
    AnalyticsModule,
    AuthModule, // билет привязки: сверку показывает бот (telegram.link.service)
    PushModule, // очередь шлёт и уведомления в приложение
  ],
  controllers: TELEGRAM_ADMIN_CONTROLLERS,
  providers: [
    TelegramService,
    TelegramAdminService,
    TelegramScheduleService,
    TelegramSettingsService,
    TelegramNotifyActionsService,
    TelegramNotifySettingsService,
    TelegramSummaryToggleService,
    TelegramAdsConsentService,
    AdsConsentService, // согласие на рекламу: бот и POST /api/settings
    TelegramQuizService,
    TelegramLinkService,
    WeeklyRepeatScheduler,
    BroadcastReaperService, // running → interrupted после рестарта
    ...TELEGRAM_PROVIDERS,
    ...CHANNEL_PROVIDERS, // канал «ЗВ»: площадки, рассылка, расписание
  ],
  exports: [
    TelegramService,
    TelegramScheduleService,
    TELEGRAF_BOT,
    AdsConsentService,
  ],
})
export class TelegramModule {}
