import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { MaxInboundService } from './max-inbound.service';
import { MaxSubscriptionService } from './max-subscription.service';
import { MaxWebhookController } from './max-webhook.controller';

/** Входящие сообщения бота MAX: вебхук, ответ, подписка на события. */
@Module({
  imports: [AnalyticsModule],
  controllers: [MaxWebhookController],
  providers: [MaxInboundService, MaxSubscriptionService],
})
export class MaxModule {}
