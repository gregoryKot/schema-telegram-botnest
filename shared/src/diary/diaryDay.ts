import { todayStr } from '../utils/format';
import { momentDayKey, momentIsToday } from '../utils/momentDate';

// День записи дневника — местный день человека, не UTC (не `todayCalendarDate()`), считается при каждом вызове.
// Благодарность дальше живёт как `YYYY-MM-DD` без зоны (правило №25); это имена для общих todayStr/momentDayKey.

/** Сегодня для записи дневника — местный день человека. */
export function diaryToday(now: Date = new Date()): string {
  return todayStr(now);
}

/** День записи: дата благодарности — как есть, момент `createdAt` — местным днём. */
export function diaryDayKey(value: string): string {
  return momentDayKey(value);
}

/** Запись дневника сделана сегодня по местному дню человека. */
export function isDiaryToday(value: string, now: Date = new Date()): boolean {
  return momentIsToday(value, now);
}
