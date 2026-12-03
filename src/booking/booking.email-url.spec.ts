// Усиление против выживших мутантов (Stryker waveB): регэксп isEmail и полный
// набор полей payment-URL. Бронь теперь не доходит до Robokassa (решение
// 2026-12-03), но путь нужен старым HELD — гоняем completeCheckout напрямую.
import { Logger } from '@nestjs/common';
import { BookingStatus, SessionType } from '@prisma/client';
import { completeCheckout } from './booking.checkout';

const INSIDE_WINDOW = new Date('2026-07-13T13:00:00Z');

async function bookWithContact(
  clientContact: string,
  siteUrl = 'https://example.com',
) {
  const robokassa = {
    enabled: true,
    buildPaymentUrl: jest.fn(() => 'https://auth.robokassa.ru/pay?x=1'),
  };
  const deps = {
    prisma: {},
    notify: { onAwaitingPayment: jest.fn(async () => undefined) },
    robokassa,
    siteUrl,
    schema: { strings: [] },
    logger: new Logger('test'),
  };
  const booking = {
    id: 100,
    type: SessionType.SESSION_50,
    durationMin: 50,
    status: BookingStatus.HELD,
    amount: 4000,
    currency: 'RUB',
  };
  await completeCheckout(deps as never, booking as never, {
    isFree: false,
    cancelToken: 'tok',
    heldUntil: new Date(INSIDE_WINDOW.getTime() + 900_000),
    startsAt: INSIDE_WINDOW,
    clientContact,
  });
  return (robokassa.buildPaymentUrl.mock.calls as any)[0][0];
}

describe('completeCheckout — isEmail определяет, передаём ли email в Robokassa', () => {
  it.each([
    ['a@b.ru', true, 'простой валидный email'],
    ['a@b.c.ru', true, 'email с поддоменом'],
    ['@maria', false, 'telegram-хендл без email — нет локальной части'],
    ['@b.ru', false, 'нет символов перед @'],
    ['a@.ru', false, 'нет символов между @ и точкой'],
    ['a@b', false, 'нет точки вовсе'],
    ['a@b.', false, 'нет символов после точки (TLD)'],
    ['a b@c.ru', false, 'пробел в локальной части'],
    ['a@b c.ru', false, 'пробел в части домена до точки'],
    ['a@b.c d', false, 'пробел после точки'],
    ['a@b@c.ru', false, 'второй @ в домене до точки'],
    ['a@b.c@d', false, 'второй @ после точки'],
    ['+79991234567', false, 'телефон — точно не email'],
  ])('%s → email передан=%s (%s)', async (contact, expectEmail) => {
    const args = await bookWithContact(contact);
    if (expectEmail) expect(args.email).toBe(contact);
    else expect(args.email).toBeUndefined();
  });
});

describe('completeCheckout — полный объект payment-URL', () => {
  it('successUrl/failUrl строятся от siteUrl', async () => {
    const args = await bookWithContact('a@b.ru', 'https://example.com');
    expect(args.successUrl).toBe('https://example.com/api/payment/success');
    expect(args.failUrl).toBe('https://example.com/api/payment/fail');
  });

  it('desc содержит дату/время сессии в МСК и суффикс "МСК" (не пустая строка)', async () => {
    const args = await bookWithContact('a@b.ru');
    const expectedDate = new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Moscow',
    }).format(INSIDE_WINDOW);
    expect(args.desc).toBe(`Психологическая сессия ${expectedDate} МСК`);
  });

  it('invId в payment-URL равен id брони', async () => {
    const args = await bookWithContact('a@b.ru');
    expect(args.invId).toBe(100); // id брони
  });

  it('amount берётся из Booking.amount, а не хардкодится', async () => {
    const args = await bookWithContact('a@b.ru');
    expect(args.amount).toBe(4000);
  });
});
