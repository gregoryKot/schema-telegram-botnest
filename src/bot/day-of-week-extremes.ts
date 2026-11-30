const DAY_NAMES = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
];

const MIN_DAYS_PER_DOW = 2;
const MIN_DOW_COUNT = 3;

/** Чистая формула «лучший/худший день недели» по оценкам (тест — day-of-week-extremes.spec). */
export function dayOfWeekExtremes(
  rows: Array<{ date: string; value: number }>,
): { best: string | null; worst: string | null } {
  const byDate = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    const cur = byDate.get(r.date) ?? { sum: 0, n: 0 };
    byDate.set(r.date, { sum: cur.sum + r.value, n: cur.n + 1 });
  }
  const byDow = new Map<number, { sum: number; count: number }>();
  for (const [date, { sum, n }] of byDate) {
    const dow = new Date(date + 'T12:00:00Z').getUTCDay();
    const cur = byDow.get(dow) ?? { sum: 0, count: 0 };
    byDow.set(dow, { sum: cur.sum + sum / n, count: cur.count + 1 });
  }
  const avgs = [...byDow.entries()]
    .filter(([, v]) => v.count >= MIN_DAYS_PER_DOW)
    .map(([dow, v]) => ({ dow, avg: v.sum / v.count }));
  if (avgs.length < MIN_DOW_COUNT) return { best: null, worst: null };
  const best = avgs.reduce((a, b) => (b.avg > a.avg ? b : a)).dow;
  const worst = avgs.reduce((a, b) => (b.avg < a.avg ? b : a)).dow;
  return { best: DAY_NAMES[best], worst: DAY_NAMES[worst] };
}
