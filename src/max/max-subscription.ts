// Подписка бота MAX на входящие: POST /subscriptions оформляет или обновляет
// её, GET — список. Отказ приходит и с HTTP 200 (`success: false`).
import { getJson, postJson } from '../channel/channel-http';
import { maxDispatcher } from '../channel/targets/max-ca';
import {
  SUBSCRIPTIONS_URL,
  webhookSecret,
  webhookUrl,
} from './max-webhook.config';

/** Бросает, если площадка подписку не приняла. */
export async function subscribeMaxWebhook(
  token: string,
  post: typeof postJson = postJson,
): Promise<void> {
  const res = await post(
    SUBSCRIPTIONS_URL,
    {
      url: webhookUrl(),
      update_types: ['message_created'],
      secret: webhookSecret(token),
    },
    { authorization: token },
    { dispatcher: maxDispatcher() },
  );
  if (res.success !== true) {
    const why = typeof res.message === 'string' ? res.message : 'без причины';
    throw new Error(`MAX не принял подписку: ${why.slice(0, 200)}`);
  }
}

/** Есть ли наш адрес в ответе GET /subscriptions. */
export function hasOurWebhook(res: Record<string, unknown>): boolean {
  const list = res.subscriptions;
  return (
    Array.isArray(list) &&
    list.some((s: { url?: unknown } | null) => s?.url === webhookUrl())
  );
}

export async function fetchOurWebhook(
  token: string,
  timeoutMs: number,
  get: typeof getJson = getJson,
): Promise<boolean> {
  return hasOurWebhook(
    await get(SUBSCRIPTIONS_URL, {
      headers: { authorization: token },
      dispatcher: maxDispatcher(),
      timeoutMs,
    }),
  );
}
