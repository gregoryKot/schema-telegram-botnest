// Точные утверждения против выживших мутантов (Stryker) в booking.service.ts и
// booking.checkout.ts: SITE_URL, тексты логов, граница отмены, ветка dev-подтверждения.
import { Logger } from '@nestjs/common';
import { BookingStatus, SessionType } from '@prisma/client';
import { BookingService } from './booking.service';
import { completeCheckout } from './booking.checkout';
import { MIN_CANCEL_LEAD_HOURS } from './booking.config';

const NOW = new Date('2026-07-13T00:00:00Z');

function makeService(
  opts: { env?: Record<string, string>; row?: any; expiring?: any[] } = {},
) {
  const state = { row: opts.row ? { ...opts.row } : null };
  const prisma: any = {
    booking: {
      findUnique: jest.fn(async () => state.row),
      findMany: jest.fn(async () => opts.expiring ?? []),
      updateMany: jest.fn(async ({ data }: any) => {
        if (state.row) Object.assign(state.row, data);
        return { count: 1 };
      }),
    },
  };
  const notify = {
    onCancelled: jest.fn(async () => undefined),
    onConfirmed: jest.fn(async () => undefined),
    notifyExpired: jest.fn(async () => undefined),
  };
  const service = new BookingService(
    prisma,
    notify as any,
    {} as any,
    {} as any,
    {} as any,
    { get: (k: string) => opts.env?.[k] } as any,
    { claimRun: jest.fn().mockResolvedValue(true) } as any,
  );
  return { service, prisma, notify };
}

const bookingRow = (over: Record<string, unknown> = {}) => ({
  id: 5,
  status: BookingStatus.HELD,
  startsAt: new Date(NOW.getTime() + 48 * 3_600_000),
  durationMin: 50,
  calDavUid: null,
  clientName: 'Мария',
  clientContact: '@maria',
  cancelToken: 'tok',
  ...over,
});

describe('BookingService — SITE_URL', () => {
  const siteUrl = (env?: Record<string, string>) =>
    (makeService({ env }).service as any).siteUrl;

  it('не задан — дефолтный домен', () => {
    expect(siteUrl()).toBe('https://kotlarewski.gr');
  });
  it('хвостовой слэш срезается, середина не трогается', () => {
    expect(siteUrl({ SITE_URL: 'https://example.com/' })).toBe(
      'https://example.com',
    );
    expect(siteUrl({ SITE_URL: 'https://example.com/a/b' })).toBe(
      'https://example.com/a/b',
    );
  });
});

describe('BookingService — отмена, подтверждение, истечение', () => {
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  });
  afterEach(() => {
    jest.useRealTimers();
    log.mockRestore();
  });

  it('слот ровно через MIN_CANCEL_LEAD_HOURS — отмена проходит, лог «CANCELLED»', async () => {
    const startsAt = new Date(
      NOW.getTime() + MIN_CANCEL_LEAD_HOURS * 3_600_000,
    );
    const { service } = makeService({ row: bookingRow({ startsAt }) });
    await expect(service.cancel('tok')).resolves.toEqual({ ok: true });
    expect(log).toHaveBeenCalledWith('Booking 5 CANCELLED');
  });

  it('на 1 мс раньше границы — CANCEL_TOO_LATE, ничего не пишется', async () => {
    const startsAt = new Date(
      NOW.getTime() + MIN_CANCEL_LEAD_HOURS * 3_600_000 - 1,
    );
    const { service, prisma } = makeService({ row: bookingRow({ startsAt }) });
    await expect(service.cancel('tok')).rejects.toThrow('CANCEL_TOO_LATE');
    expect(prisma.booking.updateMany).not.toHaveBeenCalled();
  });

  it('уже CANCELLED внутри окна — идемпотентный успех до проверки окна, без записи и уведомлений', async () => {
    const { service, prisma, notify } = makeService({
      row: bookingRow({
        status: BookingStatus.CANCELLED,
        startsAt: new Date(NOW.getTime() + 3_600_000),
      }),
    });
    await expect(service.cancel('tok')).resolves.toEqual({ ok: true });
    expect(prisma.booking.updateMany).not.toHaveBeenCalled();
    expect(notify.onCancelled).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it('confirm логирует «Booking N CONFIRMED»', async () => {
    const { service } = makeService({ row: bookingRow() });
    await expect(service.confirm(5)).resolves.toEqual({ ok: true });
    expect(log).toHaveBeenCalledWith('Booking 5 CONFIRMED');
  });

  it('expireHolds логирует число истёкших', async () => {
    const expiring = [
      { id: 11, status: BookingStatus.HELD, clientName: 'А' },
      { id: 12, status: BookingStatus.HELD, clientName: 'Б' },
    ];
    const { service, notify } = makeService({ expiring });
    await service.expireHolds();
    expect(log).toHaveBeenCalledWith('Expired 2 HELD booking(s)');
    expect(notify.notifyExpired).toHaveBeenCalledTimes(1);
  });
});

describe('completeCheckout — Robokassa выключена (dev)', () => {
  it('HELD → CONFIRMED одним CAS-апдейтом и onConfirmed', async () => {
    const updateMany = jest.fn(async () => ({ count: 1 }));
    const onConfirmed = jest.fn(async () => undefined);
    const deps = {
      prisma: { booking: { updateMany } },
      notify: { onConfirmed },
      robokassa: { enabled: false, buildPaymentUrl: jest.fn() },
      siteUrl: 'https://example.com',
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
    const res = await completeCheckout(deps as never, booking as never, {
      isFree: false,
      manual: false,
      cancelToken: 'tok',
      heldUntil: new Date(NOW.getTime() + 900_000),
      startsAt: new Date(NOW.getTime() + 13 * 3_600_000),
      clientContact: '@maria',
    });
    expect(updateMany).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledWith({
      where: { id: 100, status: BookingStatus.HELD },
      data: { status: BookingStatus.CONFIRMED, heldUntil: null },
    });
    expect(onConfirmed).toHaveBeenCalledTimes(1);
    expect(deps.robokassa.buildPaymentUrl).not.toHaveBeenCalled();
    expect(res).toMatchObject({
      status: BookingStatus.CONFIRMED,
      paymentUrl: null,
      heldUntil: null,
      cancelToken: 'tok',
    });
  });
});
