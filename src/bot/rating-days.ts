import { NeedId, NEED_IDS } from './bot.service';
import { localDate } from '../utils/tz';

// Расчёты без базы — общие с пакетным чтением обхода (planner-chunk-reads.ts).

/** Местные даты последних `days` дней, включая сегодня (сутки по 24 часа). */
export const recentFillDates = (tz: string, days: number): string[] =>
  Array.from({ length: days }, (_, i) =>
    localDate(tz, new Date(Date.now() - i * 86_400_000)),
  );

/** Местные даты последних `days` дней — календарным сдвигом. */
export const lowStreakDates = (tz: string, days: number): string[] =>
  Array.from({ length: days }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - i);
    return localDate(tz, d);
  });

/** Потребности, оцененные ниже порога все `days` дней. */
export const lowStreakOf = (
  rows: ReadonlyArray<{ needId: string; value: number }>,
  threshold: number,
  days: number,
): NeedId[] =>
  NEED_IDS.filter((needId) => {
    const needRows = rows.filter((r) => r.needId === needId);
    return (
      needRows.length === days && needRows.every((r) => r.value < threshold)
    );
  });

/** Сколько местных дней прошло с дня последней записи. */
export function daysSinceDate(tz: string, last: string): number {
  const diffMs =
    new Date(localDate(tz) + 'T00:00:00Z').getTime() -
    new Date(last + 'T00:00:00Z').getTime();
  return Math.floor(diffMs / 86_400_000);
}
