// Подписка на входящие MAX: чем подписались, тем же секретом и пускаем.
import { readFileSync } from 'fs';
import { join } from 'path';
import { Logger } from '@nestjs/common';
import * as subscription from './max-subscription';
import {
  ATTEMPT_DELAYS_MS,
  MaxSubscriptionService,
  RENEW_MS,
} from './max-subscription.service';
import { isFromMax } from './max-webhook.config';

const recorded = JSON.parse(
  readFileSync(
    join(__dirname, '../../test/fixtures/recorded/max-subscriptions.json'),
    'utf8',
  ),
) as Record<string, unknown>;

describe('подписка вебхука MAX', () => {
  it('секрет из подписки открывает вебхук, чужой и пустой — нет', async () => {
    const post = jest.fn().mockResolvedValue({ success: true });
    await subscription.subscribeMaxWebhook('tok', post);
    const [url, body, headers] = post.mock.calls[0];
    expect(url).toBe('https://platform-api2.max.ru/subscriptions');
    expect(headers).toEqual({ authorization: 'tok' });
    expect(body.url).toBe('https://schemehappens.ru/api/max/webhook');
    expect(body.secret).toMatch(/^[A-Za-z0-9-]{5,256}$/);
    expect(body.secret).not.toContain('tok');
    const env = { MAX_BOT_TOKEN: 'tok' };
    expect(isFromMax(body.secret, env)).toBe(true);
    expect(isFromMax(body.secret, { MAX_BOT_TOKEN: 'other' })).toBe(false);
    expect(isFromMax('x'.repeat(64), env)).toBe(false);
    expect(isFromMax(undefined, env)).toBe(false);
    expect(isFromMax(body.secret, {})).toBe(false);
  });

  it('отказ с HTTP 200 (success: false) — ошибка с причиной', async () => {
    const post = jest
      .fn()
      .mockResolvedValue({ success: false, message: 'bad url' });
    await expect(subscription.subscribeMaxWebhook('t', post)).rejects.toThrow(
      'bad url',
    );
  });

  it('находит свой адрес в ответе площадки, чужой не принимает', () => {
    expect(subscription.hasOurWebhook(recorded)).toBe(true);
    expect(
      subscription.hasOurWebhook({ subscriptions: [{ url: 'https://x.ru' }] }),
    ).toBe(false);
    expect(subscription.hasOurWebhook({})).toBe(false);
  });
});

describe('MaxSubscriptionService', () => {
  const env = process.env;
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    process.env = { ...env, NODE_ENV: 'production', MAX_BOT_TOKEN: 'tok' };
  });
  afterEach(() => {
    process.env = env;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('сбой — повтор с паузой, успех — обновляем раз в 6 часов', async () => {
    const subscribe = jest
      .spyOn(subscription, 'subscribeMaxWebhook')
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValue(undefined);
    new MaxSubscriptionService().onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(ATTEMPT_DELAYS_MS[0]);
    expect(subscribe.mock.calls).toEqual([['tok']]);
    await jest.advanceTimersByTimeAsync(ATTEMPT_DELAYS_MS[1]);
    expect(subscribe.mock.calls).toEqual([['tok'], ['tok']]);
    await jest.advanceTimersByTimeAsync(RENEW_MS - 1);
    expect(subscribe.mock.calls).toHaveLength(2);
    await jest.advanceTimersByTimeAsync(1);
    expect(subscribe.mock.calls).toEqual([['tok'], ['tok'], ['tok']]);
  });

  it('площадка лежит долго — попытки не кончаются', async () => {
    const subscribe = jest
      .spyOn(subscription, 'subscribeMaxWebhook')
      .mockRejectedValue(new Error('network'));
    new MaxSubscriptionService().onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(3 * 60 * 60_000);
    expect(subscribe.mock.calls.length).toBeGreaterThan(
      ATTEMPT_DELAYS_MS.length,
    );
    expect(subscribe).toHaveBeenLastCalledWith('tok');
  });

  it('не прод, нет токена или приложение закрылось — в сеть не ходит', async () => {
    const subscribe = jest
      .spyOn(subscription, 'subscribeMaxWebhook')
      .mockResolvedValue(undefined);
    const closed = new MaxSubscriptionService();
    closed.onApplicationBootstrap();
    closed.onModuleDestroy();
    process.env.NODE_ENV = 'test';
    new MaxSubscriptionService().onApplicationBootstrap();
    process.env.NODE_ENV = 'production';
    process.env.MAX_BOT_TOKEN = '';
    process.env.HEALTHY_ADULT_MAX_TOKEN = '';
    new MaxSubscriptionService().onApplicationBootstrap();
    await jest.advanceTimersByTimeAsync(60 * 60_000);
    expect(subscribe.mock.calls).toEqual([]);
  });
});
