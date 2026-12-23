// Доходят ли до нас сообщения боту MAX: площадка снимает подписку после
// 8 часов без ответа, и кризисная карточка (правило №7) молча пропадает.
import { describeHttpError } from '../../channel/channel-http';
import { fetchOurWebhook } from '../../max/max-subscription';
import { maxTokenFrom } from './probe-max';
import { Probe } from './types';

const TIMEOUT_MS = 8_000;

export function maxWebhookProbe(
  env: Record<string, string | undefined> = process.env,
  fetchOurs: typeof fetchOurWebhook = fetchOurWebhook,
): Probe {
  return {
    id: 'maxWebhook',
    title: 'Сообщения боту MAX',
    reportInHealth: false, // внешняя площадка — как у пробы max
    retryOnce: true,
    async run() {
      const found = maxTokenFrom(env);
      // Подписку оформляет только прод (max-subscription.service.ts).
      if (!found || env.NODE_ENV !== 'production')
        return { ok: true, detail: 'не настроено' };
      try {
        return (await fetchOurs(found.token, TIMEOUT_MS))
          ? { ok: true, detail: 'подписка на входящие на месте' }
          : {
              ok: false,
              detail:
                'MAX не шлёт нам сообщения бота: подписки нет, кризисная ' +
                'карточка не ответит — приложение оформляет её само, повторяется — сверить токен и логи',
            };
      } catch (e) {
        return { ok: false, detail: `MAX: ${describeHttpError(e)}` };
      }
    },
  };
}
