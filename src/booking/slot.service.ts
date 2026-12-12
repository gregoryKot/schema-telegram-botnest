import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CalendarBusyService } from './calendar-busy.service';
import { BookingStatus } from '@prisma/client';
import { MIN_BOOK_LEAD_HOURS } from './booking.config';
import { localDate } from '../utils/tz';
import { computeSlotWindow } from './slot-window';
import { expandRuleForDay, weekdayOf } from './rule-expand';
import {
  isOccupied,
  overlapsBusy,
  applyOverrides,
  dedupeByStart,
} from './slot-filters';
import { withPersonalGap } from './slot-gap';
import { bufferPadMin, resolveSlotStep } from './slot-step';

// Override живёт максимум 180 мин (SlotOverrideItemDto) — запас скана назад
// от rangeStart, чтобы поймать BLOCK, начавшийся раньше окна, но
// пересекающий его.
const MAX_OVERRIDE_MIN = 180;

export interface Slot {
  startsAt: Date;
  endsAt: Date;
  durationMin: number;
}

/** Compute free slots for a date range from AvailabilityRules minus existing bookings. */
@Injectable()
export class SlotService {
  // Excluding the therapist's calendar busy-times is OPT-IN: a misbehaving or
  // slow calendar must never be able to zero out the whole booking funnel.
  // Turn on with CALENDAR_BLOCK_SLOTS=true once the admin panel shows a sane
  // "занято: N" count.
  private readonly blockBusy: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly calendar: CalendarBusyService,
    config: ConfigService,
  ) {
    this.blockBusy = config.get<string>('CALENDAR_BLOCK_SLOTS') === 'true';
  }

  /**
   * Return available slots between fromDate and toDate (inclusive).
   * Uses therapist's active AvailabilityRules PLUS ручной слой SlotOverride
   * (BLOCK убирает, OPEN добавляет вне правил). Excludes HELD/CONFIRMED
   * bookings AND busy times from the therapist's Apple Calendar (if configured).
   */
  async getSlots(fromDate: Date, toDate: Date): Promise<Slot[]> {
    const rules = await this.prisma.availabilityRule.findMany({
      where: { isActive: true },
    });

    // Одно окно на слоты, брони и календарь — см. slot-window.ts.
    const { rangeStart, rangeEnd, bookingScanFrom } = computeSlotWindow(
      fromDate,
      toDate,
    );

    // Ручной слой нужен ДО раннего выхода: OPEN обязан работать и без единого
    // правила (см. slot.service.spec.ts). Запас назад — максимальная
    // длительность override'а, BLOCK мог начаться раньше rangeStart.
    const overrides = await this.prisma.slotOverride.findMany({
      where: {
        startsAt: {
          gte: new Date(rangeStart.getTime() - MAX_OVERRIDE_MIN * 60_000),
          lte: rangeEnd,
        },
      },
    });
    const hasOpen = overrides.some((o) => o.kind === 'OPEN');
    if (!rules.length && !hasOpen) return [];

    // Брони, занимающие окно (в том числе начавшиеся до него, но заходящие в него)
    const busyBookings = await this.prisma.booking.findMany({
      where: {
        startsAt: { gte: bookingScanFrom, lte: rangeEnd },
        status: { in: [BookingStatus.HELD, BookingStatus.CONFIRMED] },
      },
      select: { startsAt: true, durationMin: true },
    });

    // Календарь — только по флагу (/slots не зависит от CalDAV); личное — с зазором.
    const calBusy = this.blockBusy
      ? withPersonalGap(await this.calendar.getBusyTimes(rangeStart, rangeEnd))
      : [];

    const stepMin = await resolveSlotStep(this.prisma);

    // Earliest bookable instant: now + minimum lead time.
    const earliest = Date.now() + MIN_BOOK_LEAD_HOURS * 3_600_000;

    // ПОДВОХ UTC-vs-местное (баг, см. slot.service.spec.ts): курсор бежит по
    // UTC-суткам, а день недели и дата правила берутся из ОДНОЙ местной даты
    // (localDate в зоне правила), не из cursor.getUTCDay(). Запас ±1 UTC-сутки —
    // чтобы не выпал крайний местный день западной зоны; лишнее отсекает
    // проверка rangeStart/rangeEnd ниже.
    const cursor = new Date(rangeStart);
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const cursorEnd = new Date(rangeEnd);
    cursorEnd.setUTCDate(cursorEnd.getUTCDate() + 1);

    const slots: Slot[] = [];
    while (cursor <= cursorEnd) {
      for (const rule of rules) {
        const dateStr = localDate(rule.timezone, cursor);
        if (rule.dayOfWeek !== weekdayOf(dateStr)) continue;

        const padMs = bufferPadMin(rule, stepMin) * 60_000;
        for (const { startsAt: start, endsAt: finish } of expandRuleForDay(
          rule,
          dateStr,
          stepMin,
        )) {
          if (start < rangeStart || start > rangeEnd) continue; // вне запрошенного окна (запас курсора)
          // Перерыв по обе стороны брони: удлиняем и слот, и бронь на него.
          const padded = new Date(finish.getTime() + padMs);
          if (isOccupied(start, padded, busyBookings, padMs)) continue;
          if (overlapsBusy(start, finish, calBusy)) continue; // therapist's calendar
          if (start.getTime() <= earliest) continue; // past + min lead time (no last-minute)
          slots.push({
            startsAt: start,
            endsAt: finish,
            durationMin: rule.sessionDuration,
          });
        }
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    // Запас −180 мин выше нужен только BLOCK; OPEN вне запрошенного окна —
    // не слот этого окна (иначе /slots?from=… отдавал бы прошлые сутки).
    const inWindow = overrides.filter(
      (o) =>
        o.kind !== 'OPEN' ||
        (o.startsAt >= rangeStart && o.startsAt <= rangeEnd),
    );
    // Пересекающиеся правила рождают один startsAt дважды (инцидент 2026-09-29).
    return applyOverrides(dedupeByStart(slots), inWindow, {
      earliest,
      bookings: busyBookings,
      busy: calBusy,
    });
  }
}
