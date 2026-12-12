// SlotService при явном шаге: бронь закрывает слоты вместе с перерывом
// bufferMin с обеих сторон; без настройки — прежняя почасовая сетка.
import { ConfigService } from '@nestjs/config';
import { BookingStatus } from '@prisma/client';
import { SlotService } from './slot.service';

const RULE = {
  id: 1,
  dayOfWeek: 1,
  startHour: 10,
  startMinute: 0,
  endHour: 19,
  endMinute: 0,
  sessionDuration: 50,
  bufferMin: 10,
  timezone: 'Europe/Moscow',
  isActive: true,
};
const MONDAY = new Date('2026-07-13T00:00:00Z');

function makeService(step: string | null, bookings: any[]) {
  const prisma: any = {
    availabilityRule: { findMany: jest.fn(async () => [RULE]) },
    bookingSetting: {
      findUnique: jest.fn(async () => (step ? { value: step } : null)),
    },
    slotOverride: { findMany: jest.fn(async () => []) },
    booking: { findMany: jest.fn(async () => bookings) },
  };
  const calDav: any = { getBusyTimes: jest.fn(async () => []) };
  const config = { get: () => undefined } as unknown as ConfigService;
  return new SlotService(prisma, calDav, config);
}

// Бронь 12:30 МСК (09:30Z), 50 мин.
const BOOKING = {
  startsAt: new Date('2026-07-13T09:30:00Z'),
  durationMin: 50,
  status: BookingStatus.CONFIRMED,
};

describe('SlotService.getSlots — шаг начала слотов', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-07-12T12:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  const hhmm = (slots: { startsAt: Date }[]) =>
    slots.map((s) => s.startsAt.toISOString().slice(11, 16));

  it('шаг 30: бронь 12:30–13:20 закрывает 12:00, 12:30, 13:00; 11:30 и 13:30 открыты (перерыв 10 мин)', async () => {
    const got = hhmm(
      await makeService('30', [BOOKING]).getSlots(MONDAY, MONDAY),
    );
    // МСК→UTC: 11:30=08:30, 12:00=09:00, 12:30=09:30, 13:00=10:00, 13:30=10:30.
    expect(got).toContain('08:30');
    expect(got).toContain('10:30');
    for (const closed of ['09:00', '09:30', '10:00']) {
      expect(got).not.toContain(closed);
    }
  });

  it('шаг 30: бронь 12:25 — слот 11:30–12:20 закрыт (зазор 5 мин < перерыва 10), 11:00 открыт', async () => {
    // Слот и бронь не пересекаются, но зазор меньше bufferMin: закрывает только pad.
    const near = { ...BOOKING, startsAt: new Date('2026-07-13T09:25:00Z') };
    const got = hhmm(await makeService('30', [near]).getSlots(MONDAY, MONDAY));
    expect(got).not.toContain('08:30');
    expect(got).toContain('08:00');
  });

  it('без настройки: прежняя почасовая сетка, бронь 12:30 закрывает 12:00 и 13:00 (как раньше)', async () => {
    const got = hhmm(
      await makeService(null, [BOOKING]).getSlots(MONDAY, MONDAY),
    );
    expect(got).toEqual([
      '07:00',
      '08:00',
      '11:00',
      '12:00',
      '13:00',
      '14:00',
      '15:00',
    ]);
  });
});
