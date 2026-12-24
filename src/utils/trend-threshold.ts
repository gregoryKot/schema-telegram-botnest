// Зеркало shared/src/history/trendThreshold.ts (бэк не импортирует shared; паритет держит
// webapp-тест). Одна оценка в неделе — не тренд: без порога «растёт/ровно» выдумывается.
export const TREND_MIN_RATINGS = 2;
export const TREND_STEP = 0.5;

export type WeeklyTrend = '↑' | '↓' | '→';

export const avg = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;

/** Тренд недели к прошлой; мало оценок с любой стороны — null (не «→»). */
export function weeklyTrend(cur: number[], prev: number[]): WeeklyTrend | null {
  if (cur.length < TREND_MIN_RATINGS || prev.length < TREND_MIN_RATINGS)
    return null;
  const diff = avg(cur) - avg(prev);
  return diff > TREND_STEP ? '↑' : diff < -TREND_STEP ? '↓' : '→';
}
