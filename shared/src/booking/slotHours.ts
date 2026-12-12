// Часы дня записи: при шаге слотов 15 мин плоский ряд из ~33 кнопок нечитаем,
// поэтому день показывает часы, а тап по часу раскрывает его минуты.
import { localTimeLabel } from './clientTimeZone';

export interface SlotHour<T> {
  /** Уникальный ключ группы — startsAt её первого слота (повтор часа при переводе часов назад — другая группа). */
  key: string;
  /** Час в зоне `tz`: «10». */
  hour: string;
  slots: T[];
}

/**
 * Группирует слоты по часу в зоне посетителя. Группа — непрерывная серия по
 * времени: при переводе часов назад час «02» дважды даёт две группы, а не одну
 * с перемешанными минутами. Часов без слотов здесь нет по построению.
 */
export function groupByLocalHour<T extends { startsAt: string }>(
  items: readonly T[],
  tz: string,
): SlotHour<T>[] {
  const sorted = [...items].sort(
    (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
  );
  const out: SlotHour<T>[] = [];
  for (const item of sorted) {
    const hour = localTimeLabel(item.startsAt, tz).split(':')[0];
    const last = out[out.length - 1];
    if (
      last &&
      last.hour === hour &&
      Date.parse(item.startsAt) - Date.parse(last.slots[0].startsAt) < 3_600_000
    ) {
      last.slots.push(item);
    } else {
      out.push({ key: item.startsAt, hour, slots: [item] });
    }
  }
  return out;
}
