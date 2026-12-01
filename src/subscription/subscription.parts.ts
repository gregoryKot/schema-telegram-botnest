import { SubscriptionMineService } from './subscription-mine';
import { SubscriptionService } from './subscription.service';

/** Контроллеры и провайдеры подписки для реестра BookingModule. */
export const SUBSCRIPTION_PARTS = {
  providers: [SubscriptionService, SubscriptionMineService],
};
