import {
  DEFAULT_SCHEDULE,
  type ChannelScheduleSettings,
} from './healthy-adult.schedule';

/** Откуда текст поста канала: сочинён ИИ или взят из пула. */
export const POST_SOURCES = ['ai', 'pool'] as const;
export type PostSource = (typeof POST_SOURCES)[number];

/**
 * На сколько календарных дней хватит неповторённых фраз при этом расписании:
 * постов в неделю (дни × времена) / 7. Пауза не учитывается — прогноз на время работы.
 * Строки расписания нет или в ней нет слотов — канал идёт по умолчанию.
 */
export function poolDaysLeft(
  unused: number,
  schedule: Pick<ChannelScheduleSettings, 'days' | 'times'> | null,
): number {
  const s = schedule ?? DEFAULT_SCHEDULE;
  let perWeek = new Set(s.days).size * new Set(s.times).size;
  if (perWeek === 0)
    perWeek = DEFAULT_SCHEDULE.days.length * DEFAULT_SCHEDULE.times.length;
  return Math.floor((unused * 7) / perWeek);
}
