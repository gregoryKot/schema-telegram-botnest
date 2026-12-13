// Второй рубеж против записи поверх личного события владельца (аудит 2026-10,
// docs/open/audit-2026-10.md «Запись поверх личного события…»): при
// CALENDAR_BLOCK_SLOTS=true POST book сверяется с занятостью календаря, а не
// только с бронями. Fail-closed — решение владельца: календарь упал или молчит
// дольше таймаута — запись закрыта (503), warn в лог.
import { ConflictException, Logger } from '@nestjs/common';
import { CalendarUnavailableException } from './calendar-unavailable';
import {
  assertCalendarFree,
  calendarGuard,
  CALENDAR_CHECK_TIMEOUT_MS,
} from './booking-calendar-guard';

const START = new Date('2026-11-20T10:00:00Z');
const SLOT = { startsAt: START, durationMin: 50 };
const at = (iso: string) => new Date(iso);

function logger() {
  const l = new Logger('test');
  const warn = jest.spyOn(l, 'warn').mockImplementation(() => undefined);
  return { l, warn };
}

describe('assertCalendarFree', () => {
  it('слот пересекает событие календаря — 409 с тем же текстом, что «время заняли»', async () => {
    const cal = {
      getBusyTimes: jest.fn(async () => [
        { start: at('2026-11-20T10:30:00Z'), end: at('2026-11-20T11:30:00Z') },
      ]),
    };
    const { l } = logger();
    const err = await assertCalendarFree(cal, SLOT, l).catch((e) => e);
    expect(err).toBeInstanceOf(ConflictException);
    expect((err as ConflictException).message).toBe('Slot already taken');
    // Окно запроса — слот и зазор перед ним (slot-gap.ts): кэш нарежет его из широкого окна.
    expect(cal.getBusyTimes).toHaveBeenCalledWith(
      at('2026-11-20T09:45:00Z'),
      at('2026-11-20T10:50:00Z'),
    );
  });

  it('личное событие кончилось за 15 мин до слота — запись проходит', async () => {
    const cal = {
      getBusyTimes: jest.fn(async () => [
        { start: at('2026-11-20T09:00:00Z'), end: at('2026-11-20T09:45:00Z') },
      ]),
    };
    await expect(
      assertCalendarFree(cal, SLOT, logger().l),
    ).resolves.toBeUndefined();
  });

  it('личное событие встык — 409 (нужен зазор); событие брони встык — проходит', async () => {
    const personal = { start: at('2026-11-20T09:00:00Z'), end: START };
    const personalCal = {
      getBusyTimes: jest.fn(async () => [personal]),
    };
    await expect(
      assertCalendarFree(personalCal, SLOT, logger().l),
    ).rejects.toBeInstanceOf(ConflictException);
    const cal = {
      getBusyTimes: jest.fn(async () => [
        { ...personal, booking: true as const },
      ]),
    };
    await expect(
      assertCalendarFree(cal, SLOT, logger().l),
    ).resolves.toBeUndefined();
  });

  it('календарь упал — 503 CalendarUnavailableException, warn в лог', async () => {
    const cal = {
      getBusyTimes: jest.fn(async () => {
        throw new Error('fetch failed');
      }),
    };
    const { l, warn } = logger();
    await expect(assertCalendarFree(cal, SLOT, l)).rejects.toBeInstanceOf(
      CalendarUnavailableException,
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('booking refused: fetch failed'),
    );
  });

  it('календарь молчит дольше таймаута — 503, не ждёт iCloud', async () => {
    jest.useFakeTimers();
    try {
      const cal = {
        getBusyTimes: jest.fn(() => new Promise<never>(() => {})),
      };
      const { l, warn } = logger();
      const p = assertCalendarFree(cal, SLOT, l).catch((e: unknown) => e);
      await jest.advanceTimersByTimeAsync(CALENDAR_CHECK_TIMEOUT_MS);
      expect(await p).toBeInstanceOf(CalendarUnavailableException);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(`timeout ${CALENDAR_CHECK_TIMEOUT_MS} ms`),
      );
    } finally {
      jest.useRealTimers();
    }
  });
});

it('assertCalendarFree без источника (флаг выключен) — ничего не делает', async () => {
  await expect(
    assertCalendarFree(undefined, SLOT, logger().l),
  ).resolves.toBeUndefined();
});

describe('calendarGuard — второй рубеж только при CALENDAR_BLOCK_SLOTS=true', () => {
  const calDav = { getVerifiedBusyTimes: jest.fn(async () => []) };
  const cfg = (v?: string) => ({ get: () => v });

  it('флаг включён — источник занятости тот же сервис календаря', async () => {
    const guard = calendarGuard(cfg('true'), calDav);
    expect(guard).toBeDefined();
    await guard!.getBusyTimes(new Date(0), new Date(1));
    expect(calDav.getVerifiedBusyTimes).toHaveBeenCalledWith(
      new Date(0),
      new Date(1),
    );
  });

  it.each([[undefined], ['false'], ['1']])('флаг %s — проверки нет', (v) => {
    expect(calendarGuard(cfg(v), calDav)).toBeUndefined();
  });

  it('сервиса календаря нет (тесты, урезанный модуль) — проверки нет', () => {
    expect(calendarGuard(cfg('true'), undefined)).toBeUndefined();
  });
});
