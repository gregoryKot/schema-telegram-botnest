import { SubscriptionMineController } from './subscription-mine.controller';
import { SubscriptionMineService } from './subscription-mine';
import { SubscriptionController } from './subscription.controller';
import { SubscriptionService } from './subscription.service';

/** Контроллеры и провайдеры подписки для реестра BookingModule. */
export const SUBSCRIPTION_PARTS = {
  controllers: [SubscriptionController, SubscriptionMineController],
  providers: [SubscriptionService, SubscriptionMineService],
};
