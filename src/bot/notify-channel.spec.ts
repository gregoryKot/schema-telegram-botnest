// Выбор канала уведомления (notify-channel.ts) — одна функция на очередь и на
// экран настроек (правило №4). Здесь: само правило, ответ экрану и фильтр
// планировщика с ключами VAPID и без.
import { generateVAPIDKeys } from 'web-push';
import { notifyAudience, notifyChannel, notifyRouteOf } from './notify-channel';
import { toSendSettings } from './send-settings';

const base = {
  id: 1_000_000_000_000_001n,
  notifyTimezone: 'Europe/Moscow',
  notifyQuietStart: 22,
  notifyQuietEnd: 8,
  addressForm: null,
};

describe('notifyChannel', () => {
  it.each([
    [true, 42n, 'push'], // пуш выигрывает у Telegram намеренно
    [true, null, 'push'],
    [false, 42n, 'telegram'],
    [false, null, null],
  ] as const)('hasPush=%s chatId=%s → %s', (hasPush, chatId, channel) => {
    expect(notifyChannel({ hasPush, chatId })).toBe(channel);
  });

  it.each([
    [{ hasPush: false, chatId: null }, true, 'max'],
    [{ hasPush: false, chatId: null }, false, null], // токена бота MAX нет
    [{ hasPush: false, chatId: 42n }, true, 'telegram'], // приоритет прежний
    [{ hasPush: true, chatId: null }, true, 'push'],
  ] as const)('MAX привязан: %o, бот MAX есть=%s → %s', (s, ready, ch) => {
    expect(notifyChannel({ ...s, maxUserId: '9001' }, ready)).toBe(ch);
  });
});

describe('notifyRouteOf — ответ экрану по тем же настройкам, что у очереди', () => {
  it('веб-аккаунт с подпиской: push, Telegram не привязан', () => {
    expect(notifyRouteOf(toSendSettings(base, true))).toEqual({
      channel: 'push',
      telegramLinked: false,
    });
  });

  it('привязан Telegram и есть подписка: push, но Telegram виден («вместо Telegram»)', () => {
    const s = toSendSettings(
      { ...base, authProviders: [{ providerId: '77' }] },
      true,
    );
    expect(notifyRouteOf(s)).toEqual({ channel: 'push', telegramLinked: true });
  });

  it('привязки Telegram и MAX вперемешку (новые первыми) — у каждого берётся самая новая', () => {
    const s = toSendSettings({
      ...base,
      authProviders: [
        { provider: 'max', providerId: '9002' },
        { provider: 'telegram', providerId: '78' },
        { provider: 'max', providerId: '9001' },
        { provider: 'telegram', providerId: '77' },
      ],
    });
    expect([s.chatId, s.maxUserId]).toEqual([78n, '9002']);
  });

  it('старый номер бота сам себе адрес, пока Telegram не отвязан в кабинете', () => {
    const tg = { ...base, id: 77n };
    expect(notifyRouteOf(toSendSettings(tg)).telegramLinked).toBe(true);
    const unlinked = toSendSettings({ ...tg, telegramUnlinkedAt: new Date() });
    expect(notifyRouteOf(unlinked)).toEqual({
      channel: null,
      telegramLinked: false,
    });
  });

  it('только MAX — адреса Telegram нет, MAX есть', () => {
    const s = toSendSettings({
      ...base,
      authProviders: [{ provider: 'max', providerId: '9001' }],
    });
    expect([s.chatId, s.maxUserId]).toEqual([null, '9001']);
  });

  it('строки нет — некуда', () => {
    expect(notifyRouteOf(undefined)).toEqual({
      channel: null,
      telegramLinked: false,
    });
  });
});

describe('notifyAudience — кого рассматривает планировщик', () => {
  const env = process.env;
  afterEach(() => {
    process.env = env;
  });

  it('без ключей VAPID — только Telegram-ветка', () => {
    process.env = { ...env, VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '' };
    const audience = notifyAudience(false);
    expect(audience).toHaveLength(1);
    expect(audience[0]).toMatchObject({ botBlockedAt: null });
  });

  it('с ключами — подписчики в выборке и без Telegram, и с заблокированным ботом', () => {
    const k = generateVAPIDKeys();
    process.env = {
      ...env,
      VAPID_PUBLIC_KEY: k.publicKey,
      VAPID_PRIVATE_KEY: k.privateKey,
    };
    const audience = notifyAudience(false);
    expect(audience).toHaveLength(2);
    expect(audience[1]).toEqual({ pushSubscriptions: { some: {} } });
    expect(audience[1]).not.toHaveProperty('botBlockedAt');
  });

  it('с токеном бота MAX — привязавшие MAX в выборке без Telegram и подписки', () => {
    process.env = { ...env, VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '' };
    const audience = notifyAudience(true);
    expect(audience).toEqual([
      expect.objectContaining({ botBlockedAt: null }),
      { authProviders: { some: { provider: 'max' } } },
    ]);
  });
});
