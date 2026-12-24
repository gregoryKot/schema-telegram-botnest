// Строка /stats про подсказку первого входа на «Сегодня» (правило №8). Чистый форматтер.
import type { FirstTourCounts } from './first-tour.count';

/** Строка «Подсказка первого входа: показали N, прошли N, пропустили N (на шаге 1 — N, …)» или null, пока не показывали. */
export function formatFirstTour(c: FirstTourCounts): string | null {
  if (c.shown === 0 && c.done === 0) return null;
  const skipped = c.skipByStep.reduce((a, b) => a + b, 0);
  const where = c.skipByStep
    .map((n, i) => (n > 0 ? `на шаге ${i + 1} — ${n}` : null))
    .filter((p): p is string => p !== null);
  const tail = where.length > 0 ? ` (${where.join(', ')})` : '';
  return `Подсказка первого входа: показали ${c.shown}, прошли ${c.done}, пропустили ${skipped}${tail}`;
}
