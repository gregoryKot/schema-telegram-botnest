// Зазор 15 мин после личного события календаря и время в пути в выдаче слотов;
// после брони клиента слот можно сразу (slot-gap.ts).
import { ConfigService } from '@nestjs/config';
import type { Interval } from './caldav-busy';
import { SlotService } from './slot.service';

// Вторник 2026-12-15, Иерусалим (UTC+2): окно 7:00–12:00, сессия 50 + буфер 10.
const DAY = new Date('2026-12-15T00:00:00Z');
const RULE = {
  id: 1,
  dayOfWeek: 2,
  startHour: 7,
  startMinute: 0,
  endHour: 12,
  endMinute: 0,
  sessionDuration: 50,
  bufferMin: 10,
  timezone: 'Asia/Jerusalem',
  isActive: true,
};

async function slotsWith(
  busy: Interval[],
  blockBusy = true,
  bookings: any[] = [],
) {
  const prisma: any = {
    availabilityRule: { findMany: jest.fn(async () => [RULE]) },
    bookingSetting: { findUnique: jest.fn(async () => null) },
    slotOverride: { findMany: jest.fn(async () => []) },
    booking: { findMany: jest.fn(async () => bookings) },
  };
  const calendar: any = { getVerifiedBusyTimes: jest.fn(async () => busy) };
  const config = {
    get: (k: string) =>
      k === 'CALENDAR_BLOCK_SLOTS' && blockBusy ? 'true' : undefined,
  } as unknown as ConfigService;
  const slots = await new SlotService(prisma, calendar, config).getSlots(
    DAY,
    DAY,
  );
  return slots.map((s) => s.startsAt.toISOString().slice(11, 16));
}

const ALL = ['05:00', '06:00', '07:00', '08:00', '09:00']; // UTC = 7:00…11:00 местного
const iv = (from: string, to: string, booking?: true): Interval => ({
  start: new Date(`2026-12-15T${from}:00Z`),
  end: new Date(`2026-12-15T${to}:00Z`),
  ...(booking ? { booking } : {}),
});

describe('SlotService — зазор после личного события', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-14T00:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('тренировка кончилась к началу слота — слот скрыт', async () => {
    // Тренировка 8:00–9:00 местного (06–07Z): 9:00 стоит вплотную.
    expect(await slotsWith([iv('06:00', '07:00')])).toEqual([
      '05:00',
      '08:00',
      '09:00',
    ]);
  });

  it('конец личного события за 15 мин до слота — слот есть', async () => {
    expect(await slotsWith([iv('05:50', '06:45')])).toEqual([
      '05:00',
      '07:00',
      '08:00',
      '09:00',
    ]);
  });

  it('дорога до тренировки (уже в начале интервала) скрывает слот перед ней', async () => {
    // Тренировка 10:00 с дорогой 30 мин: занято с 9:30 — слот 9:00–9:50 скрыт.
    expect(await slotsWith([iv('07:30', '09:00')])).toEqual(['05:00', '06:00']);
  });

  it('клиентская бронь вплотную — слот есть (событие брони в календаре и Booking)', async () => {
    const booking = {
      startsAt: new Date('2026-12-15T06:00:00Z'),
      durationMin: 60,
    };
    expect(
      await slotsWith([iv('06:00', '07:00', true)], true, [booking]),
    ).toEqual(['05:00', '07:00', '08:00', '09:00']);
  });

  it('CALENDAR_BLOCK_SLOTS выключен — зазора нет', async () => {
    expect(await slotsWith([iv('06:00', '07:00')], false)).toEqual(ALL);
  });
});
