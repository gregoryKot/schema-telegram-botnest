// Адрес и секрет вебхука бота MAX (dev.max.ru/docs-api, POST /subscriptions).
// Секрет выводится из токена бота: отдельной переменной, которую надо
// ротировать вместе с токеном, нет, а подписку приложение оформляет само.
import { createHmac, timingSafeEqual } from 'crypto';
import { maxTokenFrom } from '../infra/self-check/probe-max';
import { APP_URL } from '../telegram/telegram.constants';

type Env = Record<string, string | undefined>;

export const SUBSCRIPTIONS_URL = 'https://platform-api2.max.ru/subscriptions';
export const WEBHOOK_PATH = 'api/max/webhook';
/** Express отдаёт имена заголовков в нижнем регистре. */
export const SECRET_HEADER = 'x-max-bot-api-secret';

export function webhookUrl(): string {
  return `${APP_URL}/${WEBHOOK_PATH}`;
}

/** 64 hex-знака — в пределах «5–256, латиница, цифры, дефис». */
export function webhookSecret(token: string): string {
  return createHmac('sha256', token).update('max-webhook-secret').digest('hex');
}

/** Прислала ли запрос площадка. Без токена не верим никому. */
export function isFromMax(header: unknown, env: Env = process.env): boolean {
  const found = maxTokenFrom(env);
  if (!found || typeof header !== 'string') return false;
  const expected = Buffer.from(webhookSecret(found.token));
  const got = Buffer.from(header);
  return got.length === expected.length && timingSafeEqual(got, expected);
}
