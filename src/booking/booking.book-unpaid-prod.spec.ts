// Решение владельца 2026-12-03: платная бронь не требует предоплаты ни в одной
// валюте — Robokassa для брони не нужна, 503 «оплата не настроена» невозможен.
// 503 остаётся только для незаданной цены (отказ ДО INSERT, лид владельцу).
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { BookingStatus, SessionType } from '@prisma/client';
import { BookingService } from './booking.service';
import { RULES } from './booking.rules.fixture';
import type { PrismaService } from '../prisma/prisma.service';
import type { BookingNotifyService } from './booking-notify.service';
import type { MeetingService } from './meeting.service';
import type { RobokassaService } from './robokassa.service';
import type { PricingService } from './pricing.service';
import type { ConfigService } from '@nestjs/config';
import type { CronLeaderService } from '../infra/cron-leader.service';

type CreateArgs = { data: Record<string, unknown> };
type TxFn = (tx: unknown) => Promise<unknown>;

// В production crypto без ENCRYPTION_KEY отказывает писать — шифрование к теме
// теста не относится, подменяем его прозрачным.
jest.mock('../utils/crypto', () => ({
  ...jest.requireActual('../utils/crypto'),
  encryptRecord: (d: unknown) => d,
  decryptRecord: (r: unknown) => r,
}));

const FIXED_NOW = new Date('2026-07-13T00:00:00Z');
const INSIDE_WINDOW = new Date(FIXED_NOW.getTime() + 13 * 3_600_000);

function makeService(robokassaEnabled: boolean, price = 4000) {
  const tx = {
    bookingSetting: { findUnique: jest.fn(async () => null) },
    $executeRaw: jest.fn(async () => undefined),
    booking: {
      findMany: jest.fn(async () => []),
      create: jest.fn(async ({ data }: CreateArgs) => ({ id: 100, ...data })),
    },
  };
  const prisma = {
    availabilityRule: { findMany: jest.fn(async () => RULES) },
    bookingSetting: { findUnique: jest.fn(async () => null) },
    slotOverride: { findMany: jest.fn(async () => []) },
    $transaction: jest.fn(async (fn: TxFn) => fn(tx)),
    booking: { updateMany: jest.fn(async () => ({ count: 1 })) },
  };
  const notify = {
    onConfirmed: jest.fn(async () => undefined),
    onAwaitingPayment: jest.fn(async () => undefined),
    notifyAdminBoth: jest.fn(async () => undefined),
  };
  const robokassa = {
    enabled: robokassaEnabled,
    buildPaymentUrl: jest.fn(() => 'https://robokassa.test/pay'),
  };
  const service = new BookingService(
    prisma as unknown as PrismaService,
    notify as unknown as BookingNotifyService,
    {
      hasMeetingForContact: jest.fn(async () => true),
    } as unknown as MeetingService,
    robokassa as unknown as RobokassaService,
    { getPrice: jest.fn(async () => price) } as unknown as PricingService,
    { get: () => undefined } as unknown as ConfigService,
    {
      claimRun: jest.fn().mockResolvedValue(true),
    } as unknown as CronLeaderService,
  );
  return { service, prisma, tx, notify, robokassa };
}

const dto = (type: SessionType) => ({
  clientName: 'Мария',
  clientContact: '@maria',
  acceptedOffer: true,
  startsAt: INSIDE_WINDOW,
  durationMin: type === SessionType.INTRO_15 ? 15 : 50,
  type,
});

describe('BookingService.book — без предоплаты (Robokassa не нужна)', () => {
  const was = process.env.NODE_ENV;
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FIXED_NOW);
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });
  afterEach(() => {
    process.env.NODE_ENV = was;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('РЕГРЕССИЯ 2026-12-03: прод без Robokassa, Europe/Moscow + RUB + SESSION_50 — CONFIRMED, manual, без 503 и Robokassa', async () => {
    process.env.NODE_ENV = 'production';
    const { service, tx, notify, robokassa } = makeService(false);
    const res = await service.book({
      ...dto(SessionType.SESSION_50),
      clientTimeZone: 'Europe/Moscow',
      currency: 'RUB',
    });
    expect(res.status).toBe(BookingStatus.CONFIRMED);
    expect(res.paymentUrl).toBeNull();
    expect(res.heldUntil).toBeNull();
    expect(tx.booking.create.mock.calls[0][0].data).toMatchObject({
      currency: 'RUB',
      amount: 4000,
      heldUntil: null,
    });
    expect(robokassa.buildPaymentUrl).not.toHaveBeenCalled();
    expect(notify.notifyAdminBoth).not.toHaveBeenCalled();
    expect(notify.onAwaitingPayment).not.toHaveBeenCalled();
  });

  it('прод + SESSION_50 без заданной цены: 503, транзакция и INSERT не вызваны, лид владельцу с именем и контактом', async () => {
    process.env.NODE_ENV = 'production';
    const { service, prisma, tx, notify } = makeService(false, 0);
    await expect(service.book(dto(SessionType.SESSION_50))).rejects.toThrow(
      ServiceUnavailableException,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.booking.create).not.toHaveBeenCalled();
    expect(notify.notifyAdminBoth).toHaveBeenCalledTimes(1);
    const [html] = notify.notifyAdminBoth.mock.calls[0] as unknown as [
      { telegram: string; email: string },
    ];
    expect(html.email).toContain('Мария');
    expect(html.email).toContain('@maria');
    expect(html.telegram).not.toContain('@maria');
    expect(notify.onConfirmed).not.toHaveBeenCalled();
  });

  it('контроль: прод + INTRO_15 — бесплатное знакомство подтверждается как раньше', async () => {
    process.env.NODE_ENV = 'production';
    const { service, notify } = makeService(false);
    const res = await service.book(dto(SessionType.INTRO_15));
    expect(res.status).toBe(BookingStatus.CONFIRMED);
    expect(notify.notifyAdminBoth).not.toHaveBeenCalled();
  });

  it('контроль: не прод + SESSION_50 — прежнее автоподтверждение для разработки', async () => {
    process.env.NODE_ENV = 'test';
    const { service } = makeService(false);
    const res = await service.book(dto(SessionType.SESSION_50));
    expect(res.status).toBe(BookingStatus.CONFIRMED);
  });

  it('прод + настроенная Robokassa — всё равно CONFIRMED без ссылки на оплату', async () => {
    process.env.NODE_ENV = 'production';
    const { service, robokassa } = makeService(true);
    const res = await service.book(dto(SessionType.SESSION_50));
    expect(res.status).toBe(BookingStatus.CONFIRMED);
    expect(res.paymentUrl).toBeNull();
    expect(robokassa.buildPaymentUrl).not.toHaveBeenCalled();
  });

  it('прод без Robokassa + SESSION_50 из-за границы: Robokassa не нужна — CONFIRMED, лида об отказе нет', async () => {
    process.env.NODE_ENV = 'production';
    const { service, notify } = makeService(false);
    const res = await service.book({
      ...dto(SessionType.SESSION_50),
      clientTimeZone: 'Asia/Jerusalem',
    });
    expect(res.status).toBe(BookingStatus.CONFIRMED);
    expect(res.paymentUrl).toBeNull();
    expect(notify.notifyAdminBoth).not.toHaveBeenCalled();
    expect(notify.onConfirmed).toHaveBeenCalledTimes(1);
  });
});
