// Шов «BookingController → IntroBookQuota»: в суточный лимит бесплатной брони
// идут только созданные брони. Атомарность самого счётчика доказана на живом
// Postgres (test/throttle-storage.e2e-spec.ts); здесь счётчик — фейк той же семантики.
import { ConflictException } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { SessionType } from '@prisma/client';
import { BookingController } from './booking.controller';
import { INTRO_BOOK_LIMIT, introQuotaKey } from './intro-book-throttle';
import { BookingIcsService } from './booking-ics.service';
import { IntroBookQuota } from './intro-book-throttle';

function fakeThrottleTable() {
  const rows = new Map<string, { hits: number; blockedUntil: Date | null }>();
  const $queryRaw = jest.fn(
    (_s: TemplateStringsArray, key: string, ...rest: unknown[]) => {
      const limit = rest[rest.length - 2] as number;
      const blockedUntilNew = rest[rest.length - 1] as Date;
      const row = rows.get(key) ?? { hits: 0, blockedUntil: null };
      if (!row.blockedUntil) {
        row.hits += 1;
        if (row.hits > limit) row.blockedUntil = blockedUntilNew;
      }
      rows.set(key, row);
      const expiresAt = new Date(Date.now() + 3_600_000);
      return Promise.resolve([{ ...row, expiresAt }]);
    },
  );
  const updateMany = jest.fn(({ where }: { where: { key: string } }) => {
    const row = rows.get(where.key);
    if (row && row.hits > 0 && !row.blockedUntil) row.hits -= 1;
    return Promise.resolve({ count: 1 });
  });
  return { rows, prisma: { $queryRaw, throttleHit: { updateMany } } };
}

function setup() {
  const table = fakeThrottleTable();
  const booking = { book: jest.fn() };
  const config = { get: jest.fn().mockReturnValue(undefined) };
  const controller = new BookingController(
    {} as any,
    booking as any,
    {} as any,
    new BookingIcsService(table.prisma as any),
    new IntroBookQuota(table.prisma as any),
    config as any,
  );
  const dto = (type?: SessionType) => ({
    startsAt: '2026-12-10T10:00:00.000Z',
    clientName: 'Аня',
    clientContact: '+79990000000',
    acceptedOffer: true,
    pdConsentAccepted: true as const,
    pdConsentDoc: '/booking/consent',
    type,
  });
  const req = { ip: '203.0.113.7' };
  const book = (type?: SessionType) => controller.bookSlot(dto(type), req);
  return { table, booking, book };
}

describe('квота бесплатной брони: считаются только созданные брони', () => {
  it('три отказа «слот занят» запись не закрывают', async () => {
    const { booking, book } = setup();
    booking.book.mockRejectedValue(new ConflictException('Слот уже занят'));
    for (let i = 0; i < INTRO_BOOK_LIMIT + 2; i++) {
      await expect(book()).rejects.toThrow(ConflictException);
    }
    booking.book.mockResolvedValue({ id: 1 });
    await expect(book()).resolves.toEqual({ id: 1 });
  });

  it('три созданные брони закрывают четвёртую на сутки, платная не затронута', async () => {
    const { booking, book, table } = setup();
    booking.book.mockResolvedValue({ id: 1 });
    for (let i = 0; i < INTRO_BOOK_LIMIT; i++) await book(SessionType.INTRO_15);
    await expect(book()).rejects.toThrow(ThrottlerException);
    expect(booking.book).toHaveBeenCalledTimes(INTRO_BOOK_LIMIT);
    await expect(book(SessionType.SESSION_50)).resolves.toEqual({ id: 1 });
    expect(table.rows.size).toBe(1);
  });

  it('ключ — хэш бакета, сырой IP в таблицу не попадает', () => {
    const key = introQuotaKey('ip:203.0.113.7');
    expect(key).toMatch(/^intro-book:[0-9a-f]{32}$/);
    expect(key).not.toContain('203.0.113.7');
  });
});
