// Лента «Моего пути»: подряд идущие отметки трекера сворачиваются в одну строку — шесть одинаковых
// «Трекер потребностей» подряд заглушали разборы и дневники. Чистая; порядок ленты сохраняется.
import type { JourneyItem } from './journeyMeta';

/** Сколько отметок трекера подряд сворачиваются (меньше — остаются строками). */
export const TRACKER_RUN_MIN = 3;

export type JourneyEntry =
  { kind: 'item'; item: JourneyItem } | { kind: 'run'; items: JourneyItem[] };

export function collapseTrackerRuns(
  items: readonly JourneyItem[],
): JourneyEntry[] {
  const out: JourneyEntry[] = [];
  let i = 0;
  while (i < items.length) {
    let j = i;
    if (items[i].type === 'tracker_day')
      while (j < items.length && items[j].type === 'tracker_day') j++;
    if (j - i >= TRACKER_RUN_MIN) {
      out.push({ kind: 'run', items: items.slice(i, j) });
      i = j;
    } else {
      out.push({ kind: 'item', item: items[i] });
      i++;
    }
  }
  return out;
}

/** «Трекер: 5 отметок» */
export function trackerRunLabel(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  const word =
    m10 === 1 && m100 !== 11
      ? 'отметка'
      : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)
        ? 'отметки'
        : 'отметок';
  return `Трекер: ${n} ${word}`;
}
