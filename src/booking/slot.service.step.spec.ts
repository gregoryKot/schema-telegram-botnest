// SlotService: после брони клиента перерыва нет — следующий слот сразу;
// зазор 15 мин — только после личного события календаря (slot-gap.ts).
import { ConfigService } from '@nestjs/config';
import { BookingStatus } from '@prisma/client';
import { SlotService } from './slot.service';

const RULE = {
  id: 1,
  dayOfWeek: 1,
  startHour: 9,
  startMinute: 0,
  endHour: 19,
  endMinute: 0,
  sessionDuration: 50,
  bufferMin: 10,
  timezone: 'Europe/Moscow',
  isActive: true,
};
const MONDAY = new Date('2026-07-13T00:00:00Z');

function makeService(step: string | null, bookings: any[], busy: any[] = []) {
  const prisma: any = {
    availabilityRule: { findMany: jest.fn(async () => [RULE]) },
    bookingSetting: {
      findUnique: jest.fn(async () => (step ? { value: step } : null)),
    },
    slotOverride: { findMany: jest.fn(async () => []) },
    booking: { findMany: jest.fn(async () => bookings) },
  };
  const calDav: any = { getVerifiedBusyTimes: jest.fn(async () => busy) };
  const config = {
    get: (k: string) => (k === 'CALENDAR_BLOCK_SLOTS' ? 'true' : undefined),
  } as unknown as ConfigService;
  return new SlotService(prisma, calDav, config);
}

// Клиент 9:00–9:50 МСК (06:00Z), 50 мин.
const BOOKING = {
  startsAt: new Date('2026-07-13T06:00:00Z'),
  durationMin: 50,
  status: BookingStatus.CONFIRMED,
};

describe('SlotService.getSlots — шаг начала слотов без перерыва после клиента', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-07-12T12:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  // Первый слот после 9:00 МСК, в UTC.
  const firstAfter = (slots: { startsAt: Date }[]) =>
    slots
      .map((s) => s.startsAt.toISOString().slice(11, 16))
      .filter((t) => t > '06:00')[0];

  it.each([
    ['15', '07:00'],
    ['30', '07:00'],
  ])(
    'шаг %s: после клиента 9:00–9:50 — сразу 10:00 МСК',
    async (step, want) => {
      const got = await makeService(step, [BOOKING]).getSlots(MONDAY, MONDAY);
      expect(firstAfter(got)).toBe(want);
    },
  );

  it('шаг не выбран: прежние почасовые слоты, бронь закрывает только 9:00', async () => {
    const got = await makeService(null, [BOOKING]).getSlots(MONDAY, MONDAY);
    // 10:00…18:00 МСК = 07:00…15:00Z.
    expect(got.map((s) => s.startsAt.toISOString().slice(11, 16))).toEqual([
      '07:00',
      '08:00',
      '09:00',
      '10:00',
      '11:00',
      '12:00',
      '13:00',
      '14:00',
      '15:00',
    ]);
  });

  it('шаг 15: личное событие до 9:50 — первый слот 10:15 (зазор 15 остаётся)', async () => {
    const personal = {
      start: new Date('2026-07-13T06:00:00Z'),
      end: new Date('2026-07-13T06:50:00Z'),
    };
    const got = await makeService('15', [], [personal]).getSlots(
      MONDAY,
      MONDAY,
    );
    expect(firstAfter(got)).toBe('07:15');
  });
});
