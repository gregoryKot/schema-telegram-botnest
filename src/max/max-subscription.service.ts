// Подписка оформляется сама: на старте прода и дальше по таймеру — MAX снимает
// её после 8 часов без ответа, повторный запрос лишь обновляет. Живую подписку раз в час сверяет проба maxWebhook.
import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { describeHttpError } from '../channel/channel-http';
import { maxTokenFrom } from '../infra/self-check/probe-max';
import { CatchupTimer } from '../telegram/telegram.catchup-timer';
import { subscribeMaxWebhook } from './max-subscription';

/** Паузы перед попытками (последняя повторяется); первая — ждём слушатель. */
export const ATTEMPT_DELAYS_MS = [10_000, 60_000, 5 * 60_000, 30 * 60_000];
/** Обновление живой подписки: чаще, чем площадка её снимает. */
export const RENEW_MS = 6 * 60 * 60_000;

@Injectable()
export class MaxSubscriptionService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(MaxSubscriptionService.name);
  private readonly timer = new CatchupTimer();
  private closed = false;

  onApplicationBootstrap(): void {
    if (process.env.NODE_ENV !== 'production') return;
    const found = maxTokenFrom(process.env);
    if (found) this.schedule(found.token, 0);
  }

  onModuleDestroy(): void {
    this.closed = true;
    this.timer.clear();
  }

  private schedule(token: string, attempt: number): void {
    const last = ATTEMPT_DELAYS_MS.length - 1;
    this.arm(token, attempt, ATTEMPT_DELAYS_MS[Math.min(attempt, last)]);
  }

  private arm(token: string, attempt: number, delayMs: number): void {
    if (this.closed) return;
    this.timer.arm(() => void this.attempt(token, attempt), delayMs);
  }

  private async attempt(token: string, attempt: number): Promise<void> {
    try {
      await subscribeMaxWebhook(token);
      this.logger.log('Подписка на входящие бота MAX оформлена');
      this.arm(token, 0, RENEW_MS);
    } catch (err) {
      // warn, не error: DM владельцу шлёт проба, если подписки так и нет.
      this.logger.warn(`Подписка MAX: ${describeHttpError(err)}`);
      this.schedule(token, attempt + 1);
    }
  }
}
