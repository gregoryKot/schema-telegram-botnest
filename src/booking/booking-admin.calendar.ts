// Календарная часть /admin/status — вынесена из booking-admin.controller.ts
// (правило №10: потолок файла), заодно даёт отдельную точку для юнит-теста
// без поднятия всего контроллера.
import { CalendarBusyService } from './calendar-busy.service';

export interface CalendarStatus {
  appleCalendar: boolean;
  calendarBusyCount: number | null;
  calendarNames: string[];
  // Инцидент 2026-09-13: админка показывала «связь есть», хотя чтение
  // занятости падало — слоты тихо шли поверх личных встреч. null, пока
  // авария не открыта ни в одном источнике (правило №14); при сбое — с
  // названием источника («iCloud: …», «Google: …»).
  calendarReadError: string | null;
}

const EMPTY: CalendarStatus = {
  appleCalendar: false,
  calendarBusyCount: null,
  calendarNames: [],
  calendarReadError: null,
};

/** Занятость за 14 дней, список календарей и текущая ошибка чтения (если авария открыта). */
export async function buildCalendarStatus(
  cal: CalendarBusyService,
): Promise<CalendarStatus> {
  if (!cal.enabled) return EMPTY;
  const now = new Date();
  const [busy, names] = await Promise.all([
    cal.getBusyTimes(now, new Date(now.getTime() + 14 * 86_400_000)),
    cal.debugCalendars(),
  ]);
  return {
    appleCalendar: cal.calDavEnabled,
    calendarBusyCount: busy.length,
    calendarNames: names,
    calendarReadError: cal.readErrorText(),
  };
}
