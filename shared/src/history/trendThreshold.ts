// Сколько оценок нужно с КАЖДОЙ стороны сравнения, чтобы говорить о тренде. Бэк зеркалит
// константу в src/utils/trend-threshold.ts (сверка — trendThreshold.test.ts).
export const TREND_MIN_RATINGS = 2;
export const TREND_STEP = 0.5;

const avg = (xs: number[]): number => xs.reduce((s, v) => s + v, 0) / xs.length;

/**
 * Разница для тренда по оценкам (> 0, от нового к старому). С прошлой неделей — если в обеих
 * хватает оценок; иначе новые против ранних внутри недели; иначе null (тренда нет).
 */
export function trendDiff(
  cur: number[],
  prev: number[],
): { diff: number; vsPrev: boolean } | null {
  if (cur.length >= TREND_MIN_RATINGS && prev.length >= TREND_MIN_RATINGS)
    return { diff: avg(cur) - avg(prev), vsPrev: true };
  if (cur.length < 2 * TREND_MIN_RATINGS) return null;
  const k = Math.min(3, cur.length >> 1);
  return { diff: avg(cur.slice(0, k)) - avg(cur.slice(-k)), vsPrev: false };
}
