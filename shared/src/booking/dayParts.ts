// Времена дня записи — ровной сеткой «HH:MM», разбитой на части дня в зоне посетителя
// (стандартный приём записи: все времена списком, без раскрытия часов).
import { localTimeLabel } from './clientTimeZone';

export type DayPart = 'morning' | 'day' | 'evening';

export interface DayPartGroup<T> {
  part: DayPart;
  slots: T[];
}

const ORDER: DayPart[] = ['morning', 'day', 'evening'];

/** Часть дня по часу в зоне: утро — до 12:00, день — 12:00–17:00, вечер — с 17:00. */
export function dayPartOfHour(hour: number): DayPart {
  if (hour < 12) return 'morning';
  return hour < 17 ? 'day' : 'evening';
}

/** Группирует слоты по частям дня в зоне `tz`; внутри — по времени, пустые части не возвращаются. */
export function groupByDayPart<T extends { startsAt: string }>(
  items: readonly T[],
  tz: string,
): DayPartGroup<T>[] {
  const sorted = [...items].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  const buckets = new Map<DayPart, T[]>();
  for (const item of sorted) {
    const part = dayPartOfHour(
      Number(localTimeLabel(item.startsAt, tz).split(':')[0]),
    );
    buckets.set(part, [...(buckets.get(part) ?? []), item]);
  }
  return ORDER.filter((p) => buckets.has(p)).map((part) => ({
    part,
    slots: buckets.get(part)!,
  }));
}
