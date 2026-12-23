import { localDate } from '../utils/tz';

/** Активные дни из записей четырёх видов — в поясе юзера. */
export function activeDates(
  tz: string,
  ratings: ReadonlyArray<{ date: string }>,
  schema: ReadonlyArray<{ createdAt: Date }>,
  mode: ReadonlyArray<{ createdAt: Date }>,
  gratitude: ReadonlyArray<{ date: string }>,
): Set<string> {
  const set = new Set<string>();
  for (const r of ratings) set.add(r.date);
  for (const e of schema) set.add(localDate(tz, e.createdAt));
  for (const e of mode) set.add(localDate(tz, e.createdAt));
  for (const e of gratitude) set.add(e.date);
  return set;
}
